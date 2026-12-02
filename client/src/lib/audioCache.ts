import { Filesystem } from '@capacitor/filesystem';
import {
  AUDIO_KEEP_ZIP,
  AUDIO_CONFIG,
  bookSpec,
  expectedFileCount,
  expectedFiles,
  missingLabels,
  type AudioBookSpec,
} from './audioConfig';
import { assertAudioBaseConfigured, audioZipUrl } from './audioBase';
import { isNative } from './native';
import {
  BOOKS_DIR,
  DATA,
  STAGING_DIR,
  ZIPS_DIR,
  bookRelDir,
  cachedFileRelPath,
  stagingRelDir,
  zipDestination,
  zipRelPath,
} from './audioPaths';

/**
 * 按册下载 · 解压 · 本地优先播放的缓存层。
 *
 * 一次「下载本册」的完整数据流（与执行方案 §3.1 一一对应）：
 *
 *   UI → downloadBook(6)
 *   ① 预检：目录就绪 + 期望体积（config.zipBytes）
 *   ② CapacitorDownloader.download({ destination: 'files/ielts-audio/zips/book-06.zip', androidHttpEngine:'auto', notification:'hidden', retries:2 })
 *         downloadProgress → phase: downloading, progress = p * 0.75
 *   ③ 校验 zip：stat 存在且 size > 阈值
 *   ④ CapacitorZip.unzip({ source: zipUri, destination: stagingUri }) → phase: extracting, progress = 0.75 + p * 0.25
 *   ⑤ 校验：staging/book-06/test-{1..4}/section-{1..4}.(mp3|m4a) 逐一 stat
 *   ⑥ 替换：删旧 books/book-06 → rename(staging/book-06 → books/book-06)
 *   ⑦ 清理：rmdir staging；AUDIO_KEEP_ZIP=false 时删 zip
 *   ⑧ phase: ready；写 registry；invalidate 播放路径缓存
 *
 * 为什么必须「staging + rename」（§3.3）：
 * 1. 直接解到 books/book-06 时中途失败会留下部分文件，「本地优先」就会命中缺段的册；
 * 2. 同一文件系统上 rename 是原子操作，替换窗口极短；
 * 3. 校验口径按 audioConfig.tests 逐一 stat，缺段不判失败（记录 missing），一段都没有才判 corrupt。
 *
 * 状态是模块级 Map + 订阅者集合，配合 React 的 useSyncExternalStore：
 * 进度事件 10 Hz 也不会连带整页重渲染（只有订阅那一册的组件会重渲染）。
 */

export type CachePhase =
  | 'idle'
  | 'queued'
  | 'downloading'
  | 'verifying'
  | 'extracting'
  | 'ready'
  | 'failed'
  | 'cancelled';

export interface CacheError {
  code: 'network' | 'http' | 'nospace' | 'corrupt' | 'permission' | 'unknown';
  message: string;
  status?: number;
}

export interface BookCacheState {
  book: number;
  phase: CachePhase;
  /** 0–1，下载 0–0.75、解压 0.75–1 */
  progress: number;
  bytesDone: number;
  bytesTotal: number;
  /** 已落盘段数与占用 */
  files: number;
  bytes: number;
  /** 例如 ['T3/S4'] */
  missing: string[];
  ext: 'mp3' | 'm4a';
  error?: CacheError;
  updatedAt: number;
}

/** localStorage['jiwei.audioCache.v1'] 只存稳定字段 */
interface PersistedBook {
  phase: 'ready' | 'failed' | 'interrupted';
  files: number;
  bytes: number;
  ext: 'mp3' | 'm4a';
  updatedAt: number;
}

type PersistedMap = Record<string, PersistedBook>;

const STORAGE_KEY = 'jiwei.audioCache.v1';

/** 正在跑（或排队）的阶段：同册同时只允许一个任务 */
const BUSY: ReadonlySet<CachePhase> = new Set<CachePhase>(['queued', 'downloading', 'verifying', 'extracting']);

const states = new Map<number, BookCacheState>();
const listeners = new Set<() => void>();
/** 磁盘上真实存在的相对路径，供清单合并判断某一套是否已缓存 */
const present = new Map<number, Set<string>>();
/** 上次留下「中断」记录的册（只用于持久化措辞） */
const interrupted = new Set<number>();

/* ------------------------------------------------------------------ *
 * 状态容器（useSyncExternalStore 的 getSnapshot 必须返回稳定引用）
 * ------------------------------------------------------------------ */

function idleState(book: number): BookCacheState {
  const spec = bookSpec(book);
  return {
    book,
    phase: 'idle',
    progress: 0,
    bytesDone: 0,
    bytesTotal: spec?.zipBytes ?? 0,
    files: 0,
    bytes: 0,
    missing: [],
    ext: spec?.ext ?? 'mp3',
    updatedAt: Date.now(),
  };
}

/** 取某一册的快照；同一份状态重复调用返回同一个对象 */
export function getBookState(book: number): BookCacheState {
  let state = states.get(book);
  if (!state) {
    state = idleState(book);
    states.set(book, state);
  }
  return state;
}

export function subscribeAudioCache(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function notify(): void {
  for (const listener of [...listeners]) listener();
}

function patch(book: number, next: Partial<BookCacheState>): void {
  states.set(book, { ...getBookState(book), ...next, updatedAt: Date.now() });
  notify();
}

/**
 * 每次「开始新任务 / 删除本册」都换一代。
 *
 * 取消或删除之后，旧任务链还会跑几个微任务才走到 catch，可能用一条过期的
 * 「已取消 / 失败」把刚清空的状态覆盖掉。带 epoch 的 patch 只会被当前代采纳。
 */
const epochs = new Map<number, number>();

function bumpEpoch(book: number): number {
  const next = (epochs.get(book) ?? 0) + 1;
  epochs.set(book, next);
  return next;
}

function patchFor(book: number, epoch: number, next: Partial<BookCacheState>): void {
  if ((epochs.get(book) ?? 0) !== epoch) return;
  patch(book, next);
}

/** 该册在磁盘上已有的文件（相对 books/ 的路径，例如 book-06/test-1/section-1.mp3） */
export function cachedFilesOf(book: number): ReadonlySet<string> {
  return present.get(book) ?? new Set<string>();
}

/** 已缓存册的总占用（Σ books/ 下的文件），用于设置页「已用」 */
export function totalCacheBytes(): number {
  let sum = 0;
  for (const state of states.values()) if (state.phase === 'ready') sum += state.bytes;
  return sum;
}

export function isBusy(phase: CachePhase): boolean {
  return BUSY.has(phase);
}

/* ------------------------------------------------------------------ *
 * localStorage 持久化（只存稳定字段）
 * ------------------------------------------------------------------ */

function readPersisted(): PersistedMap {
  if (typeof localStorage === 'undefined') return {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as PersistedMap;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function persistRegistry(): void {
  if (typeof localStorage === 'undefined') return;
  const out: PersistedMap = {};
  for (const [book, state] of states) {
    if (state.phase === 'ready') {
      out[String(book)] = {
        phase: 'ready',
        files: state.files,
        bytes: state.bytes,
        ext: state.ext,
        updatedAt: state.updatedAt,
      };
    } else if (state.phase === 'failed' && !interrupted.has(book)) {
      out[String(book)] = {
        phase: 'failed',
        files: 0,
        bytes: 0,
        ext: state.ext,
        updatedAt: state.updatedAt,
      };
    } else if (interrupted.has(book)) {
      out[String(book)] = {
        phase: 'interrupted',
        files: 0,
        bytes: 0,
        ext: state.ext,
        updatedAt: state.updatedAt,
      };
    }
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(out));
  } catch {
    /* 隐私模式 / 配额满时忽略 */
  }
}

/* ------------------------------------------------------------------ *
 * 文件系统小工具（失败即吞掉，由调用方的业务判据决定成败）
 * ------------------------------------------------------------------ */

async function statOrNull(path: string) {
  try {
    return await Filesystem.stat({ path, directory: DATA });
  } catch {
    return null;
  }
}

async function deleteIfExists(path: string): Promise<void> {
  try {
    await Filesystem.deleteFile({ path, directory: DATA });
  } catch {
    /* 不存在就算了 */
  }
}

async function rmdirIfExists(path: string): Promise<void> {
  try {
    await Filesystem.rmdir({ path, directory: DATA, recursive: true });
  } catch {
    /* 不存在就算了 */
  }
}

async function mkdirp(path: string): Promise<void> {
  try {
    await Filesystem.mkdir({ path, directory: DATA, recursive: true });
  } catch {
    /* 已存在 */
  }
}

async function readdirOrNull(path: string) {
  try {
    const result = await Filesystem.readdir({ path, directory: DATA });
    return result.files;
  } catch {
    return [];
  }
}

async function ensureRootDirs(): Promise<void> {
  await mkdirp(BOOKS_DIR);
  await mkdirp(ZIPS_DIR);
  await mkdirp(STAGING_DIR);
}

/* ------------------------------------------------------------------ *
 * 播放侧：本地路径探测（stat + getUri + 记忆化）
 * ------------------------------------------------------------------ */

/** rel path → 播放用 file:// URI；null 表示磁盘上没有（同样记忆化，重下/删除时清空） */
const uriMemo = new Map<string, string | null>();

/** 清空播放路径记忆：下载完成、删除本册、启动对账之后都要清 */
export function invalidateAudioPaths(): void {
  uriMemo.clear();
}

/**
 * 本地优先的播放地址来源。
 *
 * file 形如 `book-06/test-1/section-1.mp3`，本地路径就是 `ielts-audio/books/${file}`；
 * stat 成功即视为已缓存，返回 `file://…` URI（调用方再套 Capacitor.convertFileSrc）。
 * 探测结果按 path 记忆，避免每次切 Section 都跨桥一次。
 */
export async function cacheFileUri(file: string): Promise<string | null> {
  if (!isNative()) return null;
  const rel = cachedFileRelPath(file);
  if (uriMemo.has(rel)) return uriMemo.get(rel) ?? null;
  const info = await statOrNull(rel);
  if (!info || info.type !== 'file' || info.size <= 0) {
    uriMemo.set(rel, null);
    return null;
  }
  try {
    const { uri } = await Filesystem.getUri({ path: rel, directory: DATA });
    uriMemo.set(rel, uri);
    return uri;
  } catch {
    uriMemo.set(rel, null);
    return null;
  }
}

/* ------------------------------------------------------------------ *
 * 校验
 * ------------------------------------------------------------------ */

async function verifyBookOnDisk(spec: AudioBookSpec): Promise<{
  present: string[];
  bytes: number;
  missing: string[];
}> {
  const found: string[] = [];
  let bytes = 0;
  /* expectedFiles() 的每一项已经带 rootDir 前缀（book-06/test-1/section-1.mp3），
     所以直接拼 books/ 根，别再套一层 bookRelDir —— 那会变成 book-06/book-06/… */
  for (const rel of expectedFiles(spec)) {
    const info = await statOrNull(cachedFileRelPath(rel));
    if (info && info.type === 'file' && info.size > 0) {
      found.push(rel);
      bytes += info.size;
    }
  }
  return { present: found, bytes, missing: missingLabels(spec, found) };
}

/* ------------------------------------------------------------------ *
 * 错误归一化（下载插件的错误是字符串，不同 ROM 措辞不一）
 * ------------------------------------------------------------------ */

class CancelledError extends Error {
  constructor() {
    super('已取消');
    this.name = 'CancelledError';
  }
}

class DownloadFailure extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DownloadFailure';
  }
}

function categorize(raw: unknown): CacheError {
  const text = raw instanceof Error ? raw.message : String(raw ?? '');
  if (raw instanceof CancelledError || /cancel|已取消/i.test(text)) {
    return { code: 'network', message: '已取消' };
  }
  if (/ENOSPC|no space|空间不足|disk full/i.test(text)) {
    return { code: 'nospace', message: text || '手机空间不足' };
  }
  if (/EACCES|permission|denied|拒绝/i.test(text)) {
    return { code: 'permission', message: text || '应用没有写入自身存储的权限' };
  }
  const status = /HTTP[\s/]*(\d{3})/i.exec(text)?.[1] ?? /\b([45]\d{2})\b/.exec(text)?.[1];
  if (status) {
    return { code: 'http', message: text, status: Number(status) };
  }
  if (/ENOENT|does not exist|not exist|不存在|zip|corrupt|CRC/i.test(text)) {
    return { code: 'corrupt', message: text };
  }
  if (/unable to resolve host|timed? ?out|timeout|connection|network|socket|ECONN|离线/i.test(text)) {
    return { code: 'network', message: text };
  }
  return { code: 'unknown', message: text || '未知错误' };
}

function cacheError(code: CacheError['code'], message: string, status?: number): CacheError {
  return status === undefined ? { code, message } : { code, message, status };
}

/** §3.7 的错误文案（UI 直接用，避免各页面各写一套措辞） */
export function errorHint(error: CacheError, zipBytes?: number): string {
  switch (error.code) {
    case 'network':
      return '网络中断了，检查网络后重试';
    case 'http':
      return `服务器拒绝了这次下载（HTTP ${error.status ?? '错误'}），可能这个包已被移除`;
    case 'nospace':
      return `手机空间不足：本册需要约 ${formatMb(Math.round((zipBytes ?? 0) * 2.3))}（下载 + 解压）`;
    case 'permission':
      return '应用没有写入自身存储的权限';
    case 'corrupt':
      return error.message || '这个包解不开，可能下载不完整，重新下载试试';
    default:
      return error.message || '下载失败，稍后重试';
  }
}

function formatMb(bytes: number): string {
  if (bytes <= 0) return '0 MB';
  const mb = bytes / 1024 / 1024;
  return mb >= 1024 ? `${(mb / 1024).toFixed(1)} GB` : `${mb.toFixed(1)} MB`;
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

/* ------------------------------------------------------------------ *
 * 下载：事件驱动的任务桥接
 * ------------------------------------------------------------------ */

interface ActiveTask {
  id: string;
  book: number;
  /** 见 epochs：只有当前代的 patch 会被采纳 */
  epoch: number;
  cancelRequested: boolean;
  settled: boolean;
  promise: Promise<void>;
  resolve: () => void;
  reject: (error: unknown) => void;
}

const active = new Map<number, ActiveTask>();
const byId = new Map<string, ActiveTask>();
let listenerReady: Promise<void> | null = null;

function settle(task: ActiveTask, ok: boolean, error?: unknown): void {
  if (task.settled) return;
  task.settled = true;
  if (ok) task.resolve();
  else task.reject(error instanceof Error ? error : new DownloadFailure(String(error ?? '下载失败')));
}

/**
 * 只在原生端注册一次插件监听：
 * `CapacitorDownloader.download()` 只返回初始任务状态，完成/失败走事件，必须按 id 对回来。
 */
async function ensureTransferListeners(): Promise<void> {
  if (!listenerReady) {
    listenerReady = (async () => {
      const { CapacitorDownloader } = await import('@capgo/capacitor-downloader');
      await CapacitorDownloader.addListener('downloadProgress', (event) => {
        const task = byId.get(event.id);
        if (!task || task.cancelRequested) return;
        const spec = bookSpec(task.book);
        const total =
          event.bytesTotal && event.bytesTotal > 0 ? event.bytesTotal : spec?.zipBytes ?? 0;
        const ratio =
          typeof event.progress === 'number' && event.progress > 0
            ? event.progress
            : total > 0
              ? (event.bytesWritten ?? 0) / total
              : 0;
        patchFor(task.book, task.epoch, {
          phase: 'downloading',
          progress: clamp01(ratio) * 0.75,
          bytesDone: event.bytesWritten ?? Math.round(clamp01(ratio) * total),
          bytesTotal: total,
        });
      });
      await CapacitorDownloader.addListener('downloadCompleted', (result) => {
        const task = byId.get(result.id);
        if (task) settle(task, true);
      });
      await CapacitorDownloader.addListener('downloadFailed', (result) => {
        const task = byId.get(result.id);
        if (task) settle(task, false, new DownloadFailure(result.error));
      });
    })();
  }
  return listenerReady;
}

function beginTask(book: number, id: string, epoch: number): ActiveTask {
  let resolveFn: () => void = () => undefined;
  let rejectFn: (error: unknown) => void = () => undefined;
  const promise = new Promise<void>((resolve, reject) => {
    resolveFn = resolve;
    rejectFn = reject;
  });
  // 取消/失败可能在 await 之前就发生，先挂一个空 catch 避免 unhandled rejection
  void promise.catch(() => undefined);
  const task: ActiveTask = {
    id,
    book,
    epoch,
    cancelRequested: false,
    settled: false,
    promise,
    resolve: resolveFn,
    reject: rejectFn,
  };
  active.set(book, task);
  byId.set(id, task);
  return task;
}

function endTask(task: ActiveTask): void {
  active.delete(task.book);
  byId.delete(task.id);
}

/**
 * 清理本次遗留的 staging 与半包 zip（成功/失败/取消都要清）。
 *
 * 插件在写盘时用的是 `book-07.zip-<随机>.capgo-download` 这种临时名，
 * `stop()` 之后不保证自己删——真机实测取消后 zips/ 里会留下半个文件，
 * 所以这里按 rootDir 前缀把 `book-07.zip` 与它的临时件一并清掉。
 */
async function cleanupWorkspace(staging: string | null, rootDir: string): Promise<void> {
  if (staging) await rmdirIfExists(staging);
  await rmdirIfExists(STAGING_DIR);
  await ensureRootDirs();
  for (const item of await readdirOrNull(ZIPS_DIR)) {
    if (item.type === 'file' && item.name.startsWith(rootDir)) {
      await deleteIfExists(`${ZIPS_DIR}/${item.name}`);
    }
  }
}

/**
 * 修「反斜杠条目名」。
 *
 * 真机实测（PDVM00 / Android 11，2026-11-28）：CDN 上的 `ielts-06-audio.zip` 里
 * 条目名是 `book-06\test-1\section-1.mp3`——Windows PowerShell 5.1 的 `Compress-Archive`
 * 就是会写反斜杠。解到 Android 上，`\` 不是路径分隔符，于是变成一个**名字里带反斜杠的平铺文件**，
 * 层级全丢；按 `book-06/test-1/section-1.mp3` 去 stat 自然一个都找不到。
 *
 * 老导入器 `audioLibrary.parseTrackName()` 里的 `name.replace(/\\/g, '/')` 就是为这个坑写的，
 * 这里做等价处理：把 `a\b\c.mp3` 拆成 a/b/ 再 rename 过去。本来就正常的包是 no-op。
 */
async function normalizeExtracted(dir: string, fixed: { count: number }): Promise<void> {
  for (const item of await readdirOrNull(dir)) {
    const full = `${dir}/${item.name}`;
    if (!item.name.includes('\\')) {
      if (item.type === 'directory') await normalizeExtracted(full, fixed);
      continue;
    }
    const parts = item.name.split('\\').filter(Boolean);
    const leaf = parts.pop() ?? item.name;
    const parent = [dir, ...parts].join('/');
    await mkdirp(parent);
    const target = `${parent}/${leaf}`;
    if (item.type === 'directory') {
      await mkdirp(target);
      await normalizeExtracted(full, fixed);
      for (const child of await readdirOrNull(full)) {
        await Filesystem.rename({
          from: `${full}/${child.name}`,
          to: `${target}/${child.name}`,
          directory: DATA,
        });
      }
      await rmdirIfExists(full);
    } else {
      await Filesystem.rename({ from: full, to: target, directory: DATA });
      fixed.count += 1;
    }
  }
}

/* ------------------------------------------------------------------ *
 * 公开动作
 * ------------------------------------------------------------------ */

/**
 * 下载并解压某一册。
 *
 * 同册同时只允许一个任务：phase 已占位时直接忽略重复点击（返回当前状态）。
 */
export async function downloadBook(book: number): Promise<void> {
  const spec = bookSpec(book);
  if (!spec) throw new Error(`第 ${book} 册不在可下载清单里`);
  if (!isNative()) throw new Error('网页版不支持按册下载，请用「导入 zip」');
  /* native 包没配 CDN 时立刻失败：否则会去下 /ielts-audio/… 这种装不出来的地址 */
  assertAudioBaseConfigured();
  if (isBusy(getBookState(book).phase) || active.has(book)) return;

  const myEpoch = bumpEpoch(book);
  const task = beginTask(book, `ielts-book-${book}-${Date.now()}`, myEpoch);
  let staging: string | null = null;
  interrupted.delete(book);

  try {
    // ① 预检
    patchFor(book, myEpoch, {
      phase: 'queued',
      progress: 0,
      bytesDone: 0,
      bytesTotal: spec.zipBytes ?? 0,
      missing: [],
      error: undefined,
    });
    await ensureRootDirs();
    await ensureTransferListeners();

    // ② 下载
    patchFor(book, myEpoch, { phase: 'downloading' });
    const { CapacitorDownloader } = await import('@capgo/capacitor-downloader');
    const started = await CapacitorDownloader.download({
      id: task.id,
      url: audioZipUrl(spec.zipPath),
      destination: zipDestination(spec),
      androidHttpEngine: 'auto',
      notification: 'hidden',
      retries: 2,
      /* 115 MB 的包默认允许流量；「仅 Wi-Fi」留给后续设置项，别在这里猜用户意图 */
      network: 'cellular',
    });
    if (started.state === 'DONE') settle(task, true);
    await task.promise;
    if (task.cancelRequested) throw new CancelledError();

    // ③ 校验 zip（尺寸明显偏小 = 半包，直接判不完整）
    patchFor(book, myEpoch, { phase: 'verifying' });
    const zipRel = zipRelPath(spec);
    const zipInfo = await statOrNull(zipRel);
    if (!zipInfo || zipInfo.type !== 'file') {
      throw new Error('下载的压缩包不存在（可能被系统清理了）');
    }
    if (spec.zipBytes && zipInfo.size < spec.zipBytes * 0.95) {
      throw new Error(`压缩包不完整（${formatMb(zipInfo.size)} / 约 ${formatMb(spec.zipBytes)}）`);
    }

    // ④ 解压到 .staging/book-06-<ts>/
    const stamp = Date.now();
    staging = stagingRelDir(spec.rootDir, stamp);
    patchFor(book, myEpoch, { phase: 'extracting', progress: 0.75, bytesDone: 0 });
    await mkdirp(staging);
    const { CapacitorZip } = await import('@capgo/capacitor-zip');
    const source = (await Filesystem.getUri({ path: zipRel, directory: DATA })).uri;
    const destination = (await Filesystem.getUri({ path: staging, directory: DATA })).uri;
    await CapacitorZip.unzip({
      source,
      destination,
      onProgress: (event) => {
        if (task.cancelRequested) return;
        patchFor(book, myEpoch, {
          phase: 'extracting',
          progress: 0.75 + clamp01(event.progress) * 0.25,
          bytesDone: event.loaded,
          bytesTotal: event.total || event.loaded,
        });
      },
    });

    // ④' 修「Windows 打包器写的反斜杠条目名」——真机实测必踩，见 normalizeExtracted()
    const fixed = { count: 0 };
    await normalizeExtracted(staging, fixed);
    if (fixed.count > 0) {
      console.info(`[audioCache] 第 ${book} 册压缩包条目名带反斜杠，已修正 ${fixed.count} 个路径`);
    }

    // ⑤ 校验：按 audioConfig.tests 逐一 stat（缺段记 missing，一段都没有才判 corrupt）
    const staged: string[] = [];
    for (const rel of expectedFiles(spec)) {
      const info = await statOrNull(`${staging}/${rel}`);
      if (info && info.type === 'file' && info.size > 0) staged.push(rel);
    }
    const expectedCount = expectedFileCount(spec);
    if (staged.length === 0) {
      /* 把现场留下来，便于事后从 logcat 直接看到解压成了什么样 */
      const dumped = (await readdirOrNull(staging)).map((item) => item.name).slice(0, 4);
      throw new Error(
        `压缩包里没有 ${spec.rootDir}/… 的音频，目录结构对不上（实际解出：${
          dumped.join('、') || '空目录'
        }）`
      );
    }
    if (staged.length < Math.ceil(expectedCount * 0.75)) {
      throw new Error(`压缩包只解出 ${staged.length}/${expectedCount} 段，不完整，重新下载试试`);
    }
    const missing = missingLabels(spec, staged);

    // ⑥ 替换：删旧 → rename(staging/book-06 → books/book-06)
    const target = bookRelDir(spec.rootDir);
    patchFor(book, myEpoch, { phase: 'extracting', progress: 0.98 });
    await rmdirIfExists(target);
    try {
      await Filesystem.rename({ from: `${staging}/${spec.rootDir}`, to: target, directory: DATA });
    } catch (error) {
      throw new Error(
        `解压出来的顶层目录不是 ${spec.rootDir}：${
          error instanceof Error ? error.message : String(error)
        }`
      );
    }
    staging = null;

    // ⑦ 清理：残留 staging + 可选保留 zip
    await rmdirIfExists(STAGING_DIR);
    await ensureRootDirs();
    if (!AUDIO_KEEP_ZIP) await deleteIfExists(zipRel);

    // ⑧ ready
    const after = await verifyBookOnDisk(spec);
    present.set(book, new Set(after.present));
    invalidateAudioPaths();
    patchFor(book, myEpoch, {
      phase: 'ready',
      progress: 1,
      bytesDone: after.bytes,
      bytesTotal: after.bytes,
      files: after.present.length,
      bytes: after.bytes,
      missing: after.missing,
      ext: spec.ext,
      error: undefined,
    });
  } catch (error) {
    await cleanupWorkspace(staging, spec.rootDir).catch(() => undefined);
    const detail = categorize(error);
    const cancelled = task.cancelRequested || detail.message === '已取消';
    /* 取消不弹错误：phase 回 cancelled，UI 只把按钮换回「下载」 */
    const failure =
      detail.code === 'unknown' ? cacheError('unknown', detail.message) : detail;
    patchFor(book, myEpoch, {
      phase: cancelled ? 'cancelled' : 'failed',
      progress: 0,
      bytesDone: 0,
      error: cancelled ? undefined : failure,
    });
    if (!cancelled) logFailure(book, detail);
  } finally {
    endTask(task);
    persistRegistry();
  }
}

/** 失败日志：真机调试时能直接从 logcat 看到原因，不影响 UI */
function logFailure(book: number, detail: CacheError): void {
  console.warn(`[audioCache] 第 ${book} 册下载失败`, detail);
}

/** 取消：stop({ id }) + 归一成 cancelled（不弹错误），并删半包 zip 与 staging */
export async function cancelDownload(book: number): Promise<void> {
  const task = active.get(book);
  if (!task) return;
  task.cancelRequested = true;
  try {
    const { CapacitorDownloader } = await import('@capgo/capacitor-downloader');
    await CapacitorDownloader.stop({ id: task.id });
  } catch {
    /* 任务已经结束时 stop 会报错，忽略 */
  }
  settle(task, false, new CancelledError());
}

/** 重试 = 重新走整条流程（已存在则先清理，rename 前会删旧目录） */
export async function retryDownload(book: number): Promise<void> {
  return downloadBook(book);
}

/** 删除本册缓存：rmdir books/book-06 + 删 zips/book-06.zip + 清 registry + 清路径记忆 */
export async function deleteBookCache(book: number): Promise<void> {
  const spec = bookSpec(book);
  if (!spec) return;
  const task = active.get(book);
  if (task) await cancelDownload(book);
  /* 换代：被取消的旧任务链不能再往状态里写「已取消」 */
  bumpEpoch(book);
  await rmdirIfExists(bookRelDir(spec.rootDir));
  await deleteIfExists(zipRelPath(spec));
  present.delete(book);
  invalidateAudioPaths();
  interrupted.delete(book);
  states.set(book, idleState(book));
  notify();
  persistRegistry();
}

/* ------------------------------------------------------------------ *
 * 启动对账（真实来源 = 磁盘）
 * ------------------------------------------------------------------ */

let reconcileOnce: Promise<void> | null = null;

/**
 * 启动对账：读 registry → 逐册校验关键文件 → 修正 ready/缺失；
 * 清 .staging/*；清理无主 zips/*.zip；重算总量。
 *
 * 幂等且只跑一次（组件多次挂载不会重复跨桥）。
 */
export function reconcileAudioCache(): Promise<void> {
  if (!isNative()) return Promise.resolve();
  if (!reconcileOnce) {
    reconcileOnce = runReconcile().catch((error) => {
      console.warn('[audioCache] 启动对账失败', error);
    });
  }
  return reconcileOnce;
}

async function runReconcile(): Promise<void> {
  await ensureRootDirs();

  // 清 staging：任何残留都是上次被杀的半成品
  const stagingItems = await readdirOrNull(STAGING_DIR);
  for (const item of stagingItems) {
    if (item.type === 'directory') await rmdirIfExists(`${STAGING_DIR}/${item.name}`);
    else await deleteIfExists(`${STAGING_DIR}/${item.name}`);
  }

  // 清无主 zip：KEEP_ZIP=false 时 zips/ 下的一切都是残留
  if (!AUDIO_KEEP_ZIP) {
    const zipItems = await readdirOrNull(ZIPS_DIR);
    for (const item of zipItems) {
      await deleteIfExists(`${ZIPS_DIR}/${item.name}`);
    }
  }

  // 磁盘才是真实来源：目录在 → 校验；目录不在 → 按持久化记录标记
  const persisted = readPersisted();
  const bookDirs = new Set(
    (await readdirOrNull(BOOKS_DIR)).filter((item) => item.type === 'directory').map((item) => item.name)
  );

  for (const spec of AUDIO_CONFIG) {
    if (bookDirs.has(spec.rootDir)) {
      const info = await verifyBookOnDisk(spec);
      present.set(spec.book, new Set(info.present));
      interrupted.delete(spec.book);
      patch(spec.book, {
        phase: 'ready',
        progress: 1,
        files: info.present.length,
        bytes: info.bytes,
        bytesDone: info.bytes,
        bytesTotal: info.bytes,
        missing: info.missing,
        ext: spec.ext,
        error: undefined,
      });
      continue;
    }
    present.delete(spec.book);
    const record = persisted[String(spec.book)];
    if (!record) continue;
    if (record.phase === 'ready') {
      interrupted.add(spec.book);
      patch(spec.book, {
        phase: 'failed',
        progress: 0,
        files: 0,
        bytes: 0,
        missing: [],
        error: cacheError('unknown', '上次下载中断，请重新下载'),
      });
    } else {
      patch(spec.book, {
        phase: 'failed',
        progress: 0,
        files: 0,
        bytes: 0,
        missing: [],
        error: cacheError('unknown', '上次下载失败，可重试'),
      });
    }
  }

  invalidateAudioPaths();
  persistRegistry();
}

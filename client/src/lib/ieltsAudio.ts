import { Capacitor } from '@capacitor/core';
import { getTrack, listLibrary } from './audioLibrary';
import { AUDIO_CONFIG, bookSpec } from './audioConfig';
import { AUDIO_BASE, audioUrl, hasAudioBase } from './audioBase';
import { cachedFilesOf, cacheFileUri, getBookState, reconcileAudioCache } from './audioCache';

/**
 * 雅思听力音频：清单合并 + 播放地址解析。
 *
 * 目标链路（执行方案 §0）：**本地已解压 → 本地导入（IndexedDB） → CDN 流**，
 * 安装包内不再携带整册音频。
 *
 * 地址基址与 native 构建期校验在 `audioBase.ts`（那里是唯一出口），
 * 按册下载/解压/对账在 `audioCache.ts`；本文件只负责「把三种来源拼成一份清单」。
 *
 * 合规说明：仓库与 README 只保留样例条目（`audioConfig.ts`），真实地址一律来自
 * 构建变量 VITE_IELTS_AUDIO_BASE，代码里不出现任何 CDN 主机名。
 */

export { AUDIO_BASE, audioUrl, assertAudioBaseConfigured, hasAudioBase } from './audioBase';

export interface IeltsAudioSection {
  section: number;
  file: string;
  bytes?: number;
}

export interface IeltsAudioTest {
  test: number;
  sections: IeltsAudioSection[];
}

export interface IeltsAudioBook {
  book: number;
  tests: IeltsAudioTest[];
}

export interface IeltsAudioManifest {
  generatedAt?: string;
  books: IeltsAudioBook[];
}

/** 播放来源：本地缓存 > 本地导入 > CDN 流 */
export type AudioOrigin = 'cache' | 'library' | 'cdn';

/**
 * 音频地址解析：**私有目录缓存（已解压） → 本地导入（IndexedDB） → CDN 流**。
 *
 * 顺序很重要：磁盘上的那一册是用户「下载过」的，最应该命中；
 * 其次是他自己导入的；都没有才走网络流。
 */
export async function resolveAudioSrc(file: string): Promise<{ src: string; from: AudioOrigin }> {
  // ① 已解压到私有目录（stat 失败即视为未缓存，不做同步重试）
  const cached = await cacheFileUri(file);
  if (cached) {
    return { src: Capacitor.convertFileSrc(cached), from: 'cache' };
  }

  // ② 本地导入（IndexedDB，原逻辑不变）
  const match = /book-(\d{1,2})\/test-(\d+)\/section-(\d+)/.exec(file);
  if (match) {
    try {
      const track = await getTrack(Number(match[1]), Number(match[2]), Number(match[3]));
      if (track) {
        return { src: URL.createObjectURL(track.blob), from: 'library' };
      }
    } catch {
      /* IndexedDB 不可用时直接回 CDN */
    }
  }

  // ③ CDN 流
  return { src: audioUrl(file), from: 'cdn' };
}

/**
 * 播放优先级排行（cache > library > cdn），给 UI 标「本地 / 在线」用。
 */
export function originRank(origin: AudioOrigin): number {
  return origin === 'cache' ? 0 : origin === 'library' ? 1 : 2;
}

/* ------------------------------------------------------------------ *
 * 清单合并（执行方案 §3.9 / §4.5）
 * ------------------------------------------------------------------ */

export interface AudioChoice {
  /** book-6-test-1 */
  key: string;
  label: string;
  sections: IeltsAudioSection[];
  /** 该套的「最好来源」：已缓存 > 已导入 > 仅 CDN > 都没有 */
  availability: 'cache' | 'import' | 'cdn' | 'none';
  /** 该册在 audioConfig 里且未完整缓存 */
  downloadable: boolean;
  book: number;
}

/**
 * 以 audioConfig 的册为骨架，叠加三类来源：
 * ① 已缓存（磁盘 files/）、② 已导入（IndexedDB）、③ 可选：远端 index.json。
 *
 * 同一 book-test 出现多份时段表取并集；**config 已有的段保留 config 的路径**
 * （带扩展名，才能对上缓存里的真实文件名），导入只补 config 没声明的段。
 */
export async function loadAudioLibrary(): Promise<AudioChoice[]> {
  await reconcileAudioCache();
  const [remote, importedBooks] = await Promise.all([
    loadIeltsAudioManifest(),
    listLibrary().catch(() => []),
  ]);

  const choices = new Map<string, AudioChoice>();
  const importedKeys = new Set<string>();

  // ① 骨架：可下载的样例册（config 优先，后两步只补它没有的）
  for (const spec of AUDIO_CONFIG) {
    for (const test of spec.tests) {
      const key = `book-${spec.book}-test-${test.test}`;
      choices.set(key, {
        key,
        label: `${spec.label} · Test ${test.test}`,
        sections: [...test.sections]
          .sort((a, b) => a - b)
          .map((section) => ({
            section,
            file: `${spec.rootDir}/test-${test.test}/section-${section}.${spec.ext}`,
          })),
        availability: 'cdn',
        downloadable: true,
        book: spec.book,
      });
    }
  }

  // ③ 远端 index.json（以后补上了也照样读；config 优先，保持后向兼容）
  if (remote) {
    for (const choice of audioChoices(remote)) {
      if (choices.has(choice.key)) continue;
      choices.set(choice.key, { ...choice, availability: 'cdn', downloadable: false });
    }
  }

  // ② 已导入（IndexedDB）：段表取并集，同名套以导入优先
  for (const book of importedBooks) {
    for (const test of book.tests) {
      const key = `book-${book.book}-test-${test.test}`;
      const existing = choices.get(key);
      const sections = existing ? [...existing.sections] : [];
      for (const section of test.sections) {
        if (sections.some((item) => item.section === section)) continue;
        sections.push({
          section,
          file: `book-${String(book.book).padStart(2, '0')}/test-${test.test}/section-${section}`,
        });
      }
      sections.sort((a, b) => a.section - b.section);
      importedKeys.add(key);
      const spec = bookSpec(book.book);
      const expected = spec ? spec.tests.find((item) => item.test === test.test)?.sections.length : 4;
      choices.set(key, {
        key,
        label: `${existing?.label ?? `剑桥雅思 ${book.book} · Test ${test.test}`}${
          expected && sections.length < expected ? '（缺段）' : ''
        }`,
        sections,
        availability: existing?.availability ?? 'import',
        downloadable: spec ? getBookState(spec.book).phase !== 'ready' : false,
        book: book.book,
      });
    }
  }

  // 用磁盘现状给每一项定性（cache > import > cdn）
  for (const choice of choices.values()) {
    const spec = bookSpec(choice.book);
    const cached = spec ? cachedFilesOf(choice.book) : new Set<string>();
    const cachedHere = spec
      ? choice.sections.filter((section) => cached.has(section.file)).length
      : 0;
    if (cachedHere > 0) choice.availability = 'cache';
    else if (importedKeys.has(choice.key)) choice.availability = 'import';
    else if (spec) choice.availability = 'cdn';
    if (spec) choice.downloadable = getBookState(spec.book).phase !== 'ready';
  }

  return [...choices.values()].sort((a, b) =>
    a.label.localeCompare(b.label, 'zh-Hans-CN', { numeric: true })
  );
}

/**
 * 读远端清单；没有配 base（或 CDN 上没有 index.json）时返回 null。
 *
 * 现在清单的主要来源是 `audioConfig.ts`，这里只作为「以后补了远端清单」的后向兼容入口，
 * 所以没配 base 时干脆不发请求。
 */
export async function loadIeltsAudioManifest(): Promise<IeltsAudioManifest | null> {
  if (!hasAudioBase) return null;
  try {
    const res = await fetch(`${AUDIO_BASE}/index.json`, { cache: 'no-cache' });
    if (!res.ok) return null;
    const data = (await res.json()) as IeltsAudioManifest;
    if (!Array.isArray(data?.books) || data.books.length === 0) return null;
    return data;
  } catch {
    return null;
  }
}

/** 把清单摊平成「书 → 套 → section」的下拉选项 */
export function audioChoices(manifest: IeltsAudioManifest): AudioChoice[] {
  const choices: AudioChoice[] = [];
  for (const book of manifest.books) {
    for (const test of book.tests) {
      if (!test.sections?.length) continue;
      choices.push({
        key: `book-${book.book}-test-${test.test}`,
        label: `剑桥雅思 ${book.book} · Test ${test.test}`,
        sections: [...test.sections].sort((a, b) => a.section - b.section),
        availability: 'cdn',
        downloadable: false,
        book: book.book,
      });
    }
  }
  return choices;
}

/** Android 无 MediaSession 时的兜底：至少把音频接进 App 的通知栏播放控制 */
export type MediaSessionSupport = 'native' | 'web' | 'none';

export function mediaSessionSupport(): MediaSessionSupport {
  if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
    return Capacitor.isNativePlatform() ? 'native' : 'web';
  }
  return 'none';
}

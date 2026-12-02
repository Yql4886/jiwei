import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Download, HardDrive, RotateCcw, Trash2, Upload, X } from 'lucide-react';
import ConfirmDialog from './ConfirmDialog';
import { useToast } from '../hooks/useToast';
import {
  deleteBook,
  importAudioFiles,
  importAudioZip,
  listLibrary,
  storageEstimate,
  type LibraryBook,
} from '../lib/audioLibrary';
import { AUDIO_CONFIG, expectedFileCount, type AudioBookSpec } from '../lib/audioConfig';
import { hasAudioBase } from '../lib/ieltsAudio';
import { isNative } from '../lib/native';
import {
  cancelDownload,
  deleteBookCache,
  downloadBook,
  errorHint,
  getBookState,
  isBusy,
  reconcileAudioCache,
  retryDownload,
  subscribeAudioCache,
  totalCacheBytes,
  type BookCacheState,
} from '../lib/audioCache';

function formatMb(bytes: number): string {
  if (bytes <= 0) return '0 MB';
  const mb = bytes / 1024 / 1024;
  return mb >= 1024 ? `${(mb / 1024).toFixed(1)} GB` : `${mb.toFixed(1)} MB`;
}

/** 订阅某一册的缓存状态（useSyncExternalStore：只有订阅者重渲染，10 Hz 进度不会拖垮整页） */
function useBookCache(book: number): BookCacheState {
  return useSyncExternalStore(
    subscribeAudioCache,
    () => getBookState(book),
    () => getBookState(book)
  );
}

/**
 * 设置页的「雅思音频库」。
 *
 * 两个分区，语义不能混：
 * - **可下载**：从 CDN 按册下载到应用私有目录（Directory.Data），本地优先播放；
 * - **已导入**：`<input type=file>` + fflate + IndexedDB（原流程，一行未改，作为兜底）。
 *
 * 两个「删除」也必须说清删的是哪一套存储：缓存删的是 files/ 下的目录与 zip，
 * 导入删的是 IndexedDB 里的 blob。混在一起就会出现「删了还在」的错觉。
 */
export default function AudioLibraryPanel() {
  const { showToast } = useToast();
  const native = isNative();
  const [books, setBooks] = useState<LibraryBook[]>([]);
  const [usage, setUsage] = useState({ usage: 0, quota: 0 });
  const [cacheBytes, setCacheBytes] = useState(0);
  const [cachedCount, setCachedCount] = useState(0);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [pendingBook, setPendingBook] = useState<number | null>(null);
  /* 删除整册是不可恢复操作（源素材已不在电脑上），必须先确认（P1-05） */
  const [pendingDelete, setPendingDelete] = useState<LibraryBook | null>(null);
  const [pendingCacheDelete, setPendingCacheDelete] = useState<AudioBookSpec | null>(null);
  const zipRef = useRef<HTMLInputElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const refresh = useCallback(async () => {
    setBooks(await listLibrary());
    setUsage(await storageEstimate());
    setCacheBytes(totalCacheBytes());
    setCachedCount(
      AUDIO_CONFIG.filter((spec) => getBookState(spec.book).phase === 'ready').length
    );
  }, []);

  /* 启动对账：清 .staging、清无主 zip、按磁盘修正 ready（无缓存时是 no-op） */
  useEffect(() => {
    void reconcileAudioCache().then(refresh);
  }, [refresh]);

  /**
   * 支持一次选多个 zip（系统选择器里长按可多选）。
   * 一本书一个包时逐个导入太累，17 本要点 17 次，所以这里循环处理并汇总成一条提示。
   */
  async function handleZip(files: File[]) {
    setBusy(true);
    setProgress(0);
    const done: string[] = [];
    const problems: string[] = [];
    try {
      for (const file of files) {
        setProgress(0);
        try {
          const result = await importAudioZip(file, pendingBook, setProgress);
          if (result.tracks === 0) {
            problems.push(
              `${file.name}：` +
                (result.skipped.length > 0 ? `没认出音频条目（示例：${result.skipped[0]}）` : '没有音频文件')
            );
            continue;
          }
          const missing = result.incomplete
            .map((item) => `T${item.test} 缺 S${item.missing.join('/')}`)
            .join('、');
          done.push(`第 ${result.book} 册 ${result.tracks} 段${missing ? `（${missing}）` : ''}`);
        } catch (error) {
          problems.push(`${file.name}：${error instanceof Error ? error.message : '导入失败'}`);
        }
      }
      await refresh();
      if (done.length > 0) {
        showToast(
          (files.length > 1 ? `已导入 ${done.length} 个包：` : '') +
            done.join('；') +
            (problems.length > 0 ? `。${problems.length} 个包失败：${problems[0]}` : ''),
          {
            variant: problems.length > 0 ? 'warning' : 'success',
            durationMs: problems.length > 0 ? 9000 : undefined,
          }
        );
      } else if (problems.length > 0) {
        showToast(`导入失败：${problems[0]}`, { variant: 'danger' });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : '导入失败';
      showToast(`导入失败：${message}`, { variant: 'danger' });
    } finally {
      setBusy(false);
      setProgress(0);
      if (zipRef.current) zipRef.current.value = '';
    }
  }

  async function handleFiles(files: File[]) {
    setBusy(true);
    try {
      const result = await importAudioFiles(files, pendingBook, null);
      if (result.tracks === 0) {
        showToast('文件名里没认出 Test N / Section M，请按「…-Test 1-Section 2.mp3」命名后再试', {
          variant: 'warning',
        });
        return;
      }
      showToast(`已导入 ${result.tracks} 段（${formatMb(result.bytes)}）`, { variant: 'success' });
      await refresh();
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  async function removeImported(book: number) {
    setBusy(true);
    try {
      await deleteBook(book);
      await refresh();
      setPendingDelete(null);
      showToast(`已删除第 ${book} 册的已导入音频`, { variant: 'info' });
    } finally {
      setBusy(false);
    }
  }

  async function removeCache(spec: AudioBookSpec) {
    setBusy(true);
    try {
      await deleteBookCache(spec.book);
      await refresh();
      setPendingCacheDelete(null);
      showToast(`已删除第 ${spec.book} 册的缓存（不影响已导入音频）`, { variant: 'info' });
    } finally {
      setBusy(false);
    }
  }

  const quotaText =
    usage.quota > 0
      ? `缓存 ${formatMb(cacheBytes)}（${cachedCount} 册） · 导入 ${formatMb(usage.usage)}`
      : `缓存 ${formatMb(cacheBytes)}（${cachedCount} 册）`;

  return (
    <div className="group">
      <div className="group-row">
        <div className="audio-lib">
          <div className="audio-lib-head">
            <span className="muted">
              <HardDrive size={16} aria-hidden="true" /> {quotaText}
            </span>
            <label className="audio-lib-book">
              册号
              <select
                className="input select"
                value={pendingBook ?? ''}
                onChange={(event) =>
                  setPendingBook(event.target.value ? Number(event.target.value) : null)
                }
                aria-label="本次导入的册号（压缩包里认不出时使用）"
              >
                <option value="">自动识别</option>
                {Array.from({ length: 18 }, (_, index) => index + 4).map((book) => (
                  <option key={book} value={book}>
                    第 {book} 册
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* ---------- 可下载（CDN → 私有目录） ---------- */}
          <h3 className="audio-lib-section">可下载（来自内置清单）</h3>
          {!native ? (
            <p className="field-hint">
              网页版不支持按册下载，请用下面的「导入 zip」把这一册导进来。
            </p>
          ) : !hasAudioBase ? (
            <p className="field-error" role="alert">
              构建时没配 VITE_IELTS_AUDIO_BASE，按册下载与在线回退都不可用（见 client/.env.example）。
              已有的导入音频不受影响。
            </p>
          ) : (
            <ul className="audio-lib-list">
              {AUDIO_CONFIG.map((spec) => (
                <DownloadRow
                  key={spec.book}
                  spec={spec}
                  onChanged={refresh}
                  onAskDelete={() => setPendingCacheDelete(spec)}
                />
              ))}
            </ul>
          )}

          {/* ---------- 已导入（IndexedDB，原流程） ---------- */}
          <h3 className="audio-lib-section">已导入（本机选择器导入）</h3>
          {books.length === 0 ? (
            <p className="field-hint">
              还没有导入本机音频。压缩包直接选即可（设置 → 雅思音频库 → 导入 zip）。
            </p>
          ) : (
            <ul className="audio-lib-list">
              {books.map((book) => {
                const tracks = book.tests.reduce((sum, test) => sum + test.sections.length, 0);
                const missing = book.tests
                  .filter((test) => test.sections.length < 4)
                  .map((test) => `T${test.test} 缺 ${4 - test.sections.length} 段`);
                return (
                  <li key={book.book}>
                    {/* 按册折叠（P3-03）：默认一行「4 套 · 16 段」，展开才看 T1–T4，
                        18 册不必每册都铺开四行 */}
                    <details className="audio-book">
                      <summary>
                        <strong>第 {book.book} 册</strong>
                        <span className="muted">
                          {book.tests.length} 套 · {tracks} 段
                          {missing.length > 0 ? ` · ${missing.join('、')}` : ''}
                        </span>
                      </summary>
                      <div className="audio-book-tests">
                        {book.tests.map((test) => (
                          <span key={test.test}>
                            T{test.test} · {test.sections.length} 段
                          </span>
                        ))}
                      </div>
                    </details>
                    <span className="num audio-lib-size">{formatMb(book.bytes)}</span>
                    <button
                      type="button"
                      className="icon-button"
                      aria-label={`删除第 ${book.book} 册已导入音频`}
                      disabled={busy}
                      onClick={() => setPendingDelete(book)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="audio-lib-actions">
            <input
              ref={zipRef}
              type="file"
              accept=".zip"
              multiple
              hidden
              onChange={(event) => {
                const files = Array.from(event.target.files ?? []);
                if (files.length > 0) void handleZip(files);
              }}
            />
            <input
              ref={fileRef}
              type="file"
              accept=".mp3,.m4a,.aac,.wav,.ogg"
              multiple
              hidden
              onChange={(event) => {
                const files = Array.from(event.target.files ?? []);
                if (files.length > 0) void handleFiles(files);
              }}
            />
            <button
              type="button"
              className="btn btn-secondary"
              disabled={busy}
              onClick={() => zipRef.current?.click()}
            >
              <Upload size={16} />
              导入 zip
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              disabled={busy}
              onClick={() => fileRef.current?.click()}
            >
              <Download size={16} />
              选音频文件
            </button>
          </div>

          {busy && progress > 0 && (
            <p className="field-hint" role="status">
              解压中… {progress}%
            </p>
          )}
          {busy && progress === 0 && (
            <p className="field-hint" role="status">
              处理中…
            </p>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={pendingDelete !== null}
        title={pendingDelete ? `删除第 ${pendingDelete.book} 册已导入音频？` : ''}
        message={
          pendingDelete
            ? `将删除本机 IndexedDB 里保存的第 ${pendingDelete.book} 册音频（${formatMb(
                pendingDelete.bytes
              )}）。下载缓存不受影响；删除后 App 里无法恢复，需要时只能重新导入这一册的 zip。`
            : ''
        }
        confirmText="删除已导入音频"
        busy={busy}
        onConfirm={() => pendingDelete && void removeImported(pendingDelete.book)}
        onCancel={() => {
          if (!busy) setPendingDelete(null);
        }}
      />

      <ConfirmDialog
        open={pendingCacheDelete !== null}
        title={pendingCacheDelete ? `删除第 ${pendingCacheDelete.book} 册缓存？` : ''}
        message={
          pendingCacheDelete
            ? `将删除应用私有目录里第 ${pendingCacheDelete.book} 册的解压文件与压缩包。已导入的音频不受影响；删除后再播放会自动回退到在线（CDN）。`
            : ''
        }
        confirmText="删除本册缓存"
        busy={busy}
        onConfirm={() => pendingCacheDelete && void removeCache(pendingCacheDelete)}
        onCancel={() => {
          if (!busy) setPendingCacheDelete(null);
        }}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * 一册一行：未缓存 → 下载；下载中 → 进度 + 取消；解压中 → 进度；
 * 已缓存 → 占用 + 删除；失败 → 原因 + 重试
 * ------------------------------------------------------------------ */

function DownloadRow({
  spec,
  onChanged,
  onAskDelete,
}: {
  spec: AudioBookSpec;
  onChanged: () => void | Promise<void>;
  onAskDelete: () => void;
}) {
  const { showToast } = useToast();
  const state = useBookCache(spec.book);
  const [acting, setActing] = useState(false);
  const percent = Math.round(state.progress * 100);
  const busy = isBusy(state.phase);
  const total = expectedFileCount(spec);
  const tests = spec.tests.length;

  async function run(action: () => Promise<void>, failTitle: string) {
    setActing(true);
    try {
      await action();
      await onChanged();
    } catch (error) {
      showToast(`${failTitle}：${error instanceof Error ? error.message : '未知错误'}`, {
        variant: 'danger',
      });
    } finally {
      setActing(false);
    }
  }

  const meta = (
    <span className="audio-dl-meta">
      <span>
        {tests} 套 · {total} 段
      </span>
      {spec.zipBytes ? <span>· {formatMb(spec.zipBytes)}</span> : null}
      {state.phase === 'ready' ? <span>· 已缓存 {formatMb(state.bytes)}</span> : null}
      {state.phase === 'ready' && state.missing.length > 0 ? (
        <span>· 缺 {state.missing.slice(0, 3).join('、')}</span>
      ) : null}
    </span>
  );

  return (
    <li>
      <div className="audio-dl">
        <div className="audio-dl-row">
          <span className="audio-lib-name">
            <strong>第 {spec.book} 册</strong>
            {meta}
          </span>

          {state.phase === 'ready' ? (
            <button
              type="button"
              className="icon-button"
              aria-label={`删除第 ${spec.book} 册缓存`}
              disabled={acting}
              onClick={onAskDelete}
            >
              <Trash2 size={16} />
            </button>
          ) : state.phase === 'downloading' || state.phase === 'queued' ? (
            <button
              type="button"
              className="btn btn-ghost btn-small"
              /* ⚠️ 这里**不能**写 disabled={acting}：下载走的 run() 要等整条流程结束才复位 acting，
                 一写就等于「下载期间取消按钮永远点不动」（真机实测踩过）。取消本身幂等，多点无妨。 */
              onClick={() =>
                void run(async () => {
                  await cancelDownload(spec.book);
                  showToast(`已取消第 ${spec.book} 册的下载`, { variant: 'info' });
                }, '取消失败')
              }
            >
              <X size={14} />
              取消
            </button>
          ) : busy ? (
            <span className="muted audio-lib-size">
              {state.phase === 'extracting' ? '解压中' : '校验中'} {percent}%
            </span>
          ) : (
            <button
              type="button"
              className="btn btn-secondary btn-small"
              disabled={acting}
              onClick={() =>
                void run(
                  () =>
                    state.phase === 'failed'
                      ? retryDownload(spec.book)
                      : downloadBook(spec.book),
                  '下载失败'
                )
              }
            >
              {state.phase === 'failed' ? <RotateCcw size={14} /> : <Download size={14} />}
              {state.phase === 'failed' ? '重试' : '下载'}
            </button>
          )}
        </div>

        {(state.phase === 'downloading' || state.phase === 'extracting') && (
          <>
            <span
              className="progress-bar audio-dl-progress"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
              aria-label={`第 ${spec.book} 册下载进度`}
            >
              <span style={{ width: `${Math.max(2, percent)}%` }} />
            </span>
            <span className="audio-dl-meta">
              {state.phase === 'extracting'
                ? `解压中 ${percent}%`
                : `${percent}% · ${formatMb(state.bytesDone)} / ${formatMb(state.bytesTotal)}`}
            </span>
          </>
        )}

        {state.phase === 'failed' && state.error && (
          <span className="audio-dl-error">{errorHint(state.error, spec.zipBytes)}</span>
        )}
        {state.phase === 'cancelled' && <span className="audio-dl-meta">已取消，可重新下载</span>}
      </div>
    </li>
  );
}

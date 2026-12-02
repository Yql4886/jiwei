import { Unzip, UnzipInflate, UnzipPassThrough } from 'fflate';

/**
 * 按「册」导入音频：`<input type=file>` + fflate 流式解压 + IndexedDB。
 *
 * 为什么不用 Capacitor 的 filesystem / file-picker：
 * - WebView 里 `<input type="file">` 原生就能选文件，用户也熟悉；
 * - 存 IndexedDB 的 Blob 之后，网页版与 App 版走**同一套代码**，不需要为 App 单独维护一条路径；
 * - 只多一个 fflate（约 10 KB），比三个插件加起来轻得多。
 *
 * 三个必须注意的点（都踩过）：
 * 1. **流式解压**：一本转码后 50–60 MB，`unzipSync` 一次性解压低端机会 OOM；
 * 2. **必须能删**：否则只增不减，配额迟早爆；
 * 3. **导入后校验 section 齐不齐**：缺段要当场提示，不能等播放时才发现。
 */

const DB_NAME = 'jiwei-audio';
const DB_VERSION = 1;
const STORE = 'tracks';

export interface AudioTrackMeta {
  /** `${book}-${test}-${section}` */
  key: string;
  book: number;
  test: number;
  section: number;
  bytes: number;
  importedAt: number;
  fileName: string;
}

export interface AudioTrack extends AudioTrackMeta {
  blob: Blob;
}

export interface ImportResult {
  book: number;
  tests: { test: number; sections: number[] }[];
  tracks: number;
  bytes: number;
  /** 不满足「每套 4 段」的套，用于提示 */
  incomplete: { test: number; missing: number[] }[];
  skipped: string[];
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'key' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('打不开本地音频库'));
  });
}

function tx<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const transaction = db.transaction(STORE, mode);
        const request = run(transaction.objectStore(STORE));
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error ?? new Error('本地音频库操作失败'));
        transaction.oncomplete = () => db.close();
      })
  );
}

/** 从压缩包内的路径/文件名里解析出 book / test / section */
export function parseTrackName(name: string): { book: number | null; test: number | null; section: number | null } {
  const normalized = name.replace(/\\/g, '/');
  const book =
    /book-(\d{1,2})/i.exec(normalized)?.[1] ??
    /ielts\s*-?\s*(\d{2})/i.exec(normalized)?.[1] ??
    null;
  const test = /test\s*[-_ ]?\s*(\d)/i.exec(normalized)?.[1] ?? null;
  const section = /section\s*[-_ ]?\s*(\d)/i.exec(normalized)?.[1] ?? null;
  return {
    book: book ? Number(book) : null,
    test: test ? Number(test) : null,
    section: section ? Number(section) : null,
  };
}

const AUDIO_EXT = /\.(mp3|m4a|aac|wav|ogg)$/i;

/** 表头里出现这些就跳过（MAC 打包产生的垃圾文件） */
function isJunk(name: string): boolean {
  return name.startsWith('__MACOSX/') || name.endsWith('/') || /(^|\/)\._/.test(name);
}

/**
 * 流式解压 zip 并逐条落库。
 *
 * @param file 用户选的 zip
 * @param fallbackBook 压缩包里认不出册号时用这个（UI 上让用户选「这是第几册」）
 */
export async function importAudioZip(
  file: File,
  fallbackBook: number | null,
  onProgress?: (percent: number) => void
): Promise<ImportResult> {
  const collected: { name: string; data: Uint8Array }[] = [];
  const skipped: string[] = [];
  let entryCount = 0;

  const unzipper = new Unzip((entry) => {
    const name = entry.name;
    if (isJunk(name) || !AUDIO_EXT.test(name)) {
      if (!name.endsWith('/') && !isJunk(name)) skipped.push(name);
      // 不是音频的条目也必须 start()，否则解压流不会继续
      entry.ondata = () => undefined;
      entry.start();
      return;
    }
    entryCount += 1;
    const chunks: Uint8Array[] = [];
    entry.ondata = (error, chunk, final) => {
      if (error) return;
      if (chunk && chunk.length > 0) chunks.push(new Uint8Array(chunk));
      if (!final) return;
      const total = chunks.reduce((sum, part) => sum + part.length, 0);
      const merged = new Uint8Array(total);
      let offset = 0;
      for (const part of chunks) {
        merged.set(part, offset);
        offset += part.length;
      }
      collected.push({ name, data: merged });
      onProgress?.(Math.min(99, entryCount * 4));
    };
    entry.start();
  });
  unzipper.register(UnzipInflate);
  unzipper.register(UnzipPassThrough);

  await new Promise<void>((resolve, reject) => {
    const reader = file.stream().getReader();
    const pump = (): void => {
      reader
        .read()
        .then(({ done, value }) => {
          if (done) {
            unzipper.push(new Uint8Array(0), true);
            resolve();
            return;
          }
          if (value) unzipper.push(value, false);
          pump();
        })
        .catch(reject);
    };
    pump();
  });

  const result: ImportResult = {
    book: fallbackBook ?? 0,
    tests: [],
    tracks: 0,
    bytes: 0,
    incomplete: [],
    skipped: skipped.slice(0, 5),
  };

  const byTest = new Map<number, number[]>();
  let book = fallbackBook ?? 0;

  for (const item of collected) {
    const parsed = parseTrackName(item.name);
    if (parsed.book) book = parsed.book;
    if (!parsed.test || !parsed.section || !book) {
      result.skipped.push(item.name);
      continue;
    }

    // Uint8Array 的 buffer 类型可能是 SharedArrayBuffer，转成纯 ArrayBuffer 再交给 Blob
    const buffer = item.data.buffer.slice(
      item.data.byteOffset,
      item.data.byteOffset + item.data.byteLength
    ) as ArrayBuffer;
    const blob = new Blob([buffer], { type: 'audio/mpeg' });
    const track: AudioTrack = {
      key: `${book}-${parsed.test}-${parsed.section}`,
      book,
      test: parsed.test,
      section: parsed.section,
      bytes: blob.size,
      importedAt: Date.now(),
      fileName: item.name,
      blob,
    };
    await tx('readwrite', (store) => store.put(track));
    result.tracks += 1;
    result.bytes += blob.size;

    const sections = byTest.get(parsed.test) ?? [];
    sections.push(parsed.section);
    byTest.set(parsed.test, sections);
  }

  result.book = book;
  result.tests = [...byTest.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([test, sections]) => ({ test, sections: [...sections].sort() }));

  for (const item of result.tests) {
    const missing = [1, 2, 3, 4].filter((section) => !item.sections.includes(section));
    if (missing.length > 0) result.incomplete.push({ test: item.test, missing });
  }

  onProgress?.(100);
  return result;
}

/** 直接选单个音频文件（不想打包 zip 时） */
export async function importAudioFiles(
  files: File[],
  fallbackBook: number | null,
  fallbackTest: number | null
): Promise<ImportResult> {
  const result: ImportResult = {
    book: fallbackBook ?? 0,
    tests: [],
    tracks: 0,
    bytes: 0,
    incomplete: [],
    skipped: [],
  };
  const byTest = new Map<number, number[]>();
  let book = fallbackBook ?? 0;

  for (const file of files) {
    const parsed = parseTrackName(file.name);
    if (parsed.book) book = parsed.book;
    const test = parsed.test ?? fallbackTest;
    const section = parsed.section;
    if (!test || !section || !book) {
      result.skipped.push(file.name);
      continue;
    }
    const track: AudioTrack = {
      key: `${book}-${test}-${section}`,
      book,
      test,
      section,
      bytes: file.size,
      importedAt: Date.now(),
      fileName: file.name,
      blob: file,
    };
    await tx('readwrite', (store) => store.put(track));
    result.tracks += 1;
    result.bytes += file.size;
    const sections = byTest.get(test) ?? [];
    sections.push(section);
    byTest.set(test, sections);
  }

  result.book = book;
  result.tests = [...byTest.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([test, sections]) => ({ test, sections: [...sections].sort() }));
  return result;
}

/** 本地库里的全部音轨（不含 blob，省内存） */
export async function listTracks(): Promise<AudioTrackMeta[]> {
  const rows = await tx<AudioTrack[]>('readonly', (store) => store.getAll() as IDBRequest<AudioTrack[]>);
  return rows.map(({ blob: _blob, ...meta }) => meta);
}

export interface LibraryBook {
  book: number;
  tests: { test: number; sections: number[] }[];
  bytes: number;
}

/** 按册汇总，给设置页的「音频库」用 */
export async function listLibrary(): Promise<LibraryBook[]> {
  const tracks = await listTracks();
  const books = new Map<number, LibraryBook>();
  for (const track of tracks) {
    const entry = books.get(track.book) ?? { book: track.book, tests: [], bytes: 0 };
    entry.bytes += track.bytes;
    const test = entry.tests.find((item) => item.test === track.test);
    if (test) test.sections.push(track.section);
    else entry.tests.push({ test: track.test, sections: [track.section] });
    books.set(track.book, entry);
  }
  return [...books.values()]
    .map((item) => ({
      ...item,
      tests: item.tests
        .sort((a, b) => a.test - b.test)
        .map((test) => ({ test: test.test, sections: test.sections.sort() })),
    }))
    .sort((a, b) => a.book - b.book);
}

export async function getTrack(book: number, test: number, section: number): Promise<AudioTrack | null> {
  const key = `${book}-${test}-${section}`;
  const row = await tx<AudioTrack | undefined>('readonly', (store) => store.get(key) as IDBRequest<AudioTrack | undefined>);
  return row ?? null;
}

export async function deleteBook(book: number): Promise<void> {
  const tracks = await listTracks();
  /* 这条是**不可恢复**的删除（IndexedDB 里的音轨），唯一入口是设置页
     「删除已导入音频」的二次确认。留一行日志：真机上一旦出现「音频自己没了」，
     `adb logcat | findstr audioLibrary` 能立刻分辨是用户删的、还是别的路径删的。 */
  const doomed = tracks.filter((item) => item.book === book);
  console.warn(`[audioLibrary] 删除第 ${book} 册已导入音频：${doomed.length} 段`, new Error('stack').stack);
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(STORE, 'readwrite');
    const store = transaction.objectStore(STORE);
    for (const track of doomed) store.delete(track.key);
    transaction.oncomplete = () => {
      db.close();
      resolve();
    };
    transaction.onerror = () => reject(transaction.error ?? new Error('删除失败'));
  });
}

/** 估算占用（IndexedDB 一般没有硬上限，但浏览器会给配额） */
export async function storageEstimate(): Promise<{ usage: number; quota: number }> {
  if (typeof navigator === 'undefined' || !navigator.storage?.estimate) {
    return { usage: 0, quota: 0 };
  }
  const estimate = await navigator.storage.estimate();
  return { usage: estimate.usage ?? 0, quota: estimate.quota ?? 0 };
}

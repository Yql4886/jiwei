/**
 * 音频「册清单」的唯一来源。
 *
 * 合规说明：仓库与 README 只保留样例条目（当前 2 册），不提供完整套件索引；
 * 真实地址一律来自构建变量 VITE_IELTS_AUDIO_BASE，代码里不出现任何 CDN 主机名。
 *
 * 为什么从 `public/ielts-audio/index.json` 搬到这里：
 * 1. 安装包不再携带整册音频后，清单不能再依赖远端 index.json（CDN 上可能根本没有这个文件）；
 * 2. 清单是「哪些册可以下载 + 每册有几套几段」的事实，属于代码而非素材，版本化才可追溯；
 * 3. 远端 index.json 以后补上了也照样能读，见 `ieltsAudio.ts` 的 `loadIeltsAudioManifest()`。
 *
 * ⚠️ 套号必须逐册写清：剑桥 12 的套号是 5–8，不能假设 1–4（pack-audio-zip.ps1 里踩过）。
 */

export interface AudioBookTestSpec {
  test: number;
  sections: number[];
}

export interface AudioBookSpec {
  book: number;
  label: string;
  /** 相对 AUDIO_BASE 的 zip 路径 */
  zipPath: string;
  /** 下载前展示用；未知可省略，下载后以实际事件为准 */
  zipBytes?: number;
  /** zip 内顶层目录名，解压后作为 books/ 下的目录名（必须与文件名前缀一致） */
  rootDir: string;
  /** 该册实际存在的套与段 */
  tests: AudioBookTestSpec[];
  ext: 'mp3' | 'm4a';
}

/**
 * 可「按册下载」的样例清单。
 *
 * 只放 1–2 册：这是演示与自用的样例，不是完整套件索引。
 * 新增一册只需要往数组里加条目，并把对应 zip 传到 CDN 根目录（与 AUDIO_BASE 同层）。
 */
export const AUDIO_CONFIG: readonly AudioBookSpec[] = [
  {
    book: 6,
    label: '剑桥雅思 6',
    zipPath: 'ielts-06-audio.zip',
    zipBytes: 70_733_497,
    rootDir: 'book-06',
    tests: [1, 2, 3, 4].map((test) => ({ test, sections: [1, 2, 3, 4] })),
    ext: 'mp3',
  },
  {
    book: 7,
    label: '剑桥雅思 7',
    zipPath: 'ielts-07-audio.zip',
    zipBytes: 121_380_781,
    rootDir: 'book-07',
    tests: [1, 2, 3, 4].map((test) => ({ test, sections: [1, 2, 3, 4] })),
    ext: 'mp3',
  },
];

/** 解压校验通过后是否保留 zip（false = 省一倍空间，重装/损坏需重下） */
export const AUDIO_KEEP_ZIP = false;

export const bookSpec = (book: number): AudioBookSpec | null =>
  AUDIO_CONFIG.find((item) => item.book === book) ?? null;

/** 期望文件相对路径，例如 book-06/test-3/section-2.mp3 */
export function expectedFiles(spec: AudioBookSpec): string[] {
  const out: string[] = [];
  for (const test of spec.tests) {
    for (const section of test.sections) {
      out.push(`${spec.rootDir}/test-${test.test}/section-${section}.${spec.ext}`);
    }
  }
  return out;
}

/** 期望段数（16 = 4 套 × 4 段），用于「至少 12 段」这类判据 */
export function expectedFileCount(spec: AudioBookSpec): number {
  return spec.tests.reduce((sum, test) => sum + test.sections.length, 0);
}

/** 缺段清单，形如 ['T3/S4']：缺段不算下载失败，但要如实告知 */
export function missingLabels(spec: AudioBookSpec, present: string[]): string[] {
  const have = new Set(present);
  const out: string[] = [];
  for (const test of spec.tests) {
    for (const section of test.sections) {
      const rel = `${spec.rootDir}/test-${test.test}/section-${section}.${spec.ext}`;
      if (!have.has(rel)) out.push(`T${test.test}/S${section}`);
    }
  }
  return out;
}

import { useRef, useState } from 'react';
import { Download, Upload } from 'lucide-react';
import ConfirmDialog from './ConfirmDialog';
import { useToast } from '../hooks/useToast';
import { api } from '../api';
import { listLibrary } from '../lib/audioLibrary';
import { describeFailure } from '../lib/errors';

/**
 * 数据备份与恢复（P3-06）。
 *
 * 为什么必须有：记录只存在本机（网页版在 `server/data`，App 在 WebView 的 IndexedDB 里），
 * 卸载 / 换机 / 清数据就是全部消失，而音频素材已经只剩 App 里的那一份。
 *
 * 约定：
 * - 导出是**服务端整库快照 + 音频清单**；音频文件本身在 IndexedDB，不进 JSON。
 * - 导入分两种模式：合并（默认，重复按时间/习惯+日期跳过）与覆盖（先清空）。
 * - 覆盖不可撤销，必须先过确认弹层；导入失败由服务端整体回滚。
 */

type Mode = 'merge' | 'replace';

interface BackupSummary {
  habits?: number;
  checkins?: number;
  focusSessions?: number;
  runs?: number;
  attempts?: number;
  audio?: unknown[];
}

interface BackupFile {
  format?: string;
  version?: number;
  exportedAt?: string;
  habits?: unknown[];
  checkins?: unknown[];
  focusSessions?: unknown[];
  runs?: unknown[];
  attempts?: unknown[];
  audio?: unknown[];
  settings?: { themeMode?: string; accent?: string };
}

function summarize(data: BackupFile): BackupSummary {
  return {
    habits: data.habits?.length ?? 0,
    checkins: data.checkins?.length ?? 0,
    focusSessions: data.focusSessions?.length ?? 0,
    runs: data.runs?.length ?? 0,
    attempts: data.attempts?.length ?? 0,
    audio: data.audio,
  };
}

function download(filename: string, text: string) {
  const blob = new Blob([text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export default function DataBackupPanel() {
  const { showToast } = useToast();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<Mode>('merge');
  const [pending, setPending] = useState<{ data: BackupFile; summary: BackupSummary } | null>(null);

  async function exportBackup() {
    if (busy) return;
    setBusy(true);
    try {
      const data = (await api.get<BackupFile & Record<string, unknown>>('/backup')) as BackupFile;
      /* 音频只导出清单：文件在 IndexedDB 里，塞进 JSON 会变成几百 MB 的 base64 */
      const books = await listLibrary().catch(() => []);
      data.audio = books.map((book) => ({
        book: book.book,
        tests: book.tests.length,
        sections: book.tests.reduce((sum, test) => sum + test.sections.length, 0),
        bytes: book.bytes,
      }));
      const stamp = new Date().toISOString().slice(0, 10);
      download(`jiwei-backup-${stamp}.json`, JSON.stringify(data, null, 2));
      showToast(
        `已导出：${data.habits?.length ?? 0} 个习惯、${data.runs?.length ?? 0} 次跑步、${
          data.attempts?.length ?? 0
        } 条成绩`,
        { variant: 'success' }
      );
    } catch (error) {
      showToast(describeFailure(error, '导出'), { variant: 'danger' });
    } finally {
      setBusy(false);
    }
  }

  async function pickFile(file: File) {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as BackupFile;
      if (parsed.format !== 'jiwei-backup') {
        showToast('这不是积微的备份文件（缺少 format: jiwei-backup）', { variant: 'danger' });
        return;
      }
      setPending({ data: parsed, summary: summarize(parsed) });
    } catch {
      showToast('备份文件读不出来：不是合法 JSON', { variant: 'danger' });
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  async function applyImport() {
    if (!pending) return;
    setBusy(true);
    try {
      const result = await api.post<{ mode: Mode; imported: Record<string, number> }>('/backup', {
        mode,
        data: pending.data,
      });
      const imported = result.imported;
      setPending(null);
      showToast(
        `已导入 ${imported.habits ?? 0} 个习惯、${imported.checkins ?? 0} 条打卡、${
          imported.runs ?? 0
        } 次跑步、${imported.attempts ?? 0} 条成绩，页面即将刷新`,
        { variant: 'success', durationMs: 4000 }
      );
      /* 导入会改 habits/统计/主题，刷新一次比逐个 hook 重取更可靠 */
      window.setTimeout(() => window.location.reload(), 1600);
    } catch (error) {
      showToast(describeFailure(error, '导入'), { variant: 'danger' });
    } finally {
      setBusy(false);
    }
  }

  const summaryText = pending
    ? `${pending.summary.habits} 个习惯 / ${pending.summary.checkins} 条打卡 / ${
        pending.summary.focusSessions
      } 段专注 / ${pending.summary.runs} 次跑步 / ${pending.summary.attempts} 条成绩`
    : '';

  return (
    <div className="group">
      <div className="group-row settings-line">
        <div className="segmented settings-segmented" role="group" aria-label="导入方式">
          <button
            type="button"
            className={mode === 'merge' ? 'active' : ''}
            aria-pressed={mode === 'merge'}
            onClick={() => setMode('merge')}
          >
            合并
          </button>
          <button
            type="button"
            className={mode === 'replace' ? 'active' : ''}
            aria-pressed={mode === 'replace'}
            onClick={() => setMode('replace')}
          >
            覆盖
          </button>
        </div>
        <p className="field-hint">
          {mode === 'merge'
            ? '合并：把备份里的记录并进来，重复的按「习惯名 / 时间戳 / 习惯+日期」跳过。'
            : '覆盖：先清空本机的习惯、打卡、专注、跑步与成绩，再写入备份。不可撤销。'}
        </p>
      </div>

      <div className="group-row audio-lib-actions">
        <input
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void pickFile(file);
          }}
        />
        <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => void exportBackup()}>
          <Download size={16} aria-hidden="true" />
          导出备份
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          disabled={busy}
          onClick={() => fileRef.current?.click()}
        >
          <Upload size={16} aria-hidden="true" />
          导入备份
        </button>
      </div>

      <div className="group-row">
        <p className="field-hint">
          备份包含习惯、打卡、专注、跑步（含轨迹点）、模考与雅思成绩，以及主题设置；
          音频只导出清单，因为音轨存在浏览器 IndexedDB 里，导入后需要重新导入那一册的 zip。
        </p>
      </div>

      <ConfirmDialog
        open={pending !== null}
        title={mode === 'replace' ? '覆盖导入这份备份？' : '合并导入这份备份？'}
        message={
          pending
            ? `${summaryText}。${
                mode === 'replace'
                  ? '本机现有数据会先被清空，之后只能靠另一份备份找回。'
                  : '重复记录会自动跳过。'
              }${pending.summary.audio?.length ? '音频不会随备份恢复。' : ''}`
            : ''
        }
        confirmText={mode === 'replace' ? '清空并导入' : '合并导入'}
        busy={busy}
        onConfirm={() => void applyImport()}
        onCancel={() => {
          if (!busy) setPending(null);
        }}
      />
    </div>
  );
}

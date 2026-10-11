import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import InlineBanner from './InlineBanner';
import { api } from '../api';
import { useHabits } from '../hooks/useHabits';
import { useSubmit } from '../hooks/useSubmit';
import { useToast } from '../hooks/useToast';
import { formatKm, formatRunDuration } from '../lib/geo';
import {
  clearRunDraft,
  formatDraftTime,
  readRunDraft,
  writeRunDraft,
  type RunDraft,
  type RunDraftPayload,
} from '../lib/runDraft';

/**
 * 「有 1 条跑步还没保存」的入口。
 *
 * 为什么必须挂在列表页与今日页：保存失败后用户会离开实时页，
 * 而草稿原来只出现在 /run/live 的未开始分支——回去就再也找不到那条轨迹了
 * （docs/UI-方案-iOS风格.md §4.3.1）。
 */
export default function RunDraftCard({ onChanged }: { onChanged?: () => void }) {
  const navigate = useNavigate();
  const { refresh } = useHabits();
  const { showToast } = useToast();
  const [draft, setDraft] = useState<RunDraft | null>(() => readRunDraft());
  const [storeFailed, setStoreFailed] = useState(false);
  const payloadRef = useRef<RunDraftPayload | null>(null);

  const submit = useSubmit<{ run: { id: number } }>(
    (signal) =>
      api.post<{ run: { id: number } }>('/runs', payloadRef.current, {
        timeoutMs: 60_000,
        signal,
      }),
    { deadlineMs: 60_000 }
  );

  if (!draft) return null;

  async function retry() {
    if (!draft) return;
    payloadRef.current = draft.payload;
    try {
      setDraft(writeRunDraft(draft.payload));
      setStoreFailed(false);
    } catch {
      setStoreFailed(true);
    }
    const outcome = await submit.run();
    if (outcome.ok && outcome.data) {
      clearRunDraft();
      setDraft(null);
      if (draft.payload.habitId) void refresh();
      showToast('已保存，并完成打卡', { variant: 'success' });
      onChanged?.();
      navigate(`/run/${outcome.data.run.id}`, { replace: true });
      return;
    }
    if (outcome.state === 'canceled') return;
    showToast(
      outcome.state === 'timeout'
        ? `保存超时：服务器没在 ${submit.deadlineSeconds} 秒内确认。轨迹仍在本机，可以直接重试。`
        : outcome.state === 'offline'
          ? '没有网络：轨迹仍暂存在本机，联网后重试即可。'
          : '服务器内部错误，请稍后重试。轨迹仍暂存在本机。',
      { variant: 'danger' }
    );
  }

  return (
    <div className="draft-box">
      <p className="eyebrow">有 1 条未保存的跑步</p>
      <strong className="num">
        {formatKm(draft.payload.distanceMeters)} 公里 ·{' '}
        {formatRunDuration(draft.payload.durationSeconds)}
      </strong>
      <p className="muted">
        {formatDraftTime(draft.payload.startedAt)} 开始 · 已尝试保存{' '}
        <span className="num">{draft.attempts}</span> 次
        {draft.lastError ? ` · ${draft.lastError}` : ''}
      </p>
      {submit.error && !submit.isPending && (
        <InlineBanner variant="warn" title="这次仍然没有保存成功">
          {submit.error} 轨迹已暂存在本机，不会丢。
        </InlineBanner>
      )}
      {storeFailed && (
        <p className="field-error" role="alert">
          ⚠ 本机暂存不可用（隐私模式或空间不足）。保存成功前请不要关闭页面。
        </p>
      )}
      <button
        className="btn btn-primary btn-block"
        onClick={() => void retry()}
        disabled={submit.isPending}
        aria-busy={submit.isPending}
      >
        {submit.isPending && <span className="spinner" aria-hidden="true" />}
        {submit.isPending ? '保存中…' : '重试保存'}
      </button>
      <button
        className="btn btn-ghost btn-block"
        disabled={submit.isPending}
        onClick={() => {
          clearRunDraft();
          setDraft(null);
          onChanged?.();
          showToast('已丢弃暂存记录', { variant: 'warning' });
        }}
      >
        丢弃这条
      </button>
      {submit.isPending && (
        <p className="submit-note" role="status">
          已暂存在本机 · 正在上传（已等 <span className="num">{submit.elapsedSeconds}</span> 秒，最多等{' '}
          <span className="num">{submit.deadlineSeconds}</span> 秒）
        </p>
      )}
    </div>
  );
}

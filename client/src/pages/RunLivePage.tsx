import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Check, Pause, Play, Square } from 'lucide-react';
import BottomSheet from '../components/BottomSheet';
import RouteMap from '../components/RouteMap';
import SplitList from '../components/SplitList';
import { api } from '../api';
import { useHabits } from '../hooks/useHabits';
import { useRunTracker } from '../hooks/useRunTracker';
import { useToast } from '../hooks/useToast';
import { formatClock, formatKm, formatPace, formatRunDuration } from '../lib/geo';
import { INTENSITY_LABEL } from '../lib/runPlans';
import { localDateString } from '../lib/date';
import {
  clearRunDraft,
  formatDraftTime,
  readRunDraft,
  writeRunDraft,
  type RunDraft,
  type RunDraftPayload,
} from '../lib/runDraft';

export default function RunLivePage() {
  const [params] = useSearchParams();
  const requestedPlan = params.get('plan') ?? 'free';
  const tracker = useRunTracker(requestedPlan);
  const { habits, refresh } = useHabits();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [habitId, setHabitId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  /** 上次没保存成功的记录（断网 / 服务不可达）会留在本机等待重试 */
  const [draft, setDraft] = useState<RunDraft | null>(() => readRunDraft());
  const [saveError, setSaveError] = useState<string | null>(null);

  const running = tracker.status === 'running';
  const paused = tracker.status === 'paused';
  const started = running || paused || tracker.status === 'finished';
  const result = tracker.finished;
  const nextStage = tracker.plan.stages[tracker.stageIndex + 1] ?? null;

  // 跑步进行中防止误关页面导致记录丢失
  useEffect(() => {
    if (!running && !paused) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [running, paused]);

  function buildPayload(res: NonNullable<typeof result>): RunDraftPayload {
    return {
      kind: 'outdoor',
      planId: res.planId,
      startedAt: res.startedAt,
      endedAt: res.endedAt,
      durationSeconds: res.durationSeconds,
      distanceMeters: res.distanceMeters,
      calories: res.calories,
      habitId,
      checkinDate: habitId ? localDateString(new Date(res.startedAt)) : undefined,
      points: res.points,
      splits: res.splits,
    };
  }

  async function submit(payload: RunDraftPayload) {
    setSaving(true);
    setSaveError(null);
    try {
      // 轨迹最多 4000 点，弱网下要给上传留出比默认 15 秒更长的窗口
      const data = await api.post<{ run: { id: number } }>('/runs', payload, {
        timeoutMs: 60_000,
      });
      clearRunDraft();
      setDraft(null);
      if (payload.habitId) void refresh();
      showToast(payload.habitId ? '已保存，并完成打卡' : '已保存本次跑步');
      navigate(`/run/${data.run.id}`, { replace: true });
    } catch (error) {
      const message = error instanceof Error ? error.message : '保存失败，请稍后再试';
      // 保存失败先落本机草稿：断网不再直接丢掉整条轨迹
      setDraft(writeRunDraft(payload, message));
      setSaveError(message);
      setSaving(false);
      showToast('保存失败，已暂存到本机，可稍后重试');
    }
  }

  async function save() {
    if (!result) return;
    await submit(buildPayload(result));
  }

  function finishRun() {
    if (running) tracker.pause();
    tracker.stop();
    setSheetOpen(true);
  }

  if (!started) {
    return (
      <div className="page">
        <section className="glass-card run-start-card">
          <p className="eyebrow">训练课程</p>
          <h1>{tracker.plan.name}</h1>
          <p className="muted">{tracker.plan.summary}</p>

          {tracker.plan.stages.length > 0 && (
            <ul className="stage-preview">
              {tracker.plan.stages.map((stage, index) => (
                <li key={`${stage.name}-${index}`}>
                  <span className={`stage-tag ${stage.intensity}`}>
                    {INTENSITY_LABEL[stage.intensity]}
                  </span>
                  <span className="grow">{stage.name}</span>
                  <em>{formatClock(stage.seconds)}</em>
                </li>
              ))}
            </ul>
          )}

          {!tracker.gps.supported && (
            <p className="error-text">当前浏览器不支持定位，本次只能记录时长与阶段。</p>
          )}

          {draft && (
            <div className="draft-box">
              <p className="eyebrow">有 1 条未保存的跑步</p>
              <strong>
                {formatKm(draft.payload.distanceMeters)} 公里 ·{' '}
                {formatRunDuration(draft.payload.durationSeconds)}
              </strong>
              <p className="muted">
                {formatDraftTime(draft.payload.startedAt)} 开始 · 已尝试保存 {draft.attempts} 次
                {draft.lastError ? ` · ${draft.lastError}` : ''}
              </p>
              <button
                className="btn btn-primary btn-block"
                onClick={() => void submit(draft.payload)}
                disabled={saving}
              >
                {saving ? '保存中…' : '重试保存'}
              </button>
              <button
                className="btn btn-ghost btn-block"
                onClick={() => {
                  clearRunDraft();
                  setDraft(null);
                  showToast('已丢弃暂存记录');
                }}
              >
                丢弃这条
              </button>
            </div>
          )}

          <button
            className="btn btn-primary btn-block btn-large"
            onClick={() => tracker.start(requestedPlan)}
          >
            <Play size={20} fill="currentColor" />
            开始跑步
          </button>
          <Link to="/run" className="btn btn-ghost btn-block">
            换个课程
          </Link>
        </section>
      </div>
    );
  }

  return (
    <div className="page run-live">
      {tracker.stage && (
        <section className="stage-banner glass-card">
          <div className="stage-head">
            <span className={`stage-tag ${tracker.stage.intensity}`}>
              {INTENSITY_LABEL[tracker.stage.intensity]}
            </span>
            <strong>{tracker.stage.name}</strong>
            <span className="stage-remain">{formatClock(tracker.stageRemainingSeconds)}</span>
          </div>
          <div className="stage-progress">
            <i style={{ width: `${tracker.planProgress * 100}%` }} />
          </div>
          <p className="muted">
            第 {tracker.stageIndex + 1}/{tracker.plan.stages.length} 阶段
            {nextStage
              ? ` · 下一阶段：${nextStage.name} ${Math.round(nextStage.seconds / 60)} 分`
              : ' · 已是最后一个阶段'}
          </p>
        </section>
      )}

      <section className="run-metrics">
        <div className="run-metric glass-card">
          <span>距离</span>
          <strong>{formatKm(tracker.distanceMeters)}</strong>
          <small>公里</small>
        </div>
        <div className="run-metric glass-card">
          <span>时长</span>
          <strong>{formatClock(tracker.elapsedSeconds)}</strong>
          <small>时:分:秒</small>
        </div>
        <div className="run-metric glass-card">
          <span>当前配速</span>
          <strong>{formatPace(tracker.currentPace)}</strong>
          <small>每公里</small>
        </div>
        <div className="run-metric glass-card">
          <span>平均配速</span>
          <strong>{formatPace(tracker.avgPace)}</strong>
          <small>每公里</small>
        </div>
      </section>

      <section className="glass-card run-map-card">
        <RouteMap points={tracker.points} height={200} referencePace={tracker.avgPace} />
        <div className="gps-line">
          {tracker.gps.error ? (
            <span className="error-text">{tracker.gps.error}</span>
          ) : !tracker.gps.ready ? (
            <span className="muted">正在搜索卫星…</span>
          ) : (
            <span className="success-text">
              定位已就绪 · 精度约 {Math.round(tracker.gps.accuracy ?? 0)} 米
            </span>
          )}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>分段</h2>
          <span className="muted">本公里 {Math.round(tracker.splitProgress * 100)}%</span>
        </div>
        <div className="glass-card split-card">
          <div className="stage-progress split-current">
            <i style={{ width: `${tracker.splitProgress * 100}%` }} />
          </div>
          <SplitList splits={tracker.splits} compact />
        </div>
      </section>

      <div className="run-controls">
        {tracker.status === 'finished' ? (
          <button className="btn btn-primary btn-large" onClick={() => setSheetOpen(true)}>
            <Check size={18} />
            保存本次记录
          </button>
        ) : (
          <>
            {running && (
              <button className="btn btn-secondary btn-large" onClick={tracker.pause}>
                <Pause size={20} fill="currentColor" />
                暂停
              </button>
            )}
            {paused && (
              <button className="btn btn-primary btn-large" onClick={tracker.resume}>
                <Play size={20} fill="currentColor" />
                继续
              </button>
            )}
            <button className="btn btn-danger btn-large" onClick={finishRun}>
              <Square size={18} fill="currentColor" />
              结束
            </button>
          </>
        )}
      </div>

      <BottomSheet open={sheetOpen} title="完成本次跑步" onClose={() => setSheetOpen(false)}>
        {result && (
          <>
            <div className="run-metrics sheet-metrics">
              <div className="run-metric glass-card">
                <span>距离</span>
                <strong>{formatKm(result.distanceMeters)}</strong>
                <small>公里</small>
              </div>
              <div className="run-metric glass-card">
                <span>时长</span>
                <strong>{formatRunDuration(result.durationSeconds)}</strong>
                <small>&nbsp;</small>
              </div>
              <div className="run-metric glass-card">
                <span>平均配速</span>
                <strong>
                  {formatPace(
                    result.distanceMeters > 0
                      ? result.durationSeconds / (result.distanceMeters / 1000)
                      : null
                  )}
                </strong>
                <small>每公里</small>
              </div>
              <div className="run-metric glass-card">
                <span>消耗</span>
                <strong>{result.calories}</strong>
                <small>千卡（估算）</small>
              </div>
            </div>

            <label className="field">
              <span>关联习惯（保存后自动打卡）</span>
              <select
                className="input select"
                value={habitId ?? ''}
                onChange={(event) => setHabitId(event.target.value ? Number(event.target.value) : null)}
              >
                <option value="">不关联</option>
                {habits.map((habit) => (
                  <option key={habit.id} value={habit.id}>
                    {habit.icon} {habit.name}
                  </option>
                ))}
              </select>
            </label>
          </>
        )}

        {saveError && (
          <p className="error-text">
            上次保存失败：{saveError}
            <br />
            这条记录已暂存在本机，可以直接重试，不会丢轨迹。
          </p>
        )}

        <div className="sheet-actions">
          <button
            className="btn btn-ghost btn-block"
            onClick={() => {
              setSheetOpen(false);
              tracker.reset();
              navigate('/run');
            }}
          >
            放弃本次
          </button>
          <button className="btn btn-primary btn-block" onClick={() => void save()} disabled={saving || !result}>
            {saving ? '保存中…' : saveError ? '重试保存' : '保存记录'}
          </button>
        </div>
      </BottomSheet>
    </div>
  );
}

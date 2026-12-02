import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Check, ChevronLeft, Pause, Play, Square } from 'lucide-react';
import BottomSheet from '../components/BottomSheet';
import ConfirmDialog from '../components/ConfirmDialog';
import InlineBanner from '../components/InlineBanner';
import PermissionNotice from '../components/PermissionNotice';
import RouteMap from '../components/RouteMap';
import SplitList from '../components/SplitList';
import { api } from '../api';
import { useHabits } from '../hooks/useHabits';
import { useRunTracker } from '../hooks/useRunTracker';
import { useSubmit } from '../hooks/useSubmit';
import { useToast } from '../hooks/useToast';
import { formatClock, formatKm, formatPace, formatRunDuration } from '../lib/geo';
import { INTENSITY_LABEL } from '../lib/runPlans';
import { localDateString } from '../lib/date';
import { initialPermissionKind } from '../lib/permission';
import { registerBackHandler } from '../lib/backButton';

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
  /** 上次没保存成功的记录（断网 / 服务不可达）会留在本机等待重试 */
  const [draft, setDraft] = useState<RunDraft | null>(() => readRunDraft());
  const [saveError, setSaveError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  /** 本机暂存失败（隐私模式/配额满）必须告知，不能假装暂存成功 */
  const [draftStoreFailed, setDraftStoreFailed] = useState(false);
  /** 正在提交的请求体：useSubmit 的 request 从 ref 读，避免每次 render 重建 */
  const payloadRef = useRef<RunDraftPayload | null>(null);

  /* 硬时限 60 秒：轨迹最多 4000 点，弱网要给上传留更长窗口，
     但到点必须离开「保存中」，绝不允许无限转圈（方案 §4.3.4 / §5.1） */
  const save = useSubmit<{ run: { id: number } }>(
    (signal) =>
      api.post<{ run: { id: number } }>('/runs', payloadRef.current, {
        timeoutMs: 60_000,
        signal,
      }),
    { deadlineMs: 60_000 }
  );
  const saving = save.isPending;

  const running = tracker.status === 'running';
  const paused = tracker.status === 'paused';
  const started = running || paused || tracker.status === 'finished';
  const result = tracker.finished;
  const nextStage = tracker.plan.stages[tracker.stageIndex + 1] ?? null;
  /* 还没开始就能判定的两类原因：非 HTTPS / 设备不支持定位 */
  const startPermissionKind = initialPermissionKind(
    typeof navigator !== 'undefined' && 'geolocation' in navigator
  );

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

  /* 返回键 / 顶部返回：跑步中先确认结束，上传中直接拦住，别把整段记录带走 */
  useEffect(() => {
    if (!started) return;
    return registerBackHandler(() => {
      if (saving) return true;
      if (running || paused) {
        setConfirmOpen(true);
        return true;
      }
      if (tracker.status === 'finished' && !sheetOpen) {
        setSheetOpen(true);
        return true;
      }
      return false;
    });
  }, [started, saving, running, paused, tracker.status, sheetOpen]);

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
    payloadRef.current = payload;
    setSaveError(null);

    /* ① 先落本机：这样「保存中」永远有安全网——上传窗口里强杀进程也不丢轨迹。
       旧实现只在 catch 里写草稿，上传期间数据只在内存。 */
    try {
      setDraft(writeRunDraft(payload));
      setDraftStoreFailed(false);
    } catch {
      setDraftStoreFailed(true);
    }

    /* ② 上传：硬时限 60 秒由 useSubmit 负责，到点必然落到一个终态 */
    const outcome = await save.run();

    if (outcome.ok && outcome.data) {
      clearRunDraft();
      setDraft(null);
      if (payload.habitId) void refresh();
      showToast(payload.habitId ? '已保存，并完成打卡' : '已保存本次跑步', {
        variant: 'success',
      });
      navigate(`/run/${outcome.data.run.id}`, { replace: true });
      return;
    }
    if (outcome.state === 'canceled') return;

    const message =
      outcome.state === 'timeout'
        ? `保存超时：服务器没在 ${save.deadlineSeconds} 秒内确认。轨迹已暂存在本机，不会丢。`
        : outcome.state === 'offline'
          ? '没有网络：数据已暂存在本机，联网后一键重试，不会丢。'
          : outcome.state === 'invalid'
            ? `保存被拒绝：${outcome.message ?? '请检查填写内容'}`
            : '服务器内部错误，请稍后重试。轨迹已暂存在本机，不会丢。';
    setSaveError(message);
    showToast(message, {
      variant: 'danger',
      action: { label: '重试保存', onClick: () => void submit(payload) },
    });
  }

  async function saveCurrent() {
    if (!result) return;
    await submit(buildPayload(result));
  }

  /* 结束必须二次确认：原来一按就停表，误触无法挽回（测试方案 TC-USA-011） */
  function requestFinish() {
    if (running) tracker.pause();
    setConfirmOpen(true);
  }

  function confirmFinish() {
    tracker.stop();
    setConfirmOpen(false);
    setSheetOpen(true);
  }

  function cancelFinish() {
    setConfirmOpen(false);
    if (running) tracker.resume();
  }

  if (!started) {
    return (
      /* 全屏独立布局：不依赖 TabBar 容器，也不依赖全局导航（D-14） */
      <div className="page run-start-page">
        <header className="immersive-head">
          <button
            type="button"
            className="nav-back"
            aria-label="返回跑步"
            onClick={() => navigate('/run')}
          >
            <ChevronLeft size={26} strokeWidth={2} aria-hidden="true" />
          </button>
          <span className="immersive-title">{tracker.plan.name}</span>
        </header>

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

          {startPermissionKind && (
            <PermissionNotice kind={startPermissionKind} subject="location" />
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
                aria-busy={saving}
              >
                {saving && <span className="spinner" aria-hidden="true" />}
                {saving ? '保存中…' : '重试保存'}
              </button>
              <button
                className="btn btn-ghost btn-block"
                onClick={() => {
                  clearRunDraft();
                  setDraft(null);
                  showToast('已丢弃暂存记录', { variant: 'warning' });
                }}
                disabled={saving}
              >
                丢弃这条
              </button>
              {saving && (
                <p className="submit-note" role="status">
                  已暂存在本机 · 正在上传（已等 {save.elapsedSeconds} 秒，最多等{' '}
                  {save.deadlineSeconds} 秒）
                </p>
              )}
              {draftStoreFailed && (
                <p className="field-error" role="alert">
                  ⚠ 本机暂存不可用（隐私模式或空间不足）。保存成功前请不要关闭页面。
                </p>
              )}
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
        <div className="run-metric">
          <span>距离</span>
          <strong>{formatKm(tracker.distanceMeters)}</strong>
          <small>公里</small>
        </div>
        <div className="run-metric">
          <span>时长</span>
          <strong>{formatClock(tracker.elapsedSeconds)}</strong>
          <small>时:分:秒</small>
        </div>
        <div className="run-metric">
          <span>当前配速</span>
          <strong>{formatPace(tracker.currentPace)}</strong>
          <small>每公里</small>
        </div>
        <div className="run-metric">
          <span>平均配速</span>
          <strong>{formatPace(tracker.avgPace)}</strong>
          <small>每公里</small>
        </div>
      </section>

      <section className="glass-card run-map-card">
        {/* 实时页只画单色 polyline：按配速着色要生成几百个 <line>，
            而实时页每 2 秒就会随 setPoints 重渲染一次（方案 §10-11）。
            静态详情页才做着色。 */}
        <RouteMap points={tracker.points} height={200} colorByPace={false} />
        <div className="gps-line">
          {tracker.gps.locationDisabled ? (
            /* 系统定位关着：必须引导用户去打开，否则轨迹一直是空的（真机上最常见的原因） */
            <>
              <span className="muted">系统定位未开启，轨迹无法记录</span>
              <button className="btn btn-ghost btn-small" onClick={tracker.openLocationSettings}>
                去开启
              </button>
            </>
          ) : tracker.gps.kind && tracker.gps.kind !== 'transient' ? (
            /* 三分支：各自的原因与下一步都不同（方案 §4.5） */
            <PermissionNotice
              kind={tracker.gps.kind}
              subject="location"
              onRetry={tracker.retryGps}
              onFallback={tracker.dismissGpsNotice}
            />
          ) : tracker.gps.kind === 'transient' ? (
            <span className="muted">{tracker.gps.error ?? '正在重试定位…'}</span>
          ) : !tracker.gps.ready ? (
            <span className="muted">正在搜索卫星…</span>
          ) : tracker.gps.weakSignal ? (
            /* 精度差于 25m：这个点不进轨迹，距离会偏小；如实说，别让用户以为跑够了 */
            <span className="warn-text">
              GPS 信号弱（精度约 <span className="num">{Math.round(tracker.gps.accuracy ?? 0)}</span>{' '}
              米），距离仅供参考
            </span>
          ) : (
            <span className="success-text">
              定位已就绪 · 精度约 <span className="num">{Math.round(tracker.gps.accuracy ?? 0)}</span> 米
              {(tracker.gps.droppedPoints ?? 0) > 3 ? ' · 已丢弃若干漂移点' : ''}
            </span>
          )}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>分段</h2>
          <span className="muted">
            本公里 <span className="num">{Math.round(tracker.splitProgress * 100)}</span>%
          </span>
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
            <button className="btn btn-danger btn-large" onClick={requestFinish}>
              <Square size={18} fill="currentColor" aria-hidden="true" />
              结束
            </button>
          </>
        )}
      </div>

      <BottomSheet open={sheetOpen} title="完成本次跑步" onClose={() => setSheetOpen(false)} dismissOnOverlay={!saving}>
        {result && (
          <>
            <div className="run-metrics sheet-metrics">
              <div className="run-metric">
                <span>距离</span>
                <strong>{formatKm(result.distanceMeters)}</strong>
                <small>公里</small>
              </div>
              <div className="run-metric">
                <span>时长</span>
                <strong>{formatRunDuration(result.durationSeconds)}</strong>
                <small>&nbsp;</small>
              </div>
              <div className="run-metric">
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
              <div className="run-metric">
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
                    {habit.name}
                  </option>
                ))}
              </select>
            </label>
          </>
        )}

        {saveError && (
          <InlineBanner
            variant="warn"
            title="这次没有保存成功"
            actions={
              result ? (
                <button
                  type="button"
                  className="btn btn-ghost btn-small"
                  onClick={() => void submit(buildPayload(result))}
                  disabled={saving}
                >
                  重试保存
                </button>
              ) : undefined
            }
          >
            {saveError}
          </InlineBanner>
        )}

        {saving && (
          <p className="submit-note" role="status" aria-live="polite">
            已暂存在本机 · 正在上传（已等 {save.elapsedSeconds} 秒，最多等{' '}
            {save.deadlineSeconds} 秒）
          </p>
        )}

        <div className="sheet-actions">
          {/* 保存中禁止一切离开动作，否则会在上传中留下半条数据 */}
          <button
            className="btn btn-ghost btn-block"
            disabled={saving}
            onClick={() => {
              setSheetOpen(false);
              tracker.reset();
              navigate('/run');
            }}
          >
            放弃本次
          </button>
          <button
            className="btn btn-primary btn-block"
            onClick={() => void saveCurrent()}
            disabled={saving || !result}
            aria-busy={saving}
          >
            {saving && <span className="spinner" aria-hidden="true" />}
            {saving ? '保存中…' : saveError ? '重试保存' : '保存记录'}
          </button>
        </div>
      </BottomSheet>

      <ConfirmDialog
        open={confirmOpen}
        title="结束本次跑步？"
        message={
          tracker.finished
            ? `已跑 ${formatKm(tracker.finished.distanceMeters)} 公里 · ${formatRunDuration(
                tracker.finished.durationSeconds
              )}。结束后进入保存流程。`
            : '结束后进入保存流程。'
        }
        confirmText="结束并保存"
        cancelText="继续跑"
        onConfirm={confirmFinish}
        onCancel={cancelFinish}
      />
    </div>
  );
}

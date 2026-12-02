import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ClipboardCheck, Eye } from 'lucide-react';
import BottomSheet from '../components/BottomSheet';
import ErrorState from '../components/ErrorState';
import InlineBanner from '../components/InlineBanner';
import { SkeletonPage } from '../components/Skeleton';
import { api } from '../api';
import { useHabits } from '../hooks/useHabits';
import { useExamTimer, useStoredState } from '../hooks/useExamTimer';
import { useSubmit } from '../hooks/useSubmit';
import { useToast } from '../hooks/useToast';
import { formatClock } from '../lib/geo';
import { localDateString } from '../lib/date';
import { wordCount } from '../lib/text';
import type { AttemptFull, IeltsWritingPublic } from '../types';
import IeltsTabs from '../components/IeltsTabs';

export default function IeltsWritingPage() {
  const navigate = useNavigate();
  const { habits, refresh } = useHabits();
  const { showToast } = useToast();
  const [test, setTest] = useState<IeltsWritingPublic | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [drafts, setDrafts] = useStoredState<Record<string, string>>('jiwei_ielts_writing', {});
  const [checks, setChecks] = useStoredState<Record<string, boolean>>(
    'jiwei_ielts_writing_checks',
    {}
  );
  const [sheetOpen, setSheetOpen] = useState(false);
  const [habitId, setHabitId] = useState<number | null>(null);
  const [showModel, setShowModel] = useState(false);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const totalMinutes = test ? test.tasks.reduce((sum, item) => sum + item.minutes, 0) : 60;
  const timer = useExamTimer(totalMinutes);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.get<{ test: IeltsWritingPublic }>('/ielts/writing');
      setTest(data.test);
      setFailed(false);
    } catch {
      /* 三态拆分：原来 if (!test || !task) 兼任 loading 与 error，失败会永久停在「加载中…」 */
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  /* 记录（交卷类）同样要有硬时限：60 秒到点必须落到终态，且作文草稿已在本机 */
  const recordSubmit = useSubmit<{ attempt: AttemptFull; checkin: { id: number } | null }>(
    (signal) => {
      if (!task) throw new Error('题目还没加载');
      return api.post<{ attempt: AttemptFull; checkin: { id: number } | null }>(
        '/ielts/writing/attempt',
        {
          taskId: task.id,
          part: task.part,
          text,
          durationSeconds: timer.elapsed,
          habitId,
          checkinDate: habitId ? localDateString() : undefined,
        },
        { timeoutMs: 60_000, signal }
      );
    },
    { deadlineMs: 60_000 }
  );
  const submitting = recordSubmit.isPending;

  const task = test?.tasks[activeIndex] ?? null;
  const text = task ? (drafts[task.id] ?? '') : '';
  const words = wordCount(text);

  async function submit() {
    if (!task) return;
    if (words < task.minWords) {
      showToast(`还差 ${task.minWords - words} 词才达到建议字数，也可以先提交`, {
        variant: 'warning',
      });
    }
    const outcome = await recordSubmit.run();
    if (outcome.ok && outcome.data) {
      if (habitId) void refresh();
      showToast('练习已记录', { variant: 'success' });
      navigate(`/english/ielts/attempt/${outcome.data.attempt.id}`, { replace: true });
      return;
    }
    if (outcome.state === 'canceled') return;
    const message =
      outcome.state === 'timeout'
        ? `记录超时：服务器没在 ${recordSubmit.deadlineSeconds} 秒内确认，请重试。`
        : outcome.state === 'offline'
          ? '记录失败：没有网络。作文内容还在本机，联网后重试即可。'
          : '记录失败：服务器内部错误，请稍后重试。';
    showToast(message, { variant: 'danger' });
  }

  if (loading && !test) return <SkeletonPage cards={1} />;

  if (!test || failed) {
    const offline = typeof navigator !== 'undefined' && !navigator.onLine;
    return (
      <ErrorState
        kind={offline ? 'offline' : 'server'}
        title="写作题库没能加载"
        message={offline ? '当前没有网络，读不到写作题库。' : '读取写作题库时出错，可以重试。'}
        onRetry={() => void load()}
        secondary={{ label: '返回雅思', onClick: () => navigate('/english/ielts') }}
      />
    );
  }

  if (!task) {
    return (
      <ErrorState
        kind="server"
        title="这套写作题没有内容"
        message="题库里这套题是空的，可以返回雅思换一套。"
        secondary={{ label: '返回雅思', onClick: () => navigate('/english/ielts') }}
      />
    );
  }

  return (
    <div className="page has-dock">
      <IeltsTabs current="writing" />
      <section className="exam-bar glass-card">
        <div className="exam-bar-info">
          <strong>{test.title}</strong>
          <span className="muted">
            建议总时长 {totalMinutes} 分钟 · 已用 {formatClock(timer.elapsed)}
          </span>
        </div>
      </section>

      <div className="segmented">
        {test.tasks.map((item, index) => (
          <button
            key={item.id}
            className={index === activeIndex ? 'active' : ''}
            onClick={() => {
              setActiveIndex(index);
              setShowModel(false);
            }}
          >
            Task {item.part}
          </button>
        ))}
      </div>

      <section className="glass-card essay-card">
        <p className="essay-label">
          Task {task.part} · 建议 {task.minutes} 分钟 · 不少于 {task.minWords} 词
        </p>
        <p className="essay-prompt">{task.prompt}</p>

        {task.dataTable && (
          <div className="table-wrap">
            <p className="essay-label">{task.dataTable.caption}</p>
            <table className="data-table">
              <thead>
                <tr>
                  {task.dataTable.headers.map((header) => (
                    <th key={header}>{header}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {task.dataTable.rows.map((row) => (
                  <tr key={row.join('-')}>
                    {row.map((cell, index) => (
                      <td key={`${row[0]}-${index}`}>{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <textarea
          className="input essay-input"
          placeholder="在这里写作文，草稿会自动保存…"
          value={text}
          onChange={(event) => setDrafts((prev) => ({ ...prev, [task.id]: event.target.value }))}
        />
        <p className={words >= task.minWords ? 'success-text' : 'muted'}>
          {words} 词{words >= task.minWords ? '（已达建议字数）' : `（建议 ≥ ${task.minWords} 词）`}
        </p>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>自查清单</h2>
          <span className="muted">
            {task.checklist.filter((item) => checks[`${task.id}-${item}`]).length}/
            {task.checklist.length}
          </span>
        </div>
        <div className="glass-card checklist">
          {task.checklist.map((item) => {
            const key = `${task.id}-${item}`;
            return (
              <label className="checklist-row" key={key}>
                <input
                  type="checkbox"
                  checked={Boolean(checks[key])}
                  onChange={(event) =>
                    setChecks((prev) => ({ ...prev, [key]: event.target.checked }))
                  }
                />
                <span>{item}</span>
              </label>
            );
          })}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>参考范文</h2>
          <button className="section-link" onClick={() => setShowModel((value) => !value)}>
            <Eye size={14} />
            {showModel ? '收起' : '对照查看'}
          </button>
        </div>
        {showModel && (
          <div className="glass-card essay-card">
            <p className="essay-body reference">{task.model}</p>
            <p className="muted">{wordCount(task.model)} 词</p>
          </div>
        )}
      </section>

      <div className="exam-actions">
        <button className="btn btn-primary btn-block btn-large" onClick={() => setSheetOpen(true)}>
          <ClipboardCheck size={18} />
          记录本次练习
        </button>
      </div>

      <BottomSheet open={sheetOpen} title="记录写作练习" onClose={() => setSheetOpen(false)} dismissOnOverlay={!submitting}>
        <div className="exam-summary">
          <div>
            <span>字数</span>
            <strong>{words}</strong>
          </div>
          <div>
            <span>用时</span>
            <strong>{formatClock(timer.elapsed)}</strong>
          </div>
          <div>
            <span>自查</span>
            <strong>
              {task.checklist.filter((item) => checks[`${task.id}-${item}`]).length}/
              {task.checklist.length}
            </strong>
          </div>
        </div>
        <label className="field">
          <span>关联习惯（记录后自动打卡，可不选）</span>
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
        {recordSubmit.error && !submitting && (
          <InlineBanner variant="warn" title="这次没有记录成功">
            {recordSubmit.error} 作文内容还在本机，可以直接重试。
          </InlineBanner>
        )}
        <div className="sheet-actions">
          <button
            className="btn btn-ghost btn-block"
            onClick={() => setSheetOpen(false)}
            disabled={submitting}
          >
            继续写
          </button>
          <button
            className="btn btn-primary btn-block"
            onClick={() => void submit()}
            disabled={submitting}
            aria-busy={submitting}
          >
            {submitting && <span className="spinner" aria-hidden="true" />}
            {submitting ? '记录中…' : recordSubmit.error ? '重试记录' : '确认记录'}
          </button>
        </div>
      </BottomSheet>
    </div>
  );
}

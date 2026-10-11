import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ClipboardCheck, Eye } from 'lucide-react';
import BottomSheet from '../components/BottomSheet';
import { api } from '../api';
import { useHabits } from '../hooks/useHabits';
import { useExamTimer, useStoredState } from '../hooks/useExamTimer';
import { useToast } from '../hooks/useToast';
import { formatClock } from '../lib/geo';
import { localDateString } from '../lib/date';
import { wordCount } from '../lib/text';
import type { AttemptFull, IeltsWritingPublic } from '../types';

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
  const [submitting, setSubmitting] = useState(false);
  const [showModel, setShowModel] = useState(false);

  const totalMinutes = test ? test.tasks.reduce((sum, item) => sum + item.minutes, 0) : 60;
  const timer = useExamTimer(totalMinutes);

  useEffect(() => {
    let alive = true;
    void api
      .get<{ test: IeltsWritingPublic }>('/ielts/writing')
      .then((data) => {
        if (alive) setTest(data.test);
      })
      .catch(() => {
        if (alive) showToast('写作题库加载失败');
      });
    return () => {
      alive = false;
    };
  }, [showToast]);

  const task = test?.tasks[activeIndex] ?? null;
  const text = task ? (drafts[task.id] ?? '') : '';
  const words = wordCount(text);

  async function submit() {
    if (!task) return;
    if (words < task.minWords) {
      showToast(`还差 ${task.minWords - words} 词才达到建议字数，也可以先提交`);
    }
    setSubmitting(true);
    try {
      const data = await api.post<{ attempt: AttemptFull; checkin: { id: number } | null }>(
        '/ielts/writing/attempt',
        {
          taskId: task.id,
          part: task.part,
          text,
          durationSeconds: timer.elapsed,
          habitId,
          checkinDate: habitId ? localDateString() : undefined,
        }
      );
      if (habitId) void refresh();
      showToast('练习已记录');
      navigate(`/english/ielts/attempt/${data.attempt.id}`, { replace: true });
    } catch {
      showToast('记录失败，请稍后再试');
      setSubmitting(false);
    }
  }

  if (!test || !task) return <p className="muted">加载中…</p>;

  return (
    <div className="page">
      <section className="exam-bar glass-card">
        <Link to="/english/ielts" className="run-back">
          <ArrowLeft size={16} />
          雅思
        </Link>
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

      <BottomSheet open={sheetOpen} title="记录写作练习" onClose={() => setSheetOpen(false)}>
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
                {habit.icon} {habit.name}
              </option>
            ))}
          </select>
        </label>
        <div className="sheet-actions">
          <button className="btn btn-ghost btn-block" onClick={() => setSheetOpen(false)}>
            继续写
          </button>
          <button className="btn btn-primary btn-block" onClick={() => void submit()} disabled={submitting}>
            {submitting ? '记录中…' : '确认记录'}
          </button>
        </div>
      </BottomSheet>
    </div>
  );
}

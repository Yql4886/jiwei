import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ClipboardCheck, Download, Mic, Square } from 'lucide-react';
import BottomSheet from '../components/BottomSheet';
import { api } from '../api';
import { useHabits } from '../hooks/useHabits';
import { useCountdown } from '../hooks/useExamTimer';
import { useToast } from '../hooks/useToast';
import { formatClock } from '../lib/geo';
import { localDateString } from '../lib/date';
import type { AttemptFull, IeltsSpeakingPublic } from '../types';

type PartKey = 'part1' | 'part2' | 'part3';

export default function IeltsSpeakingPage() {
  const navigate = useNavigate();
  const { habits, refresh } = useHabits();
  const { showToast } = useToast();
  const [test, setTest] = useState<IeltsSpeakingPublic | null>(null);
  const [part, setPart] = useState<PartKey>('part1');
  const [cardIndex, setCardIndex] = useState(0);
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  const [sheetOpen, setSheetOpen] = useState(false);
  const [habitId, setHabitId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const prepare = useCountdown(60);
  const talk = useCountdown((test?.part2[cardIndex]?.minutes ?? 2) * 60);

  useEffect(() => {
    let alive = true;
    void api
      .get<{ test: IeltsSpeakingPublic }>('/ielts/speaking')
      .then((data) => {
        if (alive) setTest(data.test);
      })
      .catch(() => {
        if (alive) showToast('口语题库加载失败');
      });
    return () => {
      alive = false;
    };
  }, [showToast]);

  useEffect(() => {
    if (!recording) return;
    const id = window.setInterval(() => setRecordSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(id);
  }, [recording]);

  useEffect(
    () => () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    },
    [audioUrl]
  );

  async function startRecording() {
    if (typeof MediaRecorder === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      showToast('当前浏览器不支持录音');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        setAudioUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return URL.createObjectURL(blob);
        });
        stream.getTracks().forEach((track) => track.stop());
      };
      recorder.start();
      recorderRef.current = recorder;
      setRecordSeconds(0);
      setRecording(true);
    } catch {
      showToast('无法录音：请检查麦克风权限（需要 https 或 localhost）');
    }
  }

  function stopRecording() {
    recorderRef.current?.stop();
    recorderRef.current = null;
    setRecording(false);
  }

  async function submit() {
    if (!test) return;
    setSubmitting(true);
    try {
      const data = await api.post<{ attempt: AttemptFull; checkin: { id: number } | null }>(
        '/ielts/speaking/attempt',
        {
          cueCardId: test.part2[cardIndex]?.id ?? '',
          durationSeconds: recordSeconds,
          habitId,
          checkinDate: habitId ? localDateString() : undefined,
        }
      );
      if (habitId) void refresh();
      showToast('口语练习已记录');
      navigate(`/english/ielts/attempt/${data.attempt.id}`, { replace: true });
    } catch {
      showToast('记录失败，请稍后再试');
      setSubmitting(false);
    }
  }

  if (!test) return <p className="muted">加载中…</p>;

  const card = test.part2[cardIndex];

  return (
    <div className="page">
      <section className="exam-bar glass-card">
        <Link to="/english/ielts" className="run-back">
          <ArrowLeft size={16} />
          雅思
        </Link>
        <div className="exam-bar-info">
          <strong>{test.title}</strong>
          <span className="muted">录音只存在浏览器里，不会上传</span>
        </div>
      </section>

      <div className="segmented">
        <button className={part === 'part1' ? 'active' : ''} onClick={() => setPart('part1')}>
          Part 1
        </button>
        <button className={part === 'part2' ? 'active' : ''} onClick={() => setPart('part2')}>
          Part 2
        </button>
        <button className={part === 'part3' ? 'active' : ''} onClick={() => setPart('part3')}>
          Part 3
        </button>
      </div>

      {part === 'part1' && (
        <section className="section">
          <div className="section-head">
            <h2>日常问答（每题 20-30 秒）</h2>
          </div>
          {test.part1.map((topic) => (
            <div className="glass-card speaking-card" key={topic.id}>
              <strong>{topic.topic}</strong>
              <ul className="question-list">
                {topic.questions.map((question) => (
                  <li key={question}>{question}</li>
                ))}
              </ul>
            </div>
          ))}
          <p className="muted">建议直接对着下面的录音按钮说，说完回放听自己的流利度。</p>
        </section>
      )}

      {part === 'part2' && card && (
        <section className="section">
          <div className="section-head">
            <h2>个人陈述</h2>
            <span className="muted">
              {cardIndex + 1}/{test.part2.length}
            </span>
          </div>
          <div className="glass-card speaking-card">
            <p className="essay-label">Cue card</p>
            <p className="essay-prompt">{card.cueCard}</p>
            <ul className="question-list">
              {card.bullets.map((bullet) => (
                <li key={bullet}>{bullet}</li>
              ))}
            </ul>
            <div className="speaking-timers">
              <button className="btn btn-ghost btn-small" onClick={prepare.start}>
                1 分钟准备（{formatClock(prepare.remaining)}）
              </button>
              <button className="btn btn-ghost btn-small" onClick={talk.start}>
                陈述 {card.minutes} 分钟（{formatClock(talk.remaining)}）
              </button>
            </div>
            <div className="segmented">
              {test.part2.map((item, index) => (
                <button
                  key={item.id}
                  className={index === cardIndex ? 'active' : ''}
                  onClick={() => {
                    setCardIndex(index);
                    prepare.reset();
                    talk.reset();
                  }}
                >
                  第 {index + 1} 张
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {part === 'part3' && (
        <section className="section">
          <div className="section-head">
            <h2>深入讨论</h2>
          </div>
          {test.part3.map((topic) => (
            <div className="glass-card speaking-card" key={topic.id}>
              <strong>{topic.topic}</strong>
              <ul className="question-list">
                {topic.questions.map((question) => (
                  <li key={question}>{question}</li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      )}

      <section className="section">
        <div className="section-head">
          <h2>录音回放</h2>
          <span className="muted">{recording ? `录音中 ${formatClock(recordSeconds)}` : ''}</span>
        </div>
        <div className="glass-card speaking-recorder">
          {recording ? (
            <button className="btn btn-danger btn-block" onClick={stopRecording}>
              <Square size={18} fill="currentColor" />
              停止录音
            </button>
          ) : (
            <button className="btn btn-primary btn-block" onClick={() => void startRecording()}>
              <Mic size={18} />
              开始录音
            </button>
          )}
          {audioUrl && (
            <div className="speaking-playback">
              <audio controls src={audioUrl} />
              <a className="btn btn-ghost btn-small" href={audioUrl} download="ielts-speaking.webm">
                <Download size={15} />
                下载
              </a>
            </div>
          )}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>自评清单</h2>
          <span className="muted">
            {Object.values(checks).filter(Boolean).length}/{test.checklist.length}
          </span>
        </div>
        <div className="glass-card checklist">
          {test.checklist.map((item) => (
            <label className="checklist-row" key={item}>
              <input
                type="checkbox"
                checked={Boolean(checks[item])}
                onChange={(event) => setChecks((prev) => ({ ...prev, [item]: event.target.checked }))}
              />
              <span>{item}</span>
            </label>
          ))}
        </div>
      </section>

      <div className="exam-actions">
        <button className="btn btn-primary btn-block btn-large" onClick={() => setSheetOpen(true)}>
          <ClipboardCheck size={18} />
          记录本次练习
        </button>
      </div>

      <BottomSheet open={sheetOpen} title="记录口语练习" onClose={() => setSheetOpen(false)}>
        <div className="exam-summary">
          <div>
            <span>录音时长</span>
            <strong>{formatClock(recordSeconds)}</strong>
          </div>
          <div>
            <span>自评</span>
            <strong>
              {Object.values(checks).filter(Boolean).length}/{test.checklist.length}
            </strong>
          </div>
          <div>
            <span>题卡</span>
            <strong>{cardIndex + 1}</strong>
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
            继续练习
          </button>
          <button className="btn btn-primary btn-block" onClick={() => void submit()} disabled={submitting}>
            {submitting ? '记录中…' : '确认记录'}
          </button>
        </div>
      </BottomSheet>
    </div>
  );
}

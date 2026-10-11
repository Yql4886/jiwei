import { useEffect, useState } from 'react';
import IeltsObjectiveRunner from '../components/IeltsObjectiveRunner';
import { api } from '../api';
import { useToast } from '../hooks/useToast';
import type { IeltsListeningPublic } from '../types';

export default function IeltsListeningPage() {
  const { showToast } = useToast();
  const [test, setTest] = useState<IeltsListeningPublic | null>(null);

  useEffect(() => {
    let alive = true;
    void api
      .get<{ test: IeltsListeningPublic }>('/ielts/listening')
      .then((data) => {
        if (alive) setTest(data.test);
      })
      .catch(() => {
        if (alive) showToast('听力题库加载失败');
      });
    return () => {
      alive = false;
    };
  }, [showToast]);

  if (!test) return <p className="muted">加载中…</p>;

  return (
    <IeltsObjectiveRunner
      storageKey="jiwei_ielts_listening"
      durationMinutes={test.durationMinutes}
      title={test.title}
      note={test.note}
      backTo="/english/ielts"
      submitPath="/ielts/listening/submit"
      sections={test.sections.map((section) => ({
        id: section.id,
        title: section.title,
        transcript: section.transcript,
        questions: section.questions,
      }))}
    />
  );
}

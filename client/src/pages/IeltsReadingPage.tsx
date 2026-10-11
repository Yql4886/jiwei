import { useEffect, useState } from 'react';
import IeltsObjectiveRunner from '../components/IeltsObjectiveRunner';
import { api } from '../api';
import { useToast } from '../hooks/useToast';
import type { IeltsReadingPublic } from '../types';

export default function IeltsReadingPage() {
  const { showToast } = useToast();
  const [test, setTest] = useState<IeltsReadingPublic | null>(null);

  useEffect(() => {
    let alive = true;
    void api
      .get<{ test: IeltsReadingPublic }>('/ielts/reading')
      .then((data) => {
        if (alive) setTest(data.test);
      })
      .catch(() => {
        if (alive) showToast('阅读题库加载失败');
      });
    return () => {
      alive = false;
    };
  }, [showToast]);

  if (!test) return <p className="muted">加载中…</p>;

  return (
    <IeltsObjectiveRunner
      storageKey="jiwei_ielts_reading"
      durationMinutes={test.durationMinutes}
      title={test.title}
      note={test.note}
      backTo="/english/ielts"
      submitPath="/ielts/reading/submit"
      sections={test.passages.map((passage) => ({
        id: passage.id,
        title: passage.title,
        text: passage.text,
        questions: passage.questions,
      }))}
    />
  );
}

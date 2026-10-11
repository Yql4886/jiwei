import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import IeltsObjectiveRunner from '../components/IeltsObjectiveRunner';
import ErrorState from '../components/ErrorState';
import { SkeletonPage } from '../components/Skeleton';
import { api } from '../api';
import type { IeltsReadingPublic } from '../types';
import IeltsTabs from '../components/IeltsTabs';

export default function IeltsReadingPage() {
  const navigate = useNavigate();
  const [test, setTest] = useState<IeltsReadingPublic | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.get<{ test: IeltsReadingPublic }>('/ielts/reading');
      setTest(data.test);
      setFailed(false);
    } catch {
      /* 原来这里用一个 if (!test) 同时兼任 loading 与 error：
         加载失败时页面会永久停在「加载中…」，用户永远等不到结果（方案 §5.1 硬规则 4） */
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading && !test) return <SkeletonPage cards={1} />;

  if (!test || failed) {
    const offline = typeof navigator !== 'undefined' && !navigator.onLine;
    return (
      <ErrorState
        kind={offline ? 'offline' : 'server'}
        title="阅读题库没能加载"
        message={offline ? '当前没有网络，读不到阅读题库。' : '读取阅读题库时出错，可以重试。'}
        onRetry={() => void load()}
        secondary={{ label: '返回雅思', onClick: () => navigate('/english/ielts') }}
      />
    );
  }

  return (
    <div className="page">
      <IeltsTabs current="reading" />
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
    </div>
  );
}

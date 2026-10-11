import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import IeltsObjectiveRunner from '../components/IeltsObjectiveRunner';
import ErrorState from '../components/ErrorState';
import { SkeletonPage } from '../components/Skeleton';
import { api } from '../api';
import type { IeltsListeningPublic } from '../types';
import IeltsTabs from '../components/IeltsTabs';

export default function IeltsListeningPage() {
  const navigate = useNavigate();
  const [test, setTest] = useState<IeltsListeningPublic | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.get<{ test: IeltsListeningPublic }>('/ielts/listening');
      setTest(data.test);
      setFailed(false);
    } catch {
      /* 三态拆分：loading / error / ok。
         原来 if (!test) 兼任 loading 与 error，失败会永久停在「加载中…」 */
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
        title="听力题库没能加载"
        message={offline ? '当前没有网络，读不到听力题库。' : '读取听力题库时出错，可以重试。'}
        hint="听力目前是文稿版（暂无音频）。"
        onRetry={() => void load()}
        secondary={{ label: '返回雅思', onClick: () => navigate('/english/ielts') }}
      />
    );
  }

  return (
    <div className="page">
      <IeltsTabs current="listening" />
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
    </div>
  );
}

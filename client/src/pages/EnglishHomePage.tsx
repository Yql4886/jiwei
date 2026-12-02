import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap, Library, PenLine, Sparkles, ChevronRight } from 'lucide-react';
import { api } from '../api';
import type { DictStats, IeltsOverview } from '../types';
import { SkeletonRows } from '../components/Skeleton';

export default function EnglishHomePage() {
  const [stats, setStats] = useState<DictStats | null>(null);
  const [ielts, setIelts] = useState<IeltsOverview | null>(null);

  useEffect(() => {
    let alive = true;
    void Promise.all([api.get<DictStats>('/dict/stats'), api.get<IeltsOverview>('/ielts')])
      .then(([nextStats, nextIelts]) => {
        if (!alive) return;
        setStats(nextStats);
        setIelts(nextIelts);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div className="page page-english">
      <section className="english-hero glass-card">
        <h2>学习概览</h2>
        <div className="english-stats">
          <div>
            <strong>{stats?.wordCount ?? '—'}</strong>
            <span>自建词条</span>
          </div>
          <div>
            <strong>{stats?.bookCount ?? 0}</strong>
            <span>生词本</span>
          </div>
          <div>
            <strong>{stats?.lookupCount ?? 0}</strong>
            <span>查询次数</span>
          </div>
        </div>
        <p className="muted">
          在线兜底：{stats ? (stats.onlineEnabled ? '已开启' : '已关闭') : '—'}
          （本地词库查不到时才联网查英文释义）
        </p>
      </section>

      <section className="section">
        <div className="entry-group">
          <Link to="/english/dict" className="entry-row">
            <span className="entry-icon" aria-hidden="true">
              <Library size={18} />
            </span>
            <span className="entry-main">
              <strong>查词词典</strong>
              <span>本地词库优先，含音标、释义、例句与生词本</span>
            </span>
            <ChevronRight size={18} className="entry-chevron" aria-hidden="true" />
          </Link>
          <Link to="/english/exam" className="entry-row">
            <span className="entry-icon" aria-hidden="true">
              <GraduationCap size={18} />
            </span>
            <span className="entry-main">
              <strong>英语模考</strong>
              <span>四级 / 六级 / 考研 / 高考，客观题自动判分</span>
            </span>
            <ChevronRight size={18} className="entry-chevron" aria-hidden="true" />
          </Link>
          <Link to="/english/ielts" className="entry-row">
            <span className="entry-icon" aria-hidden="true">
              <Sparkles size={18} />
            </span>
            <span className="entry-main">
              <strong>雅思模考</strong>
              <span>阅读换算 band · 听力文稿版 · 写作范文 · 口语录音</span>
            </span>
            <ChevronRight size={18} className="entry-chevron" aria-hidden="true" />
          </Link>
          <Link to="/timer" className="entry-row">
            <span className="entry-icon entry-icon-warm" aria-hidden="true">
              <PenLine size={18} />
            </span>
            <span className="entry-main">
              <strong>专注计时</strong>
              <span>背单词、刷题用番茄钟，完成后可顺带打卡</span>
            </span>
            <ChevronRight size={18} className="entry-chevron" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>雅思四科</h2>
        </div>
        <div className="glass-card english-list">
          {ielts ? (
            <>
              <div className="english-row">
                <span>阅读</span>
                <em>
                  {ielts.reading.passageCount} 篇 · {ielts.reading.questionCount} 题 ·{' '}
                  {ielts.reading.durationMinutes} 分钟
                </em>
              </div>
              <div className="english-row">
                <span>听力（文稿版）</span>
                <em>
                  {ielts.listening.sectionCount} 节 · {ielts.listening.questionCount} 题 ·{' '}
                  {ielts.listening.durationMinutes} 分钟
                </em>
              </div>
              <div className="english-row">
                <span>写作</span>
                <em>Task 1 图表 + Task 2 议论文 · 计时、字数、范文与自查清单</em>
              </div>
              <div className="english-row">
                <span>口语</span>
                <em>
                  {ielts.speaking.part1Topics + ielts.speaking.part3Topics} 个话题 ·{' '}
                  {ielts.speaking.part2Cards} 张卡片 · 录音回放
                </em>
              </div>
            </>
          ) : (
            <SkeletonRows count={3} />
          )}
        </div>
      </section>
    </div>
  );
}

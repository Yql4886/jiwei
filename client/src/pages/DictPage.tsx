import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BookmarkPlus, Search, Trash2, Upload, Volume2, X } from 'lucide-react';
import { api } from '../api';
import { useToast } from '../hooks/useToast';
import type {
  DictBookItem,
  DictHistoryItem,
  DictLookupResult,
  DictStats,
  DictWord,
} from '../types';
import { describeFailure } from '../lib/errors';
import { speakText } from '../lib/speak';

const MASTERY_LABELS = ['新词', '眼熟', '会用', '掌握'];

export default function DictPage() {
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  /* 朗读：App 里走原生 TTS（WebView 不支持 speechSynthesis），Web 走浏览器语音。
     不支持时给一条明确提示，避免「点了没反应」的无反馈。 */
  const handleSpeak = useCallback(
    async (text: string) => {
      const ok = await speakText(text, 'en-US');
      if (!ok) {
        showToast('当前环境没有可用的语音引擎（App 内需要系统 TTS）', { variant: 'danger' });
      }
    },
    [showToast]
  );

  /* 三个分区做成 tab：搜索框始终在最上面，下面切换「词条 / 生词本 / 导入」，
     并支持 ?tab=book 深链（方案 §2.4 / §4.4.2） */
  type DictTab = 'result' | 'book' | 'import';
  const tabParam = searchParams.get('tab');
  const [tab, setTab] = useState<DictTab>(
    tabParam === 'book' || tabParam === 'import' ? tabParam : 'result'
  );
  const selectTab = useCallback(
    (next: DictTab) => {
      setTab(next);
      const params = new URLSearchParams(searchParams);
      if (next === 'result') params.delete('tab');
      else params.set('tab', next);
      setSearchParams(params, { replace: true });
    },
    [searchParams, setSearchParams]
  );

  const [term, setTerm] = useState('');
  const [result, setResult] = useState<DictLookupResult | null>(null);
  const [searching, setSearching] = useState(false);
  const [suggestions, setSuggestions] = useState<DictWord[]>([]);
  const [book, setBook] = useState<DictBookItem[]>([]);
  const [history, setHistory] = useState<DictHistoryItem[]>([]);
  const [stats, setStats] = useState<DictStats | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [importFormat, setImportFormat] = useState<'lines' | 'csv' | 'json'>('lines');
  const [importText, setImportText] = useState('');
  const [importing, setImporting] = useState(false);
  const [importPreview, setImportPreview] = useState<{
    total: number;
    preview: DictWord[];
    skipped: number;
    errors: string[];
  } | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const loadBook = useCallback(async () => {
    const data = await api.get<{ items: DictBookItem[] }>('/dict/book');
    setBook(data.items);
  }, []);

  const loadSide = useCallback(async () => {
    const [historyData, statsData] = await Promise.all([
      api.get<{ items: DictHistoryItem[] }>('/dict/history?limit=12'),
      api.get<DictStats>('/dict/stats'),
    ]);
    setHistory(historyData.items);
    setStats(statsData);
  }, []);

  useEffect(() => {
    void Promise.all([loadBook(), loadSide()]).catch(() => showToast('词典数据加载失败'));
  }, [loadBook, loadSide, showToast]);

  const lookup = useCallback(
    async (value: string) => {
      const query = value.trim();
      if (!query) return;
      setSearching(true);
      setSuggestions([]);
      try {
        const data = await api.post<DictLookupResult>('/dict/lookup', { term: query });
        setResult(data);
        setTerm(query);
        if (!data.entry) {
          showToast(
            data.onlineEnabled
              ? '没有查到这个词'
              : '内置离线词库里没有这个词，可在 .env 里开启联网兜底'
          );
        }
        await Promise.all([loadSide(), loadBook()]);
      } catch (error) {
        showToast(describeFailure(error, '查询'), { variant: 'danger' });
      } finally {
        setSearching(false);
      }
    },
    [loadBook, loadSide, showToast]
  );

  // 输入时给本地词库的候选
  useEffect(() => {
    const query = term.trim();
    if (query.length < 2) {
      setSuggestions([]);
      return;
    }
    const timer = window.setTimeout(() => {
      void api
        .get<{ results: DictWord[] }>(`/dict/search?q=${encodeURIComponent(query)}&limit=3`)
        .then((data) => setSuggestions(data.results.filter((item) => item.term !== query).slice(0, 3)))
        .catch(() => undefined);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [term]);

  async function addToBook(word: DictWord) {
    try {
      await api.post('/dict/book', { term: word.term });
      await Promise.all([loadBook(), loadSide()]);
      showToast(`已加入生词本：${word.term}`, { variant: 'success' });
    } catch (error) {
      showToast(describeFailure(error, '加入生词本'), { variant: 'danger' });
    }
  }

  async function setMastery(item: DictBookItem, mastery: number) {
    try {
      const data = await api.patch<{ item: DictBookItem }>(`/dict/book/${item.id}`, { mastery });
      setBook((prev) => prev.map((row) => (row.id === item.id ? data.item : row)));
      await loadSide();
    } catch (error) {
      showToast(describeFailure(error, '更新掌握度'), { variant: 'danger' });
    }
  }

  async function removeItem(item: DictBookItem) {
    try {
      await api.del(`/dict/book/${item.id}`);
      setBook((prev) => prev.filter((row) => row.id !== item.id));
      await loadSide();
    } catch (error) {
      showToast(describeFailure(error, '移除'), { variant: 'danger' });
    }
  }

  /**
   * 导入分两步（D-13）：先「解析预览」，确认无误再写库。
   * 解析失败的行逐行给出原因 —— 不再静默跳过，也不再让用户对着「跳过 3 条」猜是哪三行。
   */
  async function previewImport(): Promise<void> {
    if (!importText.trim()) {
      showToast('先粘贴内容或选择文件', { variant: 'warning' });
      return;
    }
    setImporting(true);
    try {
      const data = await api.post<{
        dryRun: true;
        total: number;
        preview: DictWord[];
        skipped: number;
        errors: string[];
      }>('/dict/import', { format: importFormat, text: importText, dryRun: true });
      setImportPreview(data);
      if (data.total === 0) {
        showToast('一条都没解析出来，看看下面的逐行原因', { variant: 'warning' });
      }
    } catch (error) {
      showToast(describeFailure(error, '解析'), { variant: 'danger' });
    } finally {
      setImporting(false);
    }
  }

  async function runImport() {
    if (!importText.trim()) {
      showToast('先粘贴内容或选择文件', { variant: 'warning' });
      return;
    }
    setImporting(true);
    try {
      const data = await api.post<{ imported: number; skipped: number; errors: string[] }>(
        '/dict/import',
        { format: importFormat, text: importText }
      );
      showToast(
        `导入完成：新增/更新 ${data.imported} 条${data.skipped ? `，跳过 ${data.skipped} 条` : ''}`,
        { variant: 'success' }
      );
      setImportText('');
      setImportPreview(null);
      await loadSide();
    } catch (error) {
      /* 校验类失败（格式/体量）走 400，网络与服务异常各有各的说法 */
      showToast(describeFailure(error, '导入'), { variant: 'danger' });
    } finally {
      setImporting(false);
    }
  }

  async function handleFile(file: File) {
    const text = await file.text();
    setImportText(text);
    setImportPreview(null);
    setImportFormat(file.name.toLowerCase().endsWith('.json') ? 'json' : 'csv');
    showToast(`已读取 ${file.name}，先点「预览解析」看能不能认出来`);
  }

  const entry = result?.entry ?? null;

  return (
    <div className="page">
      <section className="glass-card dict-search-card">
        <div className="dict-search">
          <input
            className="input"
            placeholder="输入英文或中文"
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') void lookup(term);
            }}
          />
          <button className="btn btn-primary" onClick={() => void lookup(term)} disabled={searching}>
            <Search size={18} />
            {searching ? '查询中' : '查询'}
          </button>
        </div>
        {suggestions.length > 0 && (
          <div className="dict-suggest">
            {suggestions.map((item) => (
              <button key={item.term} className="chip" onClick={() => void lookup(item.term)}>
                {item.term}
                {item.meaningCn ? ` · ${item.meaningCn.split(';')[0]}` : ''}
              </button>
            ))}
          </div>
        )}
        {stats && (
          <p className="muted dict-meta">
            内置离线词库 {stats.bundledCount ?? 0} 条 · 自建 {stats.wordCount} 条 · 生词本{' '}
            {stats.bookCount} 条 · 联网兜底 {stats.onlineEnabled ? '开' : '关'}
          </p>
        )}
      </section>

      <div className="segmented" role="tablist" aria-label="词典分区">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'result'}
          className={tab === 'result' ? 'active' : ''}
          onClick={() => selectTab('result')}
        >
          词条
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'book'}
          className={tab === 'book' ? 'active' : ''}
          onClick={() => selectTab('book')}
        >
          生词本
          {book.length > 0 && <span className="num"> {book.length}</span>}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'import'}
          className={tab === 'import' ? 'active' : ''}
          onClick={() => selectTab('import')}
        >
          导入
        </button>
      </div>

      {tab === 'result' && !result && (
        <section className="glass-card dict-entry dict-empty-result">
          <p>
            <Search size={16} aria-hidden="true" /> 输入一个英文或中文词，回车开始查询
          </p>
          <p className="muted">
            断网也能查：内置约 {stats?.bundledCount ?? 0} 条离线词库，中文查英文走本地索引。
            查过的词会留在这里，点星标可以收进生词本。
          </p>
          <div className="dict-empty-actions">
            {['apple', '跑步', 'diligent'].map((word) => (
              <button key={word} type="button" className="chip" onClick={() => void lookup(word)}>
                {word}
              </button>
            ))}
          </div>
        </section>
      )}

      {tab === 'result' && result && (
        <section className="glass-card dict-entry">
          {entry ? (
            <>
              <div className="dict-entry-head">
                <div>
                  <h1>{entry.term}</h1>
                  {entry.phonetic && <span className="dict-phonetic">{entry.phonetic}</span>}
                  {entry.pos && <span className="dict-pos">{entry.pos}</span>}
                </div>
                <div className="dict-entry-actions">
                  <button className="icon-button" onClick={() => void handleSpeak(entry.term)} aria-label="朗读">
                    <Volume2 size={18} />
                  </button>
                  <button
                    className="icon-button"
                    onClick={() => void addToBook(entry)}
                    aria-label="加入生词本"
                  >
                    <BookmarkPlus size={18} />
                  </button>
                </div>
              </div>

              <span className={`dict-source ${result.source}`}>
                {result.source === 'local'
                  ? '本地词库'
                  : result.source === 'ecdict'
                    ? '内置离线词库（ECDICT）'
                    : result.source === 'api'
                      ? '联网查询结果'
                      : ''}
              </span>

              {entry.meaningCn && <p className="dict-meaning-cn">{entry.meaningCn}</p>}
              {entry.meaningEn && <p className="dict-meaning-en">{entry.meaningEn}</p>}
              {entry.example && (
                <div className="dict-example">
                  <p>{entry.example}</p>
                  {entry.exampleCn && <p className="muted">{entry.exampleCn}</p>}
                </div>
              )}
              {!entry.meaningCn && (
                <p className="muted">
                  这条来自在线接口，只有英文释义。查中文词（如「苹果」「跑步」）会走内置中文索引，
                  中英释义都有，断网也能用。
                </p>
              )}
              {entry.tags.length > 0 && (
                <div className="dict-tags">
                  {entry.tags.map((tag) => (
                    <span key={tag}>{tag}</span>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="dict-empty-result">
              <p className="muted">
                没查到 <strong>{term}</strong>。
                {result.onlineEnabled
                  ? '内置离线词库和联网兜底都没有这个词，试试原形或换个拼写。'
                  : '内置离线词库（约一万多条）里没有这个词；再查不到可在 .env 里设置 DICT_ONLINE=true 联网兜底。'}
              </p>
              {/* 无结果时给可执行的下一步，而不是只留一句「没查到」（D-04） */}
              <div className="dict-empty-actions">
                <button
                  type="button"
                  className="btn btn-secondary btn-small"
                  onClick={() => void lookup(term.slice(0, Math.max(1, term.length - 1)))}
                  disabled={term.trim().length < 2}
                >
                  试着少输一个字
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-small"
                  onClick={() =>
                    void addToBook({
                      term,
                      phonetic: '',
                      pos: '',
                      meaningCn: '',
                      meaningEn: '',
                      example: '',
                      exampleCn: '',
                      tags: [],
                    })
                  }
                >
                  先收进生词本
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {tab === 'result' && history.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2>最近查询</h2>
          </div>
          <div className="dict-history">
            {history.map((item) => (
              <button key={item.id} className="chip" onClick={() => void lookup(item.term)}>
                {item.term}
              </button>
            ))}
          </div>
        </section>
      )}

      {tab === 'book' && (
      <section className="section">
        <div className="section-head">
          <h2>生词本</h2>
          <span className="muted">{book.length} 条</span>
        </div>
        {book.length === 0 ? (
          <p className="muted">查词后点书签图标就能加进来，这里可以记录掌握程度。</p>
        ) : (
          <div className="dict-book">
            {book.map((item) => (
              <div className="dict-book-row glass-card" key={item.id}>
                <div className="dict-book-head">
                  <div>
                    <strong>{item.term}</strong>
                    {item.word?.phonetic && <span className="dict-phonetic">{item.word.phonetic}</span>}
                  </div>
                  <div className="dict-book-actions">
                    <button className="icon-button" onClick={() => void handleSpeak(item.term)} aria-label="朗读">
                      <Volume2 size={16} />
                    </button>
                    <button
                      className="icon-button danger"
                      onClick={() => void removeItem(item)}
                      aria-label="移除"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
                {item.word?.meaningCn && <p className="dict-book-meaning">{item.word.meaningCn}</p>}
                <div className="dict-mastery">
                  {MASTERY_LABELS.map((label, index) => (
                    <button
                      key={label}
                      className={`chip${item.mastery === index ? ' active' : ''}`}
                      onClick={() => void setMastery(item, index)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>)}

      {tab === 'import' && (
      <section className="section">
        <div className="section-head">
          <h2>导入自己的词表</h2>
          <button className="section-link" onClick={() => setImportOpen((open) => !open)}>
            {importOpen ? '收起' : '展开'}
          </button>
        </div>
        {importOpen || tab === 'import' ? (
          <div className="glass-card dict-import">
            <div className="segmented">
              <button
                className={importFormat === 'lines' ? 'active' : ''}
                onClick={() => setImportFormat('lines')}
              >
                单词 + 释义
              </button>
              <button
                className={importFormat === 'csv' ? 'active' : ''}
                onClick={() => setImportFormat('csv')}
              >
                CSV
              </button>
              <button
                className={importFormat === 'json' ? 'active' : ''}
                onClick={() => setImportFormat('json')}
              >
                JSON
              </button>
            </div>
            <p className="muted">
              {importFormat === 'lines' ? (
                <>
                  <b>一行一个</b>。逗号、制表符、冒号、竖线都是分隔符（取行内第一个）；
                  整行没有这些分隔符时才按空格切：<code>apple 苹果</code>、
                  <code>take off,起飞</code>、<code>diligent	勤奋的</code>（中间是制表符）都认；
                  行首的 <code>1.</code> <code>2、</code> 会自动去掉。
                </>
              ) : importFormat === 'csv' ? (
                <>
                  CSV 每行一条，列为
                  <code>term,phonetic,pos,meaningCn,meaningEn,example,exampleCn,tags</code>，可带表头。
                </>
              ) : (
                <>
                  JSON 支持 <code>{'[{ "word": "apple", "translation": "苹果" }]'}</code> 这类字段（
                  <code>word/term</code>、<code>translation</code>、<code>definition</code>、
                  <code>phonetic</code> 都认）。
                </>
              )}
            </p>
            <textarea
              className="input dict-import-text"
              placeholder={
                importFormat === 'lines'
                  ? '每行一个，例如：\napple 苹果\ntake off 起飞\n3. diligent,勤奋的'
                  : importFormat === 'csv'
                    ? 'term,meaningCn 每行一条（可带表头）'
                    : '把 JSON 数组粘贴到这里'
              }
              value={importText}
              onChange={(event) => {
                setImportText(event.target.value);
                setImportPreview(null);
              }}
            />

            {importPreview && (
              <div className="dict-import-preview" role="status">
                <p>
                  解析到 <strong className="num">{importPreview.total}</strong> 条
                  {importPreview.skipped > 0 && (
                    <>
                      ，另有 <strong className="num warn-text">{importPreview.skipped}</strong> 行没认出来
                    </>
                  )}
                  。
                </p>
                {importPreview.preview.length > 0 && (
                  <ul className="dict-import-list">
                    {importPreview.preview.map((word, index) => (
                      <li key={`${word.term}-${index}`}>
                        <strong>{word.term}</strong>
                        <span>{word.meaningCn}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {importPreview.errors.length > 0 && (
                  <ul className="dict-import-errors">
                    {importPreview.errors.map((message, index) => (
                      <li key={index}>{message}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            <div className="dict-import-actions">
              <input
                ref={fileRef}
                type="file"
                accept=".json,.csv,.txt"
                hidden
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void handleFile(file);
                }}
              />
              <button className="btn btn-ghost" onClick={() => fileRef.current?.click()}>
                <Upload size={16} />
                选择文件
              </button>
              <button
                className="btn btn-secondary"
                onClick={() => void previewImport()}
                disabled={importing}
              >
                预览解析
              </button>
              <button className="btn btn-primary" onClick={() => void runImport()} disabled={importing}>
                {importing ? '导入中…' : '开始导入'}
              </button>
              {importText && (
                <button
                  className="btn btn-ghost btn-icon"
                  onClick={() => {
                    setImportText('');
                    setImportPreview(null);
                  }}
                  aria-label="清空"
                >
                  <X size={18} />
                </button>
              )}
            </div>
          </div>
        ) : null}
      </section>)}
    </div>
  );
}

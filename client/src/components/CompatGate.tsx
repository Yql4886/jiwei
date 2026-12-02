import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { api } from '../api';
import { describeRuntime, readRuntime, MIN_CHROMIUM, type RuntimeInfo } from '../lib/compat';
import Sprout from './Sprout';

/**
 * 启动兼容性闸门。
 *
 * 只在原生壳（App 形态）里生效，做两件事：
 * 1. 检查系统 WebView 版本/存储能力，太旧就直接说清楚，而不是让用户面对一堆"加载失败"；
 * 2. 顺便探一次后端（App 内 PGlite）——探不通也在这里讲明白，并给出重试。
 *
 * 网页版直接放行：那里后端是 HTTP 服务，跟 WebView 版本无关。
 *
 * 2026-11-25 重做（方案 P1-16 / §5.5）：这一页原来是一个 5 行技术说明 + 两个同权按钮的
 * 调试弹窗（还带一个 ⚠️ emoji）。现在的规则是：
 *   · 一句人话 + 自动重试一次 + 两级出口「重试 / 先看看」
 *   · WebView / OPFS 这类词只出现在「技术详情」折叠区里
 */
export default function CompatGate({ children }: { children: React.ReactNode }) {
  const [runtime] = useState<RuntimeInfo>(() => readRuntime());
  const [probe, setProbe] = useState<'idle' | 'checking' | 'ok' | 'failed'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [autoRetries, setAutoRetries] = useState(0);

  const needsCheck = runtime.native;

  const check = useCallback(() => {
    setProbe('checking');
    setError(null);
    return api
      .get<{ ok?: boolean }>('/healthz')
      .then(() => setProbe('ok'))
      .catch((err: unknown) => {
        setProbe('failed');
        setError(err instanceof Error ? err.message : String(err));
      });
  }, []);

  useEffect(() => {
    if (!needsCheck) return;
    let alive = true;
    setProbe('checking');
    api
      .get<{ ok?: boolean }>('/healthz')
      .then(() => alive && setProbe('ok'))
      .catch((err: unknown) => {
        if (!alive) return;
        setProbe('failed');
        setError(err instanceof Error ? err.message : String(err));
      });
    return () => {
      alive = false;
    };
  }, [needsCheck]);

  /* 首次失败先自己重试一次（方案 §8.5「启动时自动重试 1 次」），
     用户看到错误页时通常已经是第二次失败，省掉一次手动点按。 */
  useEffect(() => {
    if (probe !== 'failed' || autoRetries >= 1) return;
    const timer = window.setTimeout(() => {
      setAutoRetries((n) => n + 1);
      void check();
    }, 900);
    return () => window.clearTimeout(timer);
  }, [probe, autoRetries, check]);

  if (!needsCheck || probe === 'ok' || dismissed) return <>{children}</>;
  if (probe === 'checking' && !runtime.advice) return <>{children}</>;

  /* 首次失败先**静默重试**：让启动页继续盖着，别让用户先看到一张"出错了"的脸。
     真机实测（PDVM00 连续 force-stop 后冷启动）：本地数据服务第一次探测经常失败、
     自动重试一次就成功 —— 如果这时先渲染错误页，用户会看到约 1 秒的告警闪烁。
     只有重试也失败（autoRetries ≥ 1）才真正进入错误页，并如实显示重试次数。 */
  if (probe === 'failed' && autoRetries === 0 && !runtime.advice) return <>{children}</>;

  const tooOld = runtime.chromium !== null && runtime.chromium < MIN_CHROMIUM;

  return (
    <div className="compat-gate">
      <div className="compat-card">
        <span className="compat-illustration" aria-hidden="true">
          <Sprout stage={0} size={120} />
        </span>

        <h1 className="compat-title">
          {tooOld ? '这台手机的网页组件太旧' : '本地记录没能打开'}
        </h1>
        <p className="compat-body">
          {tooOld
            ? '积微的数据都存在这台手机上，需要把系统的网页组件更新一下才能读取。'
            : '积微的数据都存在这台手机上，这次没能把它读出来。已经有记录不会丢。'}
        </p>

        {autoRetries > 0 && (
          <p className="compat-retry" role="status">
            已自动重试 <span className="num">{autoRetries}</span> 次，还是没成功。
          </p>
        )}

        <div className="compat-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setAutoRetries(0);
              void check();
            }}
          >
            <RefreshCw size={16} aria-hidden="true" />
            重试
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => setDismissed(true)}>
            先看看
          </button>
        </div>

        {/* 技术细节收进折叠区：需要排查时展开，不需要时别吓用户 */}
        <details className="compat-details">
          <summary>技术详情</summary>
          <div className="compat-meta">
            <span>{describeRuntime(runtime)}</span>
            {error ? <span className="compat-err">错误：{error}</span> : null}
          </div>
          <p className="compat-hint">
            {tooOld
              ? '处理方法：应用商店搜索「Android System WebView」→ 更新 → 完全退出积微再打开。'
              : '如果反复失败：完全退出积微再打开；仍然不行，把上面的技术详情提供给开发者。'}
          </p>
        </details>
      </div>
    </div>
  );
}

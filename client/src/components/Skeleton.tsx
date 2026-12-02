/**
 * 骨架屏原子。
 *
 * 规则（docs/UI-方案-iOS风格.md §5.4）：
 * - 与真实布局**同形等高**，避免加载完成时跳动
 * - 容器 aria-busy="true"，内部元素 aria-hidden="true"（读屏不必逐块念）
 * - 列表只渲染 3–5 行，不做 20 行的无意义闪烁
 * - prefers-reduced-motion 下由 CSS 变成静止灰块
 */

interface LineProps {
  /** 宽度，默认 100% */
  w?: string;
  h?: string;
}

export function SkeletonLine({ w = '100%', h = '0.875rem' }: LineProps) {
  return <span className="sk-line" style={{ width: w, height: h }} aria-hidden="true" />;
}

/** 列表行骨架：图标 + 两行文字（与 .habit-row 同高） */
export function SkeletonRows({ count = 3 }: { count?: number }) {
  return (
    <div className="sk-rows" aria-busy="true">
      {Array.from({ length: count }).map((_, index) => (
        <div className="sk-row" key={index}>
          <span className="sk-dot" aria-hidden="true" />
          <span className="sk-row-main" aria-hidden="true">
            <SkeletonLine w="62%" />
            <SkeletonLine w="34%" h="0.625rem" />
          </span>
        </div>
      ))}
      <span className="sr-only">正在加载</span>
    </div>
  );
}

export function SkeletonCard({ h = '6rem' }: { h?: string }) {
  return (
    <div className="sk-card" style={{ height: h }} aria-busy="true" aria-hidden="true" />
  );
}

/** 统计数字卡：高密度页用（2 列 / 3 列由页面决定） */
export function SkeletonStats({ count = 4 }: { count?: number }) {
  return (
    <div className="sk-stats" aria-busy="true">
      {Array.from({ length: count }).map((_, index) => (
        <div className="sk-stat" key={index}>
          <SkeletonLine w="46%" h="0.625rem" />
          <SkeletonLine w="70%" h="1.25rem" />
        </div>
      ))}
      <span className="sr-only">正在加载</span>
    </div>
  );
}

/** 今日页指标条骨架：一卡三列，与真布局同形（不是三张独立卡） */
export function SkeletonIndicator() {
  return (
    <div className="sk-indicator" aria-busy="true" aria-hidden="true">
      {Array.from({ length: 3 }).map((_, index) => (
        <span className="sk-indicator-cell" key={index}>
          <span className="sk-line" style={{ width: '52%', height: '0.625rem' }} />
          <span className="sk-line" style={{ width: '64%', height: '1.125rem' }} />
          <span className="sk-line" style={{ width: '44%', height: '0.625rem' }} />
        </span>
      ))}
      <span className="sr-only">正在加载</span>
    </div>
  );
}

export function SkeletonRing({ size = '8rem' }: { size?: string }) {
  return (
    <div
      className="sk-ring"
      style={{ width: size, height: size }}
      aria-busy="true"
      aria-hidden="true"
    />
  );
}

export function SkeletonHeatmap() {
  return (
    <div className="sk-heat" aria-busy="true">
      {Array.from({ length: 35 }).map((_, index) => (
        <span className="sk-heat-cell" key={index} aria-hidden="true" />
      ))}
      <span className="sr-only">正在加载</span>
    </div>
  );
}

/** 页面首屏通用骨架：标题 + 卡片若干 */
export function SkeletonPage({ cards = 2 }: { cards?: number }) {
  return (
    <div className="sk-page" aria-busy="true">
      <SkeletonLine w="42%" h="1.5rem" />
      <SkeletonRows count={3} />
      {Array.from({ length: cards }).map((_, index) => (
        <SkeletonCard key={index} />
      ))}
      <span className="sr-only">正在加载</span>
    </div>
  );
}

/**
 * 今日页骨架（方案 P1-17）：
 * 必须与真布局 **1:1 同形**——Hero（环 + 两行 + 主按钮）→ 指标条 → 习惯行。
 * 以前是全站一套「胶囊 + 3 行 + 2 个大块」，加载完页面整块跳一下。
 */
export function SkeletonToday() {
  return (
    <div className="sk-page" aria-busy="true">
      <div className="sk-hero" aria-hidden="true">
        <div className="sk-hero-top">
          <span className="sk-ring" style={{ width: '6rem', height: '6rem' }} />
          <span className="sk-sprout-block" />
        </div>
        <span className="sk-line" style={{ width: '68%', height: '1rem' }} />
        <span className="sk-cta" />
      </div>

      <div className="sk-indicator" aria-hidden="true">
        {Array.from({ length: 3 }).map((_, index) => (
          <span className="sk-indicator-cell" key={index} />
        ))}
      </div>

      <div className="sk-habits" aria-hidden="true">
        {Array.from({ length: 3 }).map((_, index) => (
          <div className="sk-habit-row" key={index}>
            <span className="sk-dot" />
            <span className="sk-row-main">
              <span className="sk-line" style={{ width: '52%', height: '0.875rem' }} />
              <span className="sk-line" style={{ width: '34%', height: '0.625rem' }} />
            </span>
            <span className="sk-check" />
          </div>
        ))}
      </div>

      <span className="sr-only">正在加载</span>
    </div>
  );
}

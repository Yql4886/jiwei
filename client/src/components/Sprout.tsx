interface SproutProps {
  stage: number;
  size?: number;
}

/**
 * 小苗插画（品牌图形）。
 *
 * 2026-11-25 重绘（方案 P0-05）：
 * 原图形是一根茎 + 一个圆当「花盆」，深色下只剩一根弧线加一个圆点，
 * 远看像数字「6」，生长隐喻失效。现在改成：
 *   · 土面用一段短弧（不是闭合圆，避免又被读成「6」的圈）
 *   · 两片真叶 + 一个花苞 / 花，最小可用尺寸 48px
 *   · 线条统一 2.5–4 圆头，和图标体系同一套语言
 * 尺寸 ≥72px 时形状才完整，所以 Hero 里固定 88px。
 */
export default function Sprout({ stage, size = 72 }: SproutProps) {
  const s = Math.min(4, Math.max(0, stage));
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" className="sprout" aria-hidden="true">
      {/* 土面：一段弧，代表「种下去」 */}
      <path
        d="M44,101 Q60,107 76,101"
        className="sprout-soil"
        strokeWidth={3}
        fill="none"
        strokeLinecap="round"
      />
      {/* 茎 */}
      <path
        d="M60,99 C59.4,86 59.4,66 60,52"
        className="sprout-stem"
        strokeWidth={4}
        fill="none"
        strokeLinecap="round"
      />
      {/* 左叶：刚发芽就有（stage 0 只剩一根茎会被读成画错了） */}
      <path d="M59.5,74 C47,76 37,68 33,56 C46,57 55,64 59.5,74 Z" className="sprout-leaf" />
      {/* 右叶：第 2 阶段起 */}
      {s >= 1 && (
        <path d="M60,64 C71,62 81,54 85,42 C73,46 64,53 60,64 Z" className="sprout-leaf" />
      )}
      {/* 花苞 → 开花：橙点只在这里出现，代表「奖励」 */}
      {s === 3 && <circle cx="60" cy="44" r="6" className="sprout-bud" />}
      {s >= 4 && <circle cx="60" cy="38" r="9" className="sprout-bloom" />}
    </svg>
  );
}

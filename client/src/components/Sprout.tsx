interface SproutProps {
  stage: number;
  size?: number;
}

export default function Sprout({ stage, size = 72 }: SproutProps) {
  const s = Math.min(4, Math.max(0, stage));
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" className="sprout" aria-hidden="true">
      <circle cx="60" cy="104" r="10" className="sprout-pot" />
      <path d="M50 100 Q52 78 60 72" className="sprout-stem" strokeWidth={4} fill="none" strokeLinecap="round" />
      {s >= 1 && <path d="M60 76 Q40 74 34 60 Q52 64 60 72" className="sprout-leaf" />}
      {s >= 2 && <path d="M60 68 Q80 64 88 50 Q68 54 60 64" className="sprout-leaf" />}
      {s >= 3 && <path d="M60 60 Q44 52 42 38 Q58 46 60 56" className="sprout-leaf" />}
      {s >= 4 && <circle cx="60" cy="42" r="9" className="sprout-bloom" />}
    </svg>
  );
}


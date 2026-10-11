export type StageIntensity = 'warmup' | 'steady' | 'hard' | 'rest' | 'cooldown';

export interface RunStage {
  name: string;
  seconds: number;
  intensity: StageIntensity;
}

export interface RunPlan {
  id: string;
  name: string;
  summary: string;
  stages: RunStage[];
}

export const INTENSITY_LABEL: Record<StageIntensity, string> = {
  warmup: '热身',
  steady: '匀速',
  hard: '加速',
  rest: '放松',
  cooldown: '冷身',
};

function repeatBlock(
  times: number,
  blocks: { name: string; seconds: number; intensity: StageIntensity }[]
): RunStage[] {
  const stages: RunStage[] = [];
  for (let round = 1; round <= times; round++) {
    for (const block of blocks) {
      stages.push({
        name: times > 1 ? `${block.name} ${round}/${times}` : block.name,
        seconds: block.seconds,
        intensity: block.intensity,
      });
    }
  }
  return stages;
}

export const RUN_PLANS: RunPlan[] = [
  {
    id: 'free',
    name: '自由跑',
    summary: '不设阶段，想跑多久跑多久',
    stages: [],
  },
  {
    id: 'easy30',
    name: '轻松跑 30 分',
    summary: '热身 5 分 + 匀速 20 分 + 冷身 5 分',
    stages: [
      { name: '热身', seconds: 300, intensity: 'warmup' },
      { name: '匀速跑', seconds: 1200, intensity: 'steady' },
      { name: '冷身', seconds: 300, intensity: 'cooldown' },
    ],
  },
  {
    id: 'interval',
    name: '间歇跑',
    summary: '热身 10 分 + 6 组（快跑 1 分 + 慢跑 2 分）+ 冷身 5 分',
    stages: [
      { name: '热身', seconds: 600, intensity: 'warmup' },
      ...repeatBlock(6, [
        { name: '快跑', seconds: 60, intensity: 'hard' },
        { name: '慢跑恢复', seconds: 120, intensity: 'rest' },
      ]),
      { name: '冷身', seconds: 300, intensity: 'cooldown' },
    ],
  },
  {
    id: 'walkrun',
    name: '走跑结合',
    summary: '热身 3 分 + 6 组（跑 2 分 + 走 2 分）+ 冷身 3 分',
    stages: [
      { name: '热身', seconds: 180, intensity: 'warmup' },
      ...repeatBlock(6, [
        { name: '慢跑', seconds: 120, intensity: 'steady' },
        { name: '快走', seconds: 120, intensity: 'rest' },
      ]),
      { name: '冷身', seconds: 180, intensity: 'cooldown' },
    ],
  },
  {
    id: 'long',
    name: '长距离慢跑',
    summary: '热身 5 分 + 匀速 45 分 + 冷身 5 分',
    stages: [
      { name: '热身', seconds: 300, intensity: 'warmup' },
      { name: '匀速跑', seconds: 2700, intensity: 'steady' },
      { name: '冷身', seconds: 300, intensity: 'cooldown' },
    ],
  },
];

export function findPlan(planId: string | null | undefined): RunPlan {
  return RUN_PLANS.find((plan) => plan.id === planId) ?? RUN_PLANS[0];
}

export function planTotalSeconds(plan: RunPlan): number {
  return plan.stages.reduce((sum, stage) => sum + stage.seconds, 0);
}

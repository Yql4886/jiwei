import {
  Apple,
  BookOpen,
  Brain,
  Droplets,
  Flower2,
  Footprints,
  Leaf,
  Mic,
  Moon,
  NotebookPen,
  PersonStanding,
  Smartphone,
  Sprout,
  Target,
  type LucideIcon,
} from 'lucide-react';

/**
 * 习惯图标的**唯一渲染入口**。
 *
 * 数据里习惯图标仍然是 emoji 字符串（`Habit.icon` / `Template.icon`，
 * 默认种子和习惯模板都是 emoji）—— 这里不动数据，只在渲染时把它映射成
 * 24px 线性图标（方案 P1-06 / P2-04 / 9.1：列表里不允许出现 emoji 图标）。
 *
 * 为什么保留 emoji 作为 key 而不是迁移成新字段：
 * 1) 已有用户的习惯存在数据库里，改字段要写迁移脚本；
 * 2) 服务端的习惯模板也是 emoji，改一处就得两边同时改；
 * 3) 映射表是纯函数，改错一个图标只影响一个图标，不会动数据。
 */

const ICON_MAP: Record<string, LucideIcon> = {
  '🌱': Sprout,
  '💧': Droplets,
  '📖': BookOpen,
  '🏃': Footprints,
  '🧘': PersonStanding,
  '✍️': NotebookPen,
  '✍': NotebookPen,
  '🗣️': Mic,
  '🗣': Mic,
  '🌙': Moon,
  '📵': Smartphone,
  '🎯': Target,
  '🍎': Apple,
  '🧠': Brain,
  '🌸': Flower2,
  '🌿': Leaf,
};

/** 习惯表单里的可选图标（顺序即选择器里的顺序） */
export const HABIT_ICON_CHOICES = [
  '🌱',
  '💧',
  '📖',
  '🏃',
  '🧘',
  '✍️',
  '🗣️',
  '🌙',
  '📵',
  '🎯',
  '🍎',
  '🧠',
] as const;

export function habitIconComponent(icon: string | undefined | null): LucideIcon {
  if (!icon) return Leaf;
  return ICON_MAP[icon] ?? Leaf;
}

interface HabitIconProps {
  icon: string | undefined | null;
  /** 视觉尺寸，默认 20（方案 §7.4：列表用 20，页签 / 顶部用 24） */
  size?: number;
}

/** 只画图标本身；外面的 40×40 浅青底方块由 .habit-icon 负责 */
export function HabitIcon({ icon, size = 20 }: HabitIconProps) {
  const Icon = habitIconComponent(icon);
  return <Icon size={size} strokeWidth={2} aria-hidden="true" />;
}

export default HabitIcon;

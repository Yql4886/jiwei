/**
 * 计时状态机的验证脚本（不需要浏览器，也不需要 jest/vitest）。
 *
 * 运行：
 *   node_modules/.bin/tsx scripts/verify-timer-machine.ts     （在 server/ 下装过 tsx）
 *   或 npx tsx scripts/verify-timer-machine.ts
 *
 * 覆盖《积微 App 优化方向建议》4.1 的验收点：
 * 1. 时间过了就进入完成态（与页面是否在前台无关）；
 * 2. 完成是幂等的 —— 反复对账只产生一次完成事件、一条待上报记录；
 * 3. 暂停期间不会「偷偷跑完」，恢复后按剩余时间重新排；
 * 4. 单调时钟下改系统时间不跳变；
 * 5. 长休息在第 N 轮的边界正确。
 */

import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

/* timerMachine 会读写 localStorage：Node 里没有，先补一个最小实现 */
const store = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (key: string) => (key in Object.fromEntries(store) ? store.get(key)! : null),
  setItem: (key: string, value: string) => void store.set(key, value),
  removeItem: (key: string) => void store.delete(key),
  clear: () => store.clear(),
  key: (index: number) => Array.from(store.keys())[index] ?? null,
  get length() {
    return store.size;
  },
} as Storage;

const modulePath = join(process.cwd(), 'client/src/lib/timerMachine.ts');
if (!existsSync(modulePath)) {
  console.error(`找不到 ${modulePath}，请在仓库根目录运行`);
  process.exit(2);
}

const timer = await import(pathToFileURL(modulePath).href);

let failures = 0;
let checks = 0;

function check(name: string, actual: unknown, expected: unknown) {
  checks += 1;
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) {
    failures += 1;
    console.error(`  ✗ ${name}\n      期望 ${JSON.stringify(expected)}，实际 ${JSON.stringify(actual)}`);
  } else {
    console.log(`  ✓ ${name}`);
  }
}

/** 可推进的假时钟：mono 与 wall 分开推进，用来模拟「改系统时间」 */
const clock = { mono: 1_000_000, wall: 1_700_000_000_000 };
timer.__setClockForTest(() => ({ wall: clock.wall, mono: clock.mono }));

function reset() {
  store.clear();
  clock.mono = 1_000_000;
  clock.wall = 1_700_000_000_000;
  timer.__resetTimerStateForTest();
}

function advanceReal(seconds: number) {
  clock.mono += seconds * 1000;
  clock.wall += seconds * 1000;
}

console.log('\n[1] 时间到了就完成（不依赖任何 tick 回调）');
reset();
timer.setDurations({ focus: 25 * 60 });
timer.startSession();
check('开始时剩余 1500 秒', Math.round(timer.remainingSec(timer.getTimerState().session)), 1500);
advanceReal(1500);
const first = timer.reconcile('后台闹钟');
check('对账后产生 1 个完成事件', first.completed.length, 1);
check('完成后会话清空', timer.getTimerState().session, null);
check('自动切到短休息', timer.getTimerState().idle.phase, 'shortBreak');
check('完成轮次 +1', timer.getTimerState().round, 1);
check('留下 1 条待上报记录', timer.getTimerState().pending.length, 1);

console.log('\n[2] 完成必须幂等（前台回调 + 后台闹钟 + 回前台对账同时到达）');
const second = timer.reconcile('前台回调');
const third = timer.reconcile('回到页面');
check('第二次对账没有新事件', second.completed.length, 0);
check('第三次对账没有新事件', third.completed.length, 0);
check('打卡记录仍然只有 1 条', timer.getTimerState().pending.length, 1);

console.log('\n[3] 暂停期间不会偷偷跑完');
reset();
timer.startSession();
advanceReal(600);
timer.pauseSession();
check('暂停时剩余 900 秒', Math.round(timer.remainingSec(timer.getTimerState().session)), 900);
advanceReal(10 * 3600);
const paused = timer.reconcile('很久以后');
check('暂停不会产生完成事件', paused.completed.length, 0);
check('剩余时间仍是 900 秒', Math.round(timer.remainingSec(timer.getTimerState().session)), 900);
timer.resumeSession();
check('恢复后重新按剩余时间排', Math.round(timer.remainingSec(timer.getTimerState().session)), 900);
advanceReal(900);
check('恢复后到点会完成', timer.reconcile('恢复后到点').completed.length, 1);

console.log('\n[4] 改系统时间不跳变（单调时钟优先）');
reset();
timer.startSession();
advanceReal(300);
const before = Math.round(timer.remainingSec(timer.getTimerState().session));
clock.wall += 30 * 60 * 1000; // 用户把系统时间往前调 30 分钟
const after = Math.round(timer.remainingSec(timer.getTimerState().session));
check('墙钟跳变前剩余', before, 1200);
check('墙钟跳变后剩余没有跳变', after, 1200);
check('跳变也不会误判完成', timer.reconcile('改时间后').completed.length, 0);

console.log('\n[5] 长休息边界');
reset();
timer.setRoundsBeforeLongBreak(4);
const phases: string[] = [];
for (let round = 1; round <= 5; round += 1) {
  timer.selectIdlePhase('focus');
  timer.startSession();
  advanceReal(timer.getTimerState().session.plannedSec);
  timer.reconcile(`第 ${round} 轮`);
  phases.push(timer.getTimerState().idle.phase);
}
check('第 1–3 轮之后是短休息', phases.slice(0, 3), ['shortBreak', 'shortBreak', 'shortBreak']);
check('第 4 轮之后是长休息', phases[3], 'longBreak');
check('第 5 轮之后回到短休息', phases[4], 'shortBreak');

console.log('\n[6] 休息阶段不会写专注记录');
reset();
timer.selectIdlePhase('shortBreak');
timer.startSession();
advanceReal(timer.getTimerState().session.plannedSec);
const rest = timer.reconcile('休息结束');
check('休息结束有事件（用于提示）', rest.completed.length, 1);
check('但没有待上报的专注记录', timer.getTimerState().pending.length, 0);

console.log(`\n${failures === 0 ? '全部通过' : '存在失败'}：${checks - failures}/${checks}\n`);
process.exit(failures === 0 ? 0 : 1);

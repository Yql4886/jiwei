#!/usr/bin/env node
// 一条命令同时起后端（3000）与前端（5173），Ctrl+C 一起退出
//
// 两个必须守住的点（2026-10-11 踩过、代价是弄坏了一次 server/data）：
// 1. **启动前检查端口**：PGlite 不允许两个进程同时打开同一个数据目录。
//    旧实例没停干净时再起一份，会报 `RuntimeError: Aborted()`，并且可能把数据目录写坏。
// 2. **退出时要杀整棵进程树**：`child.kill()` 在 Windows 上只杀到 cmd 壳，
//    tsx / vite 会变成孤儿继续占端口 —— 这正是上一条的成因。
import { spawn, execFile } from 'node:child_process';
import net from 'node:net';

const PORTS = [3000, 5173];

function isPortBusy(port) {
  return new Promise((resolve) => {
    const socket = net.connect({ port, host: '127.0.0.1' });
    const done = (busy) => {
      socket.destroy();
      resolve(busy);
    };
    socket.setTimeout(1000);
    socket.once('connect', () => done(true));
    socket.once('timeout', () => done(false));
    socket.once('error', () => done(false));
  });
}

/** 杀整棵进程树：Windows 用 taskkill /T，其他平台按进程组发信号 */
function killTree(pid) {
  if (!pid) return;
  if (process.platform === 'win32') {
    execFile('taskkill', ['/PID', String(pid), '/T', '/F'], () => {});
  } else {
    try {
      process.kill(-pid, 'SIGTERM');
    } catch {
      try {
        process.kill(pid, 'SIGTERM');
      } catch {
        /* 已经退出 */
      }
    }
  }
}

const targets = [
  { name: 'server', command: 'npm --prefix server run dev' },
  { name: 'client', command: 'npm --prefix client run dev' },
];

async function main() {
  const busy = [];
  for (const port of PORTS) {
    if (await isPortBusy(port)) busy.push(port);
  }
  if (busy.length > 0) {
    console.error('');
    console.error(`[dev] 端口 ${busy.join('、')} 已被占用 —— 很可能已经有一个实例在跑。`);
    console.error('[dev] 必须先停干净再启动：PGlite 不允许两个进程同时打开同一个数据目录，');
    console.error('[dev] 否则会出现 `RuntimeError: Aborted()`，甚至损坏 server/data。');
    console.error('[dev] 停止旧实例： npm run dev:stop');
    console.error('');
    process.exit(1);
  }

  const children = targets.map(({ name, command }) => {
    // shell: true 时把整条命令作为一个字符串传入，避免 Node 的 DEP0190 警告
    const child = spawn(command, {
      stdio: 'inherit',
      shell: true,
      // POSIX 下单独成组，才能按组杀干净
      detached: process.platform !== 'win32',
    });
    child.on('exit', (code, signal) => {
      if (code) console.error(`[${name}] 已退出，退出码 ${code}`);
      else if (signal && signal !== 'SIGTERM') console.error(`[${name}] 被信号 ${signal} 终止`);
    });
    return child;
  });

  let exiting = false;
  function shutdown() {
    if (exiting) return;
    exiting = true;
    for (const child of children) killTree(child.pid);
    // 给 taskkill / 信号一点时间落地，再退出
    setTimeout(() => process.exit(0), 300);
  }

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
  // 父进程被杀（例如 IDE / 任务管理器强杀）时也尽量带走子进程
  process.on('SIGHUP', shutdown);
  process.on('exit', () => {
    for (const child of children) killTree(child.pid);
  });
}

main();

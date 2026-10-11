#!/usr/bin/env node
// 一条命令同时起后端（3000）与前端（5173），Ctrl+C 一起退出
import { spawn } from 'node:child_process';

const targets = [
  { name: 'server', command: 'npm --prefix server run dev' },
  { name: 'client', command: 'npm --prefix client run dev' },
];

const children = targets.map(({ name, command }) => {
  // shell: true 时把整条命令作为一个字符串传入，避免 Node 的 DEP0190 警告
  const child = spawn(command, { stdio: 'inherit', shell: true });
  child.on('exit', (code) => {
    if (code) console.error(`[${name}] 已退出，退出码 ${code}`);
  });
  return child;
});

function shutdown() {
  for (const child of children) {
    if (!child.killed) child.kill();
  }
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

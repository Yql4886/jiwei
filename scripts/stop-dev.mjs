#!/usr/bin/env node
// 停止本项目的开发服务（整棵进程树）。
//
// 为什么需要它：DSH 任务被取消 / 终端被强杀时，scripts/dev.mjs 可能来不及收尾，
// tsx 与 vite 会变成孤儿继续占着 3000/5173。之后再 `npm run dev` 就会出现
// 「两个服务端同开一个 PGlite 目录」→ `RuntimeError: Aborted()` → 数据目录可能损坏。
//
// 用法：npm run dev:stop
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const marker = projectRoot.replace(/\\/g, '/');

function run(cmd, args) {
  try {
    return execFileSync(cmd, args, { encoding: 'utf8' });
  } catch {
    return '';
  }
}

if (process.platform === 'win32') {
  const ps = [
    "$ErrorActionPreference='SilentlyContinue';",
    `Get-CimInstance Win32_Process -Filter "Name='node.exe'" |`,
    `Where-Object { $_.CommandLine -and $_.CommandLine.Replace('\\\\','/') -like '*${marker}*' } |`,
    'ForEach-Object { Write-Output ("kill " + $_.ProcessId); Stop-Process -Id $_.ProcessId -Force }',
  ].join(' ');
  const out = run('powershell.exe', ['-NoProfile', '-Command', ps]);
  console.log(out.trim() || '（没有找到本项目的 node 进程）');
} else {
  const out = run('pkill', ['-f', marker]);
  console.log(out.trim() || '（已按命令行匹配停止本项目进程）');
}

// 复查端口
const netstat = run('netstat', process.platform === 'win32' ? ['-ano'] : ['-lntp']);
const lines = netstat
  .split(/\r?\n/)
  .filter((line) => /:3000\s|:5173\s/.test(line) && /LISTENING|LISTEN/.test(line));
if (lines.length === 0) {
  console.log('端口 3000 / 5173 已释放 ✅');
} else {
  console.log('仍有监听，请手动确认：');
  for (const line of lines) console.log('  ' + line.trim());
}

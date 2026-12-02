#!/usr/bin/env node
/**
 * 界面截图（Edge CDP，无依赖）
 *
 * 用途：改版验收时按真机尺寸抓浅色 / 深色对照图（方案 §9「验收清单」要求前后截图）。
 * 不引入 Playwright —— 与 scripts/gen-app-assets.mjs 同一套 CDP 手法，
 * 只需本机 Edge + Node 22+（全局 WebSocket）。
 *
 * 用法：
 *   node scripts/screenshot-ui.mjs                       # 默认 360x800 @2x
 *   node scripts/screenshot-ui.mjs --out docs/ui-spec/after-2026-11-25
 *   node scripts/screenshot-ui.mjs --routes /,/stats,/settings --themes light,dark
 *   node scripts/screenshot-ui.mjs --dsf 1 --w 320 --h 720
 *
 * 前置：npm run dev（后端 3000 + 前端 5173 都要在）
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const EDGE_CANDIDATES = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
];

const argv = process.argv.slice(2);
function arg(name, fallback) {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : fallback;
}

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASE = arg('base', 'http://localhost:5173');
const OUT = path.resolve(ROOT, arg('out', 'docs/ui-spec/after-2026-11-25'));
const W = Number(arg('w', 360));
const H = Number(arg('h', 800));
const DSF = Number(arg('dsf', 2));
const ROUTES = arg('routes', '/,/stats,/settings,/habits,/english,/timer,/run')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
const THEMES = arg('themes', 'light,dark').split(',').map((s) => s.trim());
const WAIT = Number(arg('wait', 2400));
/** 字体缩放：2 = 200%（验收清单要求「200% 字号不横向滚动、不裁切」）
 *  ⚠️ 必须用 CDP 的 Page.setFontSizes —— 改 documentElement.style.fontSize 只放大 rem 值，
 *  不会带动 `@media (max-width: 21rem)` 这类 rem 断点（媒体查询里的 rem 取初始字号）。
 *  见知识库《Capacitor WebView 移动端体验审计》§5。 */
const FONT_SCALE = Number(arg('font', 1));
/** 滚到底再截：检查底部内容是否被 TabBar 遮挡 */
const SCROLL_BOTTOM = argv.includes('--scroll-bottom');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function nameOf(route) {
  if (route === '/') return 'today';
  return route.replace(/^\//, '').replace(/\//g, '-');
}

const edgePath = EDGE_CANDIDATES.find((p) => existsSync(p));
if (!edgePath) throw new Error('找不到 Edge，可改 EDGE_CANDIDATES');

const port = 9800 + Math.floor(Math.random() * 150);
const profile = path.join(tmpdir(), `jiwei-shots-${port}`);
mkdirSync(OUT, { recursive: true });

const edge = spawn(
  edgePath,
  [
    '--headless=new',
    '--disable-gpu',
    '--hide-scrollbars',
    '--no-first-run',
    '--disable-extensions',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profile}`,
    'about:blank',
  ],
  { stdio: 'ignore' }
);

let targets;
for (let i = 0; i < 100; i++) {
  try {
    targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    if (targets?.length) break;
  } catch {}
  await sleep(250);
}
if (!targets?.length) {
  edge.kill();
  throw new Error('Edge CDP 没起来');
}

const page = targets.find((t) => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((res, rej) => {
  ws.onopen = res;
  ws.onerror = rej;
});

let id = 0;
const pending = new Map();
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result);
  }
};
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const mid = ++id;
    pending.set(mid, { resolve, reject });
    ws.send(JSON.stringify({ id: mid, method, params }));
  });

await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', {
  width: W,
  height: H,
  deviceScaleFactor: DSF,
  mobile: false,
});

/* 先打开一次，拿到同源上下文后写 localStorage，再按主题逐页截图 */
await send('Page.navigate', { url: `${BASE}/` });
await sleep(1200);

/* 主题由服务端 profile 决定（不是 localStorage）：每次切主题前先改 profile，
   否则 auto 模式会按当前时间把两张图都拍成同一个主题。 */
for (const theme of THEMES) {
  await send('Runtime.evaluate', {
    expression: `fetch('/api/me/theme', {method:'PUT', headers:{'Content-Type':'application/json'}, body: JSON.stringify({themeMode: ${JSON.stringify(theme)}})}).then(r=>r.json())`,
    awaitPromise: true,
    returnByValue: true,
  });
  for (const route of ROUTES) {
    await send('Page.navigate', { url: `${BASE}${route}` });
    await sleep(WAIT);
    if (FONT_SCALE !== 1) {
      await send('Page.setFontSizes', {
        fontSizes: { standard: Math.round(16 * FONT_SCALE), fixed: Math.round(13 * FONT_SCALE) },
      });
      await sleep(900);
    }
    if (SCROLL_BOTTOM) {
      await send('Runtime.evaluate', {
        expression: 'window.scrollTo(0, document.documentElement.scrollHeight); true',
      });
      await sleep(600);
    }
    const { data } = await send('Page.captureScreenshot', {
      format: 'png',
      captureBeyondViewport: false,
    });
    const suffix = `${FONT_SCALE !== 1 ? `-font${Math.round(FONT_SCALE * 100)}` : ''}${
      SCROLL_BOTTOM ? '-bottom' : ''
    }`;
    const file = path.join(OUT, `${nameOf(route)}-${W}-${theme}${suffix}.png`);
    writeFileSync(file, Buffer.from(data, 'base64'));
    console.log(`✓ ${path.relative(ROOT, file)}`);
  }
}

ws.close();
edge.kill();
await sleep(600);
try {
  rmSync(profile, { recursive: true, force: true });
} catch {}
console.log('done');
process.exit(0);

#!/usr/bin/env node
/**
 * 生成 Android 启动图标与启动页品牌图层（积微 · 扁平版）
 *
 * ⚠️ 2026-11-27 起：图标与启动页已换成 3D 资产（附录 B），由
 *    `scripts/build-3d-assets.py` 生成并直接写入 res/。
 *    本脚本仍保留，作为「回滚到扁平资产」的工具：只有当 client/assets-3d/manifest.json
 *    不存在、或显式加 --force-flat 时才会覆盖 res，避免一次误跑就把 3D 资产冲掉。
 *
 * 依赖：Windows 自带 Edge + Node 22+（全局 WebSocket），不需要 sharp / canvas。
 * 原理：CDP `Emulation.setDeviceMetricsOverride` 设置精确像素视口，
 *       打开一段内联 SVG 的 HTML，再 `Page.captureScreenshot`（透明底可用
 *       `Emulation.setDefaultBackgroundColorOverride`）。见知识库
 *       「移动端真机视口截图（Edge CDP 无依赖）」。
 *
 * 用法：
 *   node scripts/gen-app-assets.mjs --dry          # 只列产物
 *   node scripts/gen-app-assets.mjs --force-flat   # 强制回写扁平资产（回滚用）
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const RES = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  'client',
  'android',
  'app',
  'src',
  'main',
  'res'
);

/* 与 theme.css 深色 token / 启动页渐变同源 */
const INK = '#0B2426'; // 图标底：墨青黑
const MINT = '#3FD4C2'; // 荧光青：标志线稿
const BLOOM = '#FF7A3D'; // 晨光橙：花点
const HALO = 'rgba(63,212,194,0.35)';
const WORD = '#F2F6F5';

const DRY = process.argv.includes('--dry');
const FORCE_FLAT = process.argv.includes('--force-flat');

/* 3D 资产已经入库时，本脚本默认不覆盖 res —— 否则一次误跑就把 3D 图标 / 启动页冲掉。
   回滚到扁平资产：node scripts/gen-app-assets.mjs --force-flat */
const MANIFEST = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  'client',
  'assets-3d',
  'manifest.json'
);
if (existsSync(MANIFEST) && !FORCE_FLAT && !DRY) {
  console.log(
    '[assets] 检测到 client/assets-3d/manifest.json —— 3D 资产已启用，跳过扁平资产生成。\n' +
      '         要回滚到扁平资产请加 --force-flat（别忘了同时把 styles.xml 的图标改回 ic_splash_icon）。'
  );
  process.exit(0);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * 小苗图形（方案 P0-05 重绘版）：土面一段弧 + 两片真叶 + 一朵橙花。
 *
 * 原来的版本用「茎 + 圆」当花盆，深色下只剩一根弧线加一个圆，
 * 远看像数字「6」（这正是执行方案里点名的缺陷）。这里土面改成开口弧，
 * 两片叶子做成真叶形状，48px 下仍然认得出来。
 */
function sprout({ stroke = MINT, leafFill = 'rgba(63,212,194,0.20)', soil = 'rgba(63,212,194,0.45)' } = {}) {
  return `
    <path d="M44,101 Q60,107 76,101" fill="none" stroke="${soil}" stroke-width="3" stroke-linecap="round"/>
    <path d="M60,99 C59.4,86 59.4,66 60,52" fill="none" stroke="${stroke}" stroke-width="4" stroke-linecap="round"/>
    <path d="M59.5,74 C47,76 37,68 33,56 C46,57 55,64 59.5,74 Z" fill="${leafFill}" stroke="${stroke}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M60,64 C71,62 81,54 85,42 C73,46 64,53 60,64 Z" fill="${leafFill}" stroke="${stroke}" stroke-width="2.5" stroke-linejoin="round"/>
    <circle cx="60" cy="38" r="9" fill="${BLOOM}"/>`;
}

/** 把 120 视图里的图形按「高度」缩放到目标尺寸并居中 */
function markGroup(targetHeight, cx = 60, cy = 60) {
  /* bbox：x 33–85，y 29–107 */
  const bx = 33, by = 29, bw = 52, bh = 78;
  const s = targetHeight / bh;
  const tx = cx - (bx + bw / 2) * s;
  const ty = cy - (by + bh / 2) * s;
  return `<g transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${s.toFixed(4)})">${sprout()}</g>`;
}

function iconSvg(variant, size) {
  const bg =
    variant === 'round'
      ? `<circle cx="60" cy="60" r="60" fill="${INK}"/>`
      : variant === 'foreground'
        ? ''
        : `<rect width="120" height="120" rx="26" fill="${INK}"/>`;
  /* 自适应前景要塞进 108 画布的 72 安全区：70/108 → 120 坐标系里的 78
     （方案 P2-06：原来只有 60，ColorOS 的圆角遮罩再裁一次后图形偏小偏空） */
  const h = variant === 'foreground' ? 78 : 84;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 120 120">${bg}${markGroup(h)}</svg>`;
}

/**
 * 启动页品牌图层（透明底）。
 *
 * 只画「光环 + 小苗 + 字标」，背景交给 layer-list。
 * 标志组合垂直中心放在 42%（方案 §4.1）；字标放在**光环外**下方 16dp ——
 * 第一版把字标放在光环里，看起来像小苗压在「积微」两个字上。
 * 画布按屏幕比例给出，gravity=center 时按原尺寸居中、不拉伸。
 */
function splashMarkSvg(w, h, landscape) {
  const min = Math.min(w, h);
  const markH = min * 0.267;          // 360dp 宽屏上约 96dp
  const halo = markH * 1.875;         // 约 180dp
  const fontSize = min * 0.078;       // 约 28sp/600
  const gap = min * 0.045;            // 约 16dp
  const lineH = fontSize * 1.2;
  const totalH = halo + gap + lineH;
  const centerY = landscape ? h * 0.5 : h * 0.42;
  const haloCY = centerY - totalH / 2 + halo / 2;
  const wordY = haloCY + halo / 2 + gap + fontSize * 0.82;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    <circle cx="${w / 2}" cy="${haloCY.toFixed(1)}" r="${(halo / 2).toFixed(1)}" fill="none"
      stroke="${HALO}" stroke-width="${Math.max(1, min * 0.0028).toFixed(2)}"/>
    ${markGroup(markH, w / 2, haloCY)}
    <text x="${w / 2}" y="${wordY.toFixed(1)}" fill="${WORD}" text-anchor="middle"
      font-family="'PingFang SC','Microsoft YaHei','Noto Sans CJK SC',sans-serif"
      font-size="${fontSize}" font-weight="600" letter-spacing="${(fontSize * 0.08).toFixed(2)}">积微</text>
  </svg>`;
}

/** 图标尺寸表（与 res 下现有 png 一一对应） */
const ICON_SIZES = [
  ['mipmap-mdpi', 48, 108],
  ['mipmap-hdpi', 72, 162],
  ['mipmap-xhdpi', 96, 216],
  ['mipmap-xxhdpi', 144, 324],
  ['mipmap-xxxhdpi', 192, 432],
];

/**
 * 启动页品牌图层尺寸：9:20 竖屏 / 20:9 横屏，五档密度。
 * 用 density 桶而不是 nodpi：系统按桶把像素折成 dp，所以各机型上视觉尺寸一致。
 */
const SPLASH_SIZES = [
  ['drawable-port-mdpi', 360, 800],
  ['drawable-port-hdpi', 540, 1200],
  ['drawable-port-xhdpi', 720, 1600],
  ['drawable-port-xxhdpi', 1080, 2400],
  ['drawable-port-xxxhdpi', 1440, 3200],
  ['drawable-land-mdpi', 800, 360],
  ['drawable-land-hdpi', 1200, 540],
  ['drawable-land-xhdpi', 1600, 720],
  ['drawable-land-xxhdpi', 2400, 1080],
  ['drawable-land-xxxhdpi', 3200, 1440],
];

const jobs = [];
for (const [dir, size, fgSize] of ICON_SIZES) {
  jobs.push({ file: `${dir}/ic_launcher.png`, w: size, h: size, svg: iconSvg('square', size), bg: INK });
  jobs.push({ file: `${dir}/ic_launcher_round.png`, w: size, h: size, svg: iconSvg('round', size), bg: INK });
  jobs.push({
    file: `${dir}/ic_launcher_foreground.png`,
    w: fgSize,
    h: fgSize,
    svg: iconSvg('foreground', fgSize),
    transparent: true,
  });
}
for (const [dir, w, h] of SPLASH_SIZES) {
  jobs.push({
    file: `${dir}/splash_mark.png`,
    w,
    h,
    svg: splashMarkSvg(w, h, dir.includes('-land-')),
    transparent: true,
  });
}

if (DRY) {
  console.log(jobs.map((j) => `${j.file} ${j.w}x${j.h}`).join('\n'));
  process.exit(0);
}

const port = 9400 + Math.floor(Math.random() * 300);
const profile = path.join(tmpdir(), `jiwei-assets-${port}`);
const workDir = path.join(tmpdir(), `jiwei-assets-html-${port}`);
mkdirSync(workDir, { recursive: true });

const edge = spawn(
  EDGE,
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
for (let i = 0; i < 80; i++) {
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

let index = 0;
for (const job of jobs) {
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
    html,body{margin:0;padding:0;width:${job.w}px;height:${job.h}px;overflow:hidden;background:${
      job.transparent ? 'transparent' : job.bg ?? INK
    }}
    svg{display:block}
  </style></head><body>${job.svg}</body></html>`;
  const htmlPath = path.join(workDir, `a${index++}.html`);
  writeFileSync(htmlPath, html);

  await send('Emulation.setDeviceMetricsOverride', {
    width: job.w,
    height: job.h,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await send('Page.navigate', { url: pathToFileURL(htmlPath).href });
  /* 导航会重置背景覆盖，必须在 navigate 之后再设一次（透明底靠它） */
  await send('Emulation.setDefaultBackgroundColorOverride', {
    color: job.transparent ? { r: 0, g: 0, b: 0, a: 0 } : { r: 11, g: 36, b: 38, a: 1 },
  });
  await sleep(120);
  await send('Runtime.evaluate', { expression: 'document.fonts.ready', awaitPromise: true });

  const { data } = await send('Page.captureScreenshot', {
    format: 'png',
    captureBeyondViewport: false,
  });
  const out = path.join(RES, job.file);
  mkdirSync(path.dirname(out), { recursive: true });
  writeFileSync(out, Buffer.from(data, 'base64'));
  console.log(`✓ ${job.file} ${job.w}x${job.h}`);
}

ws.close();
edge.kill();
/* Edge 释放 user-data-dir 有一点延迟，删不掉就留着，不要因为清理失败让脚本报错 */
await sleep(800);
for (const dir of [workDir, profile]) {
  try {
    rmSync(dir, { recursive: true, force: true });
  } catch {}
}
console.log('done');
process.exit(0);

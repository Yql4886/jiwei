#!/usr/bin/env node
/**
 * 真机 WebView CDP 客户端（积微 Android）
 *
 * 为什么需要：真机上验证「有没有真的改对」，靠 uiautomator + 目测坐标不可靠；
 * 直连 WebView 的 CDP 能读真实 DOM 几何、算横向溢出、按视口截图。
 * 见知识库《Capacitor WebView 真机测试（CDP 直连）》。
 *
 * 前置（每次 App 重启后 pid 会变，forward 必须重做）：
 *   $adb shell cat /proc/net/unix | findstr devtools        # 拿到 pid
 *   $adb forward --remove tcp:9222
 *   $adb forward tcp:9222 localabstract:webview_devtools_remote_<pid>
 *
 * 用法：
 *   node scripts/device-cdp.mjs info                # 页面标题 / 尺寸 / 滚动宽度 / 可见文本
 *   node scripts/device-cdp.mjs eval "<js>"         # 执行 JS（表达式结果会 JSON 打印）
 *   node scripts/device-cdp.mjs shot <out.png>      # 按 WebView 视口截图
 *   node scripts/device-cdp.mjs tap "<css>"         # 点击元素
 *
 * 说明：WebView 不像桌面 Chrome 能加 --remote-allow-origins，Node 的 WebSocket
 * 默认不带 Origin 头，所以不会被 403 拦。
 */
import { writeFileSync } from 'node:fs';

const PORT = process.env.JIWEI_CDP_PORT ?? '9222';

async function target() {
  const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
  const pages = await res.json();
  const page = pages.find((p) => p.type === 'page') ?? pages[0];
  if (!page?.webSocketDebuggerUrl) throw new Error('没有可用的 WebView 目标，检查 adb forward');
  return page.webSocketDebuggerUrl;
}

class Cdp {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result);
      }
    };
  }

  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++this.id;
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async eval(expression) {
    const r = await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (r.exceptionDetails) {
      return { exception: r.exceptionDetails.text, detail: r.exceptionDetails.exception?.description };
    }
    return r.result?.value;
  }

  async shot(file) {
    const r = await this.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(file, Buffer.from(r.data, 'base64'));
    return file;
  }
}

const [cmd, ...rest] = process.argv.slice(2);
const ws = new WebSocket(await target());
await new Promise((resolve, reject) => {
  ws.onopen = resolve;
  ws.onerror = reject;
});
const cdp = new Cdp(ws);

switch (cmd) {
  case 'info':
    console.log(
      JSON.stringify(
        await cdp.eval(`({
          url: location.href,
          title: document.title,
          ready: document.readyState,
          vw: innerWidth, vh: innerHeight, dpr: devicePixelRatio,
          safeTop: getComputedStyle(document.documentElement).getPropertyValue('--safe-top').trim(),
          tabbarH: getComputedStyle(document.documentElement).getPropertyValue('--tabbar-h').trim(),
          theme: document.documentElement.dataset.theme,
          scrollW: document.documentElement.scrollWidth,
          clientW: document.documentElement.clientWidth,
          scrollH: document.documentElement.scrollHeight,
          text: document.body.innerText.replace(/\\n+/g, ' | ').slice(0, 600)
        })`),
        null,
        1
      )
    );
    break;
  case 'eval':
    console.log(JSON.stringify(await cdp.eval(rest.join(' ')), null, 1));
    break;
  case 'shot':
    console.log(await cdp.shot(rest[0]));
    break;
  case 'tap': {
    console.log(
      await cdp.eval(
        `(()=>{const e=document.querySelector(${JSON.stringify(rest[0])});if(!e)return 'not found';e.click();return 'clicked '+e.tagName;})()`
      )
    );
    break;
  }
  default:
    console.error('用法：info | eval <js> | shot <png> | tap <css>');
    process.exitCode = 2;
}

ws.close();

import { createApp } from './app.js';
import { config } from './config.js';
import { createDb } from './db.js';
import { resolveLocalUser } from './user.js';

const db = await createDb();
const user = await resolveLocalUser(db);
const app = createApp(db, user);

// 默认只绑本机；LAN_MODE=true/1 才对外开放（无鉴权，见 README「部署与访问模式」）
const host = config.lanMode ? '0.0.0.0' : '127.0.0.1';

const server = app.listen(config.port, host, () => {
  if (config.lanMode) {
    console.log(`积微服务已启动：局域网模式，监听 ${host}:${config.port}`);
    console.log(`  本机访问：http://localhost:${config.port}`);
    console.log(`  同网段访问：http://<本机IP>:${config.port}`);
    console.warn(
      '⚠️ 局域网模式已开启：同网段任何设备均可读写全部数据（无鉴权）。请仅在可信网络使用。'
    );
  } else {
    console.log(`积微已启动：仅本机可访问 http://127.0.0.1:${config.port}`);
  }
  console.log(`本机用户: ${user.username}（单机模式，无需登录）`);
  console.log(`数据库: ${db.isEmbedded ? '内置 PGlite' : 'PostgreSQL'}`);
});

async function shutdown() {
  server.close();
  await db.close();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

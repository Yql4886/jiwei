// 查看本机数据库内容：在 server 目录执行 node query-db.mjs（需先 npm run build）
import { createDb } from './dist/db.js';

const db = await createDb();
console.log('数据库已连接, isEmbedded:', db.isEmbedded);

const TABLES = ['users', 'habits', 'checkins', 'focus_sessions', 'templates', 'schema_migrations'];

for (const table of TABLES) {
  const count = await db.query(`SELECT COUNT(*)::int AS n FROM ${table}`);
  const n = count.rows[0].n;
  console.log(`\n===== ${table} (${n} 条) =====`);
  if (n > 0) {
    const rows = await db.query(`SELECT * FROM ${table} ORDER BY id LIMIT 30`);
    for (const row of rows.rows) console.log(JSON.stringify(row));
  }
}

await db.close();
console.log('\n=== 查询完成 ===');

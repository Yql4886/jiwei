import type { Express } from 'express';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { createMemoryDb, type Db } from '../src/db.js';
import { resolveLocalUser, type UserRecord } from '../src/user.js';

export interface TestContext {
  db: Db;
  app: Express;
  user: UserRecord;
}

/** 每个用例一个内存库 + 一个本机用户，互不干扰 */
export async function setupTest(): Promise<TestContext> {
  const db = await createMemoryDb();
  const user = await resolveLocalUser(db);
  const app = createApp(db, user);
  return { db, app, user };
}

export function agent(ctx: TestContext) {
  return request.agent(ctx.app);
}

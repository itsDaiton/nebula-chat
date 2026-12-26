import { drizzle } from 'drizzle-orm/node-postgres';
import { describe, expect, it, vi } from 'vitest';

// The query is built on a driverless Drizzle; see `sqlOf`.
vi.mock('@server/db', () => ({ db: drizzle.mock() }));

import { runRepository } from '@server/modules/run/run.repository';
import { sqlOf } from '@server/test/sqlOf';

const USER_ID = '3b3d9780-0986-47cb-b5a7-2c497950aa14';
const SESSION_ID = 'a7f1f3f4-6a3c-4c83-9d0c-0f2f0c1f7a55';
const RUN_ID = 'f621b1b9-abe2-4224-bef4-360fc36aa551';

describe('runRepository', () => {
  it('filters the owner read on both the Run id and its owner', async () => {
    const query = await sqlOf(() => runRepository.findOwnedWithSteps(RUN_ID, USER_ID));

    expect(query).toContain('"runs"."id" = $1');
    expect(query).toContain('"runs"."user_id" = $2');
  });

  it('filters the Admin read on the Run id alone', async () => {
    const query = await sqlOf(() => runRepository.findAnyWithSteps(RUN_ID));

    expect(query).toContain('"runs"."id" = $1');
    expect(query).not.toContain('"runs"."user_id"');
  });

  it('finds the Run in flight by its Session, its owner and a status a worker still acts on', async () => {
    const query = await sqlOf(() => runRepository.findInFlight(SESSION_ID, USER_ID));

    expect(query).toContain('"runs"."session_id" = $1');
    expect(query).toContain('"runs"."user_id" = $2');
    expect(query).toContain('"runs"."status" in ($3, $4)');
  });

  // `messages.run_id` has no index: without the Session, the lookup reads every User's Messages.
  it("looks for a waiting Run's question in its own Session only", async () => {
    const query = await sqlOf(() => runRepository.findWaiting({ userId: USER_ID }));

    expect(query).toContain('"messages"."session_id" = "runs"."session_id"');
  });
});

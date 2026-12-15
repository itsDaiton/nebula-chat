import { drizzle } from 'drizzle-orm/node-postgres';
import { describe, expect, it, vi } from 'vitest';

// The query is built on a driverless Drizzle; see `sqlOf`.
vi.mock('@server/db', () => ({ db: drizzle.mock() }));

import { sessionRepository } from '@server/modules/session/session.repository';
import { sqlOf } from '@server/test/sqlOf';

const USER_ID = '3b3d9780-0986-47cb-b5a7-2c497950aa14';
const SESSION_ID = 'f621b1b9-abe2-4224-bef4-360fc36aa551';

describe('sessionRepository', () => {
  it('counts messages by a table-qualified key, scoped to the owner', async () => {
    const query = await sqlOf(() => sessionRepository.findById({ sessionId: SESSION_ID }, USER_ID));

    expect(query).toContain('"messages"."session_id" = "sessions"."id"');
    expect(query).toContain('"sessions"."user_id" = $2');
  });

  it('lists archived Sessions with the count, scoped to the owner', async () => {
    const query = await sqlOf(() => sessionRepository.findAll(USER_ID, 10, undefined, true));

    expect(query).toContain('"archived_at" is not null');
    expect(query).toContain('"sessions"."user_id" = $1');
  });

  it("reads the cursor row from the owner's Sessions in the same query", async () => {
    const query = await sqlOf(() => sessionRepository.findAll(USER_ID, 10, SESSION_ID));

    expect(query.match(/"sessions"\."user_id" = \$/g)).toHaveLength(2);
  });

  it('matches `%` and `_` in a search literally', async () => {
    const query = await sqlOf(() => sessionRepository.search(USER_ID, '100%_done'));

    expect(query).toContain(String.raw`%100\%\_done%`);
  });
});

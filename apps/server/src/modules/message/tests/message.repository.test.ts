import { fromPartial } from '@total-typescript/shoehorn';
import { drizzle } from 'drizzle-orm/node-postgres';
import { describe, expect, it, vi } from 'vitest';

// The query is built on a driverless Drizzle; see `sqlOf`.
vi.mock('@server/db', () => ({ db: drizzle.mock() }));

import { db } from '@server/db';
import { messageRepository } from '@server/modules/message/message.repository';
import { sqlOf } from '@server/test/sqlOf';

const USER_ID = '3b3d9780-0986-47cb-b5a7-2c497950aa14';
const SESSION_ID = 'f621b1b9-abe2-4224-bef4-360fc36aa551';

describe('messageRepository', () => {
  it('qualifies the Run cost, so it cannot clash with the direct call cost', async () => {
    const query = await sqlOf(() => messageRepository.findAll(USER_ID, 'asc', SESSION_ID));

    expect(query).toContain('coalesce("direct_call"."cost_usd", "run_cost"."cost_usd")');
    expect(query).not.toContain('"direct_call"."cost_usd", "cost_usd")');
  });

  it('reads no more than the response may carry, keeping the newest', async () => {
    const query = await sqlOf(() => messageRepository.findAll(USER_ID, 'asc', SESSION_ID));

    expect(query).toContain('order by "messages"."created_at" desc limit $');
  });

  describe('the Run a prompt was left without an answer by', () => {
    const query = () => sqlOf(() => messageRepository.findAll(USER_ID, 'asc', SESSION_ID));

    it('is read for a user Message alone, and only once the Run ended', async () => {
      const sql = await query();

      expect(sql).toContain('case when "messages"."role" = \'user\' then (select "ended_run"."id"');
      expect(sql).toContain('"ended_run"."status" in ($');
    });

    it("is the prompt's newest Run, so one a regeneration replaced never comes back", async () => {
      expect(await query()).toContain(
        'where "prompt_run"."message_id" = "messages"."id" order by "prompt_run"."created_at" desc limit $',
      );
    });

    it('is not there when the Run wrote a Message after the prompt, while a question asked before an answer does not count', async () => {
      expect(await query()).toMatch(
        /not exists \(select 1 from "messages" "reply" where \("reply"\."run_id" = "ended_run"\."id" and "reply"\."role" = \$\d+ and "reply"\."created_at" > "messages"\."created_at"\)\)/,
      );
    });
  });

  it("counts the User's prompts plus each time one was answered again", async () => {
    const query = await sqlOf(() => messageRepository.countPromptsByOwner(USER_ID));

    expect(query).toContain('count(*) + coalesce(sum("messages"."regenerations"), 0)');
    expect(query).toContain('("sessions"."user_id" = $1 and "messages"."role" = $2)');
  });

  it('adds one regeneration to the prompt alone', async () => {
    const query = await sqlOf(() =>
      messageRepository.countRegenerationTx(fromPartial(db), SESSION_ID),
    );

    expect(query).toContain(
      'set "regenerations" = "messages"."regenerations" + 1 where "messages"."id" = $1',
    );
  });

  it("deletes only the Session's replies after the prompt, never a user Message", async () => {
    const query = await sqlOf(() =>
      messageRepository.deleteRepliesSinceTx(fromPartial(db), SESSION_ID, new Date()),
    );

    expect(query).toContain(
      '("messages"."session_id" = $1 and "messages"."role" = $2 and "messages"."created_at" > $3)',
    );
  });
});

import { fromPartial } from '@total-typescript/shoehorn';
import { liveChannel, parseLiveMessage } from '@nebula-chat/redis';
import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createTestApp } from '@server/test/app';
import {
  adminSession,
  adminWithout2FASession,
  ADMIN_USER_ID,
  registeredSession,
} from '@server/test/session';

// ADR-0008: only the repositories are faked; the gate, validation and error handler are real.
vi.mock('@server/modules/admin/moderation/moderation.repository', () => ({
  adminModerationRepository: {
    findPendingDeletion: vi.fn(),
    clearPendingDeletion: vi.fn(),
    findModerationTarget: vi.fn(),
    setBanNote: vi.fn(),
    countOtherActiveAdmins: vi.fn(),
  },
}));

vi.mock('@server/modules/audit/audit.repository', () => ({
  auditRepository: { insert: vi.fn(), list: vi.fn() },
}));

vi.mock('@server/db', () => ({ db: {}, closeDb: vi.fn(async () => undefined) }));

vi.mock('@server/auth', () => ({
  auth: {
    api: { getSession: vi.fn(), setRole: vi.fn(), banUser: vi.fn(), unbanUser: vi.fn() },
    handler: vi.fn(),
  },
}));

vi.mock('@server/modules/run/run.repository', () => ({
  runRepository: { findWaiting: vi.fn(async () => []), countCompletedSteps: vi.fn(async () => 0) },
}));

vi.mock('@server/queue/clarifyingQuestionTimeout', () => ({
  promoteClarifyingQuestionTimeout: vi.fn(async () => undefined),
}));
vi.mock('@server/queue/queues', () => ({ closeQueue: vi.fn(async () => undefined) }));

vi.mock('@server/redis', () => ({
  redis: {
    connection: {},
    pubsub: { publish: vi.fn(async () => 1) },
    close: vi.fn(async () => undefined),
  },
  closeRedis: vi.fn(async () => undefined),
}));

vi.mock('@server/modules/stream/stream.repository', () => ({
  streamRepository: {
    requestRunCancel: vi.fn(async () => undefined),
    findLast: vi.fn(async () => null),
  },
}));

import { auth } from '@server/auth';
import { redis } from '@server/redis';
import { adminModerationRepository } from '@server/modules/admin/moderation/moderation.repository';
import { auditRepository } from '@server/modules/audit/audit.repository';
import { runRepository } from '@server/modules/run/run.repository';
import { promoteClarifyingQuestionTimeout } from '@server/queue/clarifyingQuestionTimeout';

const repo = vi.mocked(adminModerationRepository);
const audit = vi.mocked(auditRepository);
const mockedGetSession = vi.mocked(auth.api.getSession);
const pluginApi = auth.api as unknown as Record<string, ReturnType<typeof vi.fn>>;
const mockedSetRole = pluginApi.setRole!;
const mockedBanUser = pluginApi.banUser!;
const mockedUnbanUser = pluginApi.unbanUser!;

const aTarget = (overrides: Record<string, unknown> = {}) => ({
  id: USER_ID,
  emailVerified: true,
  isAnonymous: false,
  banned: false,
  banExpires: null,
  banReason: null,
  role: 'user',
  ...overrides,
});

const ROUTE = '/api/admin/users';
const COOKIE = { cookie: 'better-auth.session_token=abc' };
const USER_ID = '44444444-4444-4444-8444-444444444444';
const PENDING_AT = new Date('2026-10-01T00:00:00.000Z');

let app: FastifyInstance;

beforeAll(async () => {
  app = await createTestApp();
});

afterAll(async () => {
  await app.close();
});

beforeEach(() => {
  vi.clearAllMocks();
  mockedGetSession.mockResolvedValue(adminSession() as never);
  repo.findPendingDeletion.mockResolvedValue({ id: USER_ID, pendingDeletionAt: PENDING_AT });
  repo.clearPendingDeletion.mockResolvedValue(undefined);
  repo.findModerationTarget.mockResolvedValue(fromPartial(aTarget()));
  repo.countOtherActiveAdmins.mockResolvedValue(1);
  repo.setBanNote.mockResolvedValue(undefined);
  mockedSetRole.mockResolvedValue(undefined);
  mockedBanUser.mockResolvedValue(undefined);
  mockedUnbanUser.mockResolvedValue(undefined);
  audit.insert.mockResolvedValue(undefined);
});

describe('POST /api/admin/users/:id/restore', () => {
  const RESTORE = `${ROUTE}/${USER_ID}/restore`;

  it('restores a pending User and records the Admin in the Audit log', async () => {
    const res = await app.inject({ method: 'POST', url: RESTORE, headers: COOKIE });

    expect(res.statusCode).toBe(204);
    expect(repo.clearPendingDeletion).toHaveBeenCalledWith(USER_ID);
    expect(audit.insert).toHaveBeenCalledWith({
      actorType: 'admin',
      actorUserId: ADMIN_USER_ID,
      action: 'user.restored',
      targetType: 'user',
      targetId: USER_ID,
      detail: { pendingDeletionAt: '2026-10-01T00:00:00.000Z' },
    });
  });

  it('answers a typed conflict for a User who is not pending, writing nothing', async () => {
    repo.findPendingDeletion.mockResolvedValue({ id: USER_ID, pendingDeletionAt: null });

    const res = await app.inject({ method: 'POST', url: RESTORE, headers: COOKIE });

    expect(res.statusCode).toBe(409);
    expect(res.json()).toMatchObject({ success: false, error: 'Conflict' });
    expect(repo.clearPendingDeletion).not.toHaveBeenCalled();
    expect(audit.insert).not.toHaveBeenCalled();
  });

  it('answers 404 for an unknown User', async () => {
    repo.findPendingDeletion.mockResolvedValue(null);

    const res = await app.inject({ method: 'POST', url: RESTORE, headers: COOKIE });

    expect(res.statusCode).toBe(404);
    expect(audit.insert).not.toHaveBeenCalled();
  });

  it('refuses a Registered user who is not an Admin', async () => {
    mockedGetSession.mockResolvedValue(registeredSession() as never);

    const res = await app.inject({ method: 'POST', url: RESTORE, headers: COOKIE });

    expect(res.statusCode).toBe(404);
    expect(repo.clearPendingDeletion).not.toHaveBeenCalled();
  });

  it('refuses an Admin short of two-factor', async () => {
    mockedGetSession.mockResolvedValue(adminWithout2FASession() as never);

    const res = await app.inject({ method: 'POST', url: RESTORE, headers: COOKIE });

    expect(res.statusCode).toBe(403);
    expect(res.json()).toMatchObject({ error: 'TwoFactorRequired' });
    expect(repo.clearPendingDeletion).not.toHaveBeenCalled();
  });
});

describe('POST /api/admin/users/:id/role', () => {
  const ROLE = `${ROUTE}/${USER_ID}/role`;
  const send = (payload: unknown) =>
    app.inject({ method: 'POST', url: ROLE, headers: COOKIE, payload: payload as object });

  it('grants Admin to a verified Registered user through better-auth, with one Audit entry', async () => {
    const res = await send({ role: 'admin' });

    expect(res.statusCode).toBe(204);
    expect(mockedSetRole).toHaveBeenCalledWith(
      expect.objectContaining({ body: { userId: USER_ID, role: 'admin' } }),
    );
    expect(audit.insert).toHaveBeenCalledTimes(1);
    expect(audit.insert).toHaveBeenCalledWith({
      actorType: 'admin',
      actorUserId: ADMIN_USER_ID,
      action: 'admin.granted',
      targetType: 'user',
      targetId: USER_ID,
      detail: { role: { from: 'user', to: 'admin' } },
    });
  });

  it.each([
    ['a Guest', { isAnonymous: true }],
    ['an unverified user', { emailVerified: false }],
    ['a banned user', { banned: true }],
  ])('refuses %s with NotEligibleForAdmin', async (_label, overrides) => {
    repo.findModerationTarget.mockResolvedValue(fromPartial(aTarget(overrides)));

    const res = await send({ role: 'admin' });

    expect(res.statusCode).toBe(409);
    expect(res.json()).toMatchObject({ success: false, error: 'NotEligibleForAdmin' });
    expect(mockedSetRole).not.toHaveBeenCalled();
    expect(audit.insert).not.toHaveBeenCalled();
  });

  it('lets a user whose ban ran out become an Admin', async () => {
    repo.findModerationTarget.mockResolvedValue(
      fromPartial(aTarget({ banned: true, banExpires: new Date('2020-01-01T00:00:00.000Z') })),
    );

    const res = await send({ role: 'admin' });

    expect(res.statusCode).toBe(204);
  });

  it('answers a typed conflict when the user is already an Admin', async () => {
    repo.findModerationTarget.mockResolvedValue(fromPartial(aTarget({ role: 'admin' })));

    const res = await send({ role: 'admin' });

    expect(res.statusCode).toBe(409);
    expect(res.json()).toMatchObject({ error: 'Conflict' });
    expect(mockedSetRole).not.toHaveBeenCalled();
  });

  it('revokes an Admin while another remains', async () => {
    repo.findModerationTarget.mockResolvedValue(fromPartial(aTarget({ role: 'admin' })));

    const res = await send({ role: 'user' });

    expect(res.statusCode).toBe(204);
    expect(repo.countOtherActiveAdmins).toHaveBeenCalledWith(USER_ID);
    expect(mockedSetRole).toHaveBeenCalledWith(
      expect.objectContaining({ body: { userId: USER_ID, role: 'user' } }),
    );
    expect(audit.insert).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'user.role_changed',
        detail: { role: { from: 'admin', to: 'user' } },
      }),
    );
  });

  it('refuses to revoke the last Admin', async () => {
    repo.findModerationTarget.mockResolvedValue(fromPartial(aTarget({ role: 'admin' })));
    repo.countOtherActiveAdmins.mockResolvedValue(0);

    const res = await send({ role: 'user' });

    expect(res.statusCode).toBe(409);
    expect(res.json()).toMatchObject({ error: 'LastAdmin' });
    expect(mockedSetRole).not.toHaveBeenCalled();
    expect(audit.insert).not.toHaveBeenCalled();
  });

  it('answers a typed conflict when revoking a user who is not an Admin', async () => {
    const res = await send({ role: 'user' });

    expect(res.statusCode).toBe(409);
    expect(res.json()).toMatchObject({ error: 'Conflict' });
  });

  it('answers 404 for an unknown User', async () => {
    repo.findModerationTarget.mockResolvedValue(null);

    const res = await send({ role: 'admin' });

    expect(res.statusCode).toBe(404);
  });

  it('rejects a role outside admin and user', async () => {
    const res = await send({ role: 'root' });

    expect(res.statusCode).toBe(400);
    expect(mockedSetRole).not.toHaveBeenCalled();
  });

  it.each([
    ['a Registered user', () => registeredSession(), 404, 'Not Found'],
    ['an Admin short of two-factor', () => adminWithout2FASession(), 403, 'TwoFactorRequired'],
  ])('refuses %s', async (_label, session, status, error) => {
    mockedGetSession.mockResolvedValue(session() as never);

    const res = await send({ role: 'admin' });

    expect(res.statusCode).toBe(status);
    expect(res.json()).toMatchObject({ error });
    expect(mockedSetRole).not.toHaveBeenCalled();
  });
});

describe('POST /api/admin/users/:id/ban', () => {
  const BAN = `${ROUTE}/${USER_ID}/ban`;
  const send = (payload: unknown) =>
    app.inject({ method: 'POST', url: BAN, headers: COOKIE, payload: payload as object });

  it('bans through better-auth with the reason and seconds until the end, and audits once', async () => {
    const expiresAt = new Date(Date.now() + 3_600_000).toISOString();

    const res = await send({ reason: 'spam', note: 'reported by X', expiresAt });

    expect(res.statusCode).toBe(204);
    expect(mockedBanUser).toHaveBeenCalledTimes(1);
    const { body } = mockedBanUser.mock.calls[0]?.[0] as { body: Record<string, unknown> };
    expect(body).toMatchObject({ userId: USER_ID, banReason: 'spam' });
    expect(body.banExpiresIn).toBeGreaterThan(3590);
    expect(body.banExpiresIn).toBeLessThanOrEqual(3600);
    expect(audit.insert).toHaveBeenCalledTimes(1);
    expect(audit.insert).toHaveBeenCalledWith({
      actorType: 'admin',
      actorUserId: ADMIN_USER_ID,
      action: 'user.banned',
      targetType: 'user',
      targetId: USER_ID,
      detail: { reason: 'spam', note: 'reported by X', expiresAt },
    });
  });

  it('keeps the note out of what better-auth shows the banned User, and stores it beside the ban', async () => {
    await send({ reason: 'spam', note: 'reported by X' });

    const { body } = mockedBanUser.mock.calls[0]?.[0] as { body: Record<string, unknown> };
    expect(JSON.stringify(body)).not.toContain('reported by X');
    expect(repo.setBanNote).toHaveBeenCalledWith(USER_ID, 'reported by X');
  });

  it('bans with only a note, leaving the reason out', async () => {
    const res = await send({ note: 'internal' });

    expect(res.statusCode).toBe(204);
    const { body } = mockedBanUser.mock.calls[0]?.[0] as { body: Record<string, unknown> };
    expect(body).toEqual({ userId: USER_ID });
    expect(audit.insert).toHaveBeenCalledWith(
      expect.objectContaining({ detail: { reason: null, note: 'internal', expiresAt: null } }),
    );
  });

  it('revokes the banned User’s Live channel once the ban is stored', async () => {
    await send({ reason: 'spam' });

    const publish = vi.mocked(redis.pubsub.publish);
    expect(publish).toHaveBeenCalledOnce();
    const [channel, message] = publish.mock.calls[0] ?? [];
    expect(channel).toBe(liveChannel(USER_ID));
    expect(parseLiveMessage(message ?? '')).toEqual({ kind: 'revoked' });
    expect(mockedBanUser.mock.invocationCallOrder[0]).toBeLessThan(
      publish.mock.invocationCallOrder[0] ?? 0,
    );
  });

  it('bans even when the revoke cannot be published', async () => {
    vi.mocked(redis.pubsub.publish).mockRejectedValueOnce(new Error('Connection is closed.'));

    expect((await send({ reason: 'spam' })).statusCode).toBe(204);
  });

  it('cancels the banned User’s waiting Runs', async () => {
    const RUN = '44444444-4444-4444-8444-444444444444';
    const QUESTION = '88888888-8888-4888-8888-888888888888';
    vi.mocked(runRepository.findWaiting).mockResolvedValueOnce([
      { id: RUN, sessionId: '55555555-5555-4555-8555-555555555555', questionMessageId: QUESTION },
    ]);

    await send({ reason: 'spam' });

    expect(runRepository.findWaiting).toHaveBeenCalledWith({ userId: USER_ID });
    expect(promoteClarifyingQuestionTimeout).toHaveBeenCalledWith(QUESTION, expect.anything());
  });

  it('bans with no end when no end time is given', async () => {
    const res = await send({ reason: 'abuse' });

    expect(res.statusCode).toBe(204);
    expect(mockedBanUser).toHaveBeenCalledWith(
      expect.objectContaining({ body: { userId: USER_ID, banReason: 'abuse' } }),
    );
    expect(audit.insert).toHaveBeenCalledWith(
      expect.objectContaining({ detail: { reason: 'abuse', note: null, expiresAt: null } }),
    );
  });

  it('refuses to ban the last Admin', async () => {
    repo.findModerationTarget.mockResolvedValue(fromPartial(aTarget({ role: 'admin' })));
    repo.countOtherActiveAdmins.mockResolvedValue(0);

    const res = await send({ reason: 'spam' });

    expect(res.statusCode).toBe(409);
    expect(res.json()).toMatchObject({ error: 'LastAdmin' });
    expect(mockedBanUser).not.toHaveBeenCalled();
    expect(audit.insert).not.toHaveBeenCalled();
  });

  it('bans an Admin while another remains', async () => {
    repo.findModerationTarget.mockResolvedValue(fromPartial(aTarget({ role: 'admin' })));

    const res = await send({ reason: 'spam' });

    expect(res.statusCode).toBe(204);
  });

  it('refuses an Admin banning themselves', async () => {
    repo.findModerationTarget.mockResolvedValue(fromPartial(aTarget({ id: ADMIN_USER_ID })));

    const res = await app.inject({
      method: 'POST',
      url: `${ROUTE}/${ADMIN_USER_ID}/ban`,
      headers: COOKIE,
      payload: { reason: 'spam' },
    });

    expect(res.statusCode).toBe(400);
    expect(mockedBanUser).not.toHaveBeenCalled();
    expect(redis.pubsub.publish).not.toHaveBeenCalled();
  });

  it('answers a typed conflict for a User who is already banned', async () => {
    repo.findModerationTarget.mockResolvedValue(fromPartial(aTarget({ banned: true })));

    const res = await send({ reason: 'spam' });

    expect(res.statusCode).toBe(409);
    expect(res.json()).toMatchObject({ error: 'Conflict' });
  });

  it.each([
    ['an empty reason', { reason: '' }],
    ['an empty note', { reason: 'spam', note: ' ' }],
    ['a reason over 500 characters', { reason: 'x'.repeat(501) }],
    ['a note over 2000 characters', { note: 'x'.repeat(2001) }],
    ['an end time in the past', { reason: 'spam', expiresAt: '2020-01-01T00:00:00.000Z' }],
    ['an end time that is not a date', { reason: 'spam', expiresAt: 'soon' }],
  ])('rejects %s', async (_label, payload) => {
    const res = await send(payload);

    expect(res.statusCode).toBe(400);
    expect(mockedBanUser).not.toHaveBeenCalled();
  });

  it('answers 404 for an unknown User', async () => {
    repo.findModerationTarget.mockResolvedValue(null);

    const res = await send({ reason: 'spam' });

    expect(res.statusCode).toBe(404);
  });

  it('refuses an Admin short of two-factor', async () => {
    mockedGetSession.mockResolvedValue(adminWithout2FASession() as never);

    const res = await send({ reason: 'spam' });

    expect(res.statusCode).toBe(403);
    expect(res.json()).toMatchObject({ error: 'TwoFactorRequired' });
    expect(mockedBanUser).not.toHaveBeenCalled();
  });
});

describe('POST /api/admin/users/:id/unban', () => {
  const UNBAN = `${ROUTE}/${USER_ID}/unban`;

  it('unbans through better-auth and audits once', async () => {
    repo.findModerationTarget.mockResolvedValue(
      fromPartial(aTarget({ banned: true, banReason: 'spam' })),
    );

    const res = await app.inject({ method: 'POST', url: UNBAN, headers: COOKIE });

    expect(res.statusCode).toBe(204);
    expect(mockedUnbanUser).toHaveBeenCalledWith(
      expect.objectContaining({ body: { userId: USER_ID } }),
    );
    expect(repo.setBanNote).toHaveBeenCalledWith(USER_ID, null);
    expect(audit.insert).toHaveBeenCalledTimes(1);
    expect(audit.insert).toHaveBeenCalledWith({
      actorType: 'admin',
      actorUserId: ADMIN_USER_ID,
      action: 'user.unbanned',
      targetType: 'user',
      targetId: USER_ID,
      detail: { reason: 'spam' },
    });
  });

  it('answers a typed conflict for a User who is not banned', async () => {
    const res = await app.inject({ method: 'POST', url: UNBAN, headers: COOKIE });

    expect(res.statusCode).toBe(409);
    expect(res.json()).toMatchObject({ error: 'Conflict' });
    expect(mockedUnbanUser).not.toHaveBeenCalled();
    expect(audit.insert).not.toHaveBeenCalled();
  });

  it('refuses an Admin short of two-factor', async () => {
    mockedGetSession.mockResolvedValue(adminWithout2FASession() as never);

    const res = await app.inject({ method: 'POST', url: UNBAN, headers: COOKIE });

    expect(res.statusCode).toBe(403);
    expect(mockedUnbanUser).not.toHaveBeenCalled();
  });
});

import { MOCK_SCENARIOS } from '@nebula-chat/contracts';
import { ConflictError, ForbiddenError } from '@nebula-chat/errors';
import { env } from '@server/env';
import type { MockSessionOptions } from '@server/modules/mockSession/mockSession.types';

// `isActingAdmin` reads past the cookie cache, so it is asked only when the answer depends on it.
const mayStart = async (isActingAdmin: () => Promise<boolean>): Promise<boolean> => {
  switch (env.MOCK_MODE) {
    case 'off':
      return false;
    case 'admin':
      return isActingAdmin();
    case 'only':
      return true;
  }
};

export const mockSessionService = {
  async getOptions(isActingAdmin: () => Promise<boolean>): Promise<MockSessionOptions> {
    const allowed = await mayStart(isActingAdmin);
    return {
      allowed,
      only: env.MOCK_MODE === 'only',
      scenarios: allowed ? [...MOCK_SCENARIOS] : [],
    };
  },
  /** Whether a new Session is mock; throws when its creator asked for one and may not start it. */
  async resolveForCreate(
    requested: boolean,
    isActingAdmin: () => Promise<boolean>,
  ): Promise<boolean> {
    if (env.MOCK_MODE === 'only') return true;
    if (requested && !(await mayStart(isActingAdmin))) {
      throw new ForbiddenError('You cannot start a Mock Session.');
    }
    return requested;
  },
  /** Whether a Session's next reply is mock; throws for a Mock Session while mock is off, as it never turns real. */
  isMockReply(session: { mock: boolean }): boolean {
    if (env.MOCK_MODE === 'only') return true;
    if (session.mock && env.MOCK_MODE === 'off') {
      throw new ConflictError('This is a Mock Session, and Mock Sessions are turned off.');
    }
    return session.mock;
  },
};

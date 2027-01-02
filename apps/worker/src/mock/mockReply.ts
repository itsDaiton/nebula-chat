import type { MockMode } from '@nebula-chat/contracts';
import { ConflictError } from '@nebula-chat/errors';
import type { MockProvider } from '@worker/mock/mockProvider';
import type { KeyResolver } from '@worker/ownKeys/keyResolver';

/** What a runner needs to answer a Mock Session. */
export type MockReplies = Pick<MockProvider, 'baseUrl'> & { mode: MockMode };

/** Where one reply's Model call goes, and on which keys. */
export type ReplySource = {
  mock: boolean;
  keys: KeyResolver;
  /** The fake's origin for a mock reply; undefined leaves the client on its provider's own. */
  baseUrl: () => Promise<string | undefined>;
  /** Names the Model in the cache key, apart for a mock reply: `only` can make a real Session's replies mock and back. */
  cacheKeyModel: (model: string) => string;
};

/** Whether a Session's reply is mock; throws for a Mock Session that can no longer be served, as it never turns real. */
export const isMockReply = (mode: MockMode, session: { mock: boolean }): boolean => {
  if (mode === 'only') return true;
  if (session.mock && mode === 'off')
    throw new ConflictError('This is a Mock Session, and Mock Sessions are turned off.');
  return session.mock;
};

// Never an Operator or Own key: the fake accepts anything.
const mockKeys: KeyResolver = {
  keyFor: () => Promise.resolve('mock'),
  isOwn: () => false,
  guard: (_provider, call) => call(),
  knownKeys: () => [],
};

export const replySource = (
  { mode, baseUrl }: MockReplies,
  session: { mock: boolean },
  keys: KeyResolver,
): ReplySource =>
  isMockReply(mode, session)
    ? { mock: true, keys: mockKeys, baseUrl, cacheKeyModel: (model) => `mock:${model}` }
    : {
        mock: false,
        keys,
        baseUrl: () => Promise.resolve(undefined),
        cacheKeyModel: (model) => model,
      };

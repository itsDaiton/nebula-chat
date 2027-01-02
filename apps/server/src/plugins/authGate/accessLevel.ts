import { errorEnvelopeSchema } from '@nebula-chat/errors';
import { jsonResponse } from '@server/utils/http/jsonResponse';

export const ACCESS_LEVELS = [
  'public',
  'user',
  'registered',
  'verified',
  'admin',
  'operator',
] as const;

// Swagger UI registers its own routes, which can't declare a level; the docs are public (ADR-0036 §4).
export const DOCS_PREFIX = '/docs';

export type AccessLevel = (typeof ACCESS_LEVELS)[number];

export const isAccessLevel = (value: unknown): value is AccessLevel =>
  typeof value === 'string' && (ACCESS_LEVELS as readonly string[]).includes(value);

export const SECURITY: Record<AccessLevel, Record<string, string[]>[]> = {
  public: [],
  user: [{ cookieAuth: [] }],
  registered: [{ cookieAuth: [] }],
  verified: [{ cookieAuth: [] }],
  admin: [{ cookieAuth: [] }],
  operator: [{ operatorToken: [] }],
};

// Who may call a route, closing its description; a level with no entry adds nothing.
export const ACCESS_SENTENCE: Partial<Record<AccessLevel, string>> = {
  admin: 'Requires an Admin whose auth session passed two-factor authentication.',
  operator: 'Requires the operator token, not a User session.',
};

type ErrorResponses = Record<number, ReturnType<typeof jsonResponse>>;

const internalError = () => jsonResponse('Internal server error', errorEnvelopeSchema);

const signedInErrors = (): ErrorResponses => ({
  401: jsonResponse('No auth session', errorEnvelopeSchema),
  500: internalError(),
});

// Built per route: the spec generator emits an empty schema for a response object it has already seen.
const ERRORS: Record<AccessLevel, () => ErrorResponses> = {
  public: () => ({}),
  user: signedInErrors,
  registered: signedInErrors,
  verified: () => ({
    401: jsonResponse('No auth session', errorEnvelopeSchema),
    403: jsonResponse(
      'A Guest, or a Registered user whose email is unverified',
      errorEnvelopeSchema,
    ),
    500: internalError(),
  }),
  admin: () => ({
    401: jsonResponse('Not signed in', errorEnvelopeSchema),
    403: jsonResponse(
      'An Admin short of two-factor (`TwoFactorRequired`); a signed-in non-Admin gets the unknown-route 404',
      errorEnvelopeSchema,
    ),
    500: internalError(),
  }),
  operator: () => ({
    404: jsonResponse('Missing, wrong or unset operator token', errorEnvelopeSchema),
    500: internalError(),
  }),
};

export const accessErrors = (level: AccessLevel) => ERRORS[level]();

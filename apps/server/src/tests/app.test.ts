import { connect } from 'node:net';
import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createTestApp } from '@server/test/app';

// No database or auth instance: the document is built from the route schemas alone.
vi.mock('@server/db', () => ({ db: {}, closeDb: vi.fn(async () => undefined) }));
vi.mock('@server/auth', () => ({
  auth: { api: { getSession: vi.fn() }, handler: vi.fn() },
}));

type SchemaObject = {
  $ref?: string;
  type?: string | string[];
  properties?: Record<string, unknown>;
  items?: SchemaObject;
};

type ResponseObject = { content?: Record<string, { schema?: SchemaObject }> };

type OperationObject = {
  tags?: string[];
  description?: string;
  security?: Record<string, string[]>[];
  requestBody?: { content?: Record<string, { schema?: SchemaObject & { format?: string } }> };
  responses?: Record<string, ResponseObject>;
};

type OpenApiDocument = {
  openapi: string;
  tags: { name: string; description?: string }[];
  servers: { url: string }[];
  paths: Record<string, Record<string, OperationObject>>;
  components: { schemas: Record<string, unknown>; securitySchemes: Record<string, unknown> };
};

const isInlineObject = (schema: SchemaObject | undefined) =>
  schema?.$ref === undefined && schema?.properties !== undefined;

const allOperations = () =>
  Object.entries(document.paths).flatMap(([path, item]) =>
    Object.entries(item).map(([method, operation]) => ({
      label: `${method.toUpperCase()} ${path}`,
      operation,
    })),
  );

let app: FastifyInstance;
let document: OpenApiDocument;

beforeAll(async () => {
  app = await createTestApp();
  document = app.swagger() as unknown as OpenApiDocument;
});

afterAll(async () => {
  await app.close();
});

describe('OpenAPI document', () => {
  it('is OpenAPI 3.1 served from the same origin', () => {
    expect(document.openapi).toBe('3.1.0');
    expect(document.servers).toEqual([{ url: '/' }]);
  });

  // An inline 2xx body is what Orval names after its operation and status
  // (`listMessages200Item`). Every response resource carries `.meta({ id })`.
  it('gives every 2xx JSON response a named schema, never an inline object', () => {
    const inline = Object.entries(document.paths).flatMap(([path, operations]) =>
      Object.entries(operations).flatMap(([method, operation]) =>
        Object.entries(operation.responses ?? {})
          .filter(([status]) => status.startsWith('2'))
          .filter(([, response]) => {
            const schema = response.content?.['application/json']?.schema;
            return isInlineObject(schema) || isInlineObject(schema?.items);
          })
          .map(([status]) => `${method.toUpperCase()} ${path} ${status}`),
      ),
    );

    expect(inline).toEqual([]);
  });

  // The generator emits `{}` for a response object it has already seen, so one built once and shared across routes loses its schema.
  it('documents every JSON response with a schema, never an empty one', () => {
    const empty = allOperations().flatMap(({ label, operation }) =>
      Object.entries(operation.responses ?? {})
        .filter(([, response]) => {
          const json = response.content?.['application/json'];
          return json !== undefined && Object.keys(json.schema ?? {}).length === 0;
        })
        .map(([status]) => `${label} ${status}`),
    );

    expect(empty).toEqual([]);
  });

  it.each([
    ['user', ['401', '500']],
    ['registered', ['401', '500']],
    ['admin', ['401', '403', '500']],
    ['operator', ['404', '500']],
  ])(
    'documents the error responses of the %s Access level on each such route',
    (level, statuses) => {
      const missing = allOperations()
        .filter(({ operation }) => operation.description?.endsWith(`Access: ${level}`))
        .flatMap(({ label, operation }) =>
          statuses
            .filter((status) => operation.responses?.[status] === undefined)
            .map((status) => `${label} ${status}`),
        );

      expect(missing).toEqual([]);
    },
  );

  it.each([
    ['admin', 'Requires an Admin whose auth session passed two-factor authentication.'],
    ['operator', 'Requires the operator token, not a User session.'],
  ])('closes the description of each %s route with who may call it, once', (level, sentence) => {
    const wrong = allOperations()
      .filter(({ operation }) => operation.description?.endsWith(`Access: ${level}`))
      .filter(
        ({ operation }) =>
          !operation.description?.endsWith(`${sentence}\n\nAccess: ${level}`) ||
          operation.description.split(sentence).length !== 2,
      )
      .map(({ label }) => label);

    expect(wrong).toEqual([]);
  });

  it('declares every tag its operations use, Runs and Own keys included', () => {
    const declared = new Set(document.tags.map(({ name }) => name));
    const used = allOperations().flatMap(({ operation }) => operation.tags ?? []);

    expect(used.filter((tag) => !declared.has(tag))).toEqual([]);
    expect(declared).toContain('Runs');
    expect(declared).toContain('Own keys');
  });

  it('declares each response resource once, with no input or output twin', () => {
    expect(Object.keys(document.components.schemas).sort()).toEqual([
      'Admin',
      'AdminOverview',
      'AdminRunListItem',
      'AdminRunListPage',
      'AdminSessionDetail',
      'AdminSessionListItem',
      'AdminSessionListPage',
      'AdminSessionPage',
      'AdminSessionSummary',
      'AdminUserDetail',
      'AdminUserPage',
      'AdminUserSummary',
      'ApiRoot',
      'AuditEntry',
      'AuditPage',
      'Brief',
      'CappedSpendAllowance',
      'ErrorCode',
      'ErrorEnvelope',
      'Health',
      'LogLevelChange',
      'LogLevelReport',
      'LogLevelReports',
      'LogLevelState',
      'Message',
      'MessageAllowance',
      'MeteredMessageAllowance',
      'Model',
      'ModelCatalog',
      'ModelPrices',
      'Operations',
      'OperationsFailedJob',
      'OperationsQueue',
      'OperationsQueueName',
      'OperationsWorker',
      'OwnKey',
      'OwnKeyList',
      'ProfileImage',
      'ProfileImageSettings',
      'Run',
      'SentMessage',
      'Session',
      'SessionDetail',
      'SessionPage',
      'SessionSearchResult',
      'SpendAllowance',
      'Step',
      'StepStatus',
      'UncappedSpendAllowance',
      'UnmeteredMessageAllowance',
      'UsageAgentDetail',
      'UsageDetail',
      'UsageRunSeries',
      'UsageSeries',
      'UsageTotals',
    ]);
  });

  // Orval turns a binary body into a Blob parameter on the upload hook.
  it('documents the Profile image upload as a raw binary body', () => {
    const body = document.paths['/api/profile-image']?.['put']?.requestBody?.content;

    expect(Object.keys(body ?? {})).toEqual(['image/jpeg', 'image/png', 'image/webp']);
    expect(body?.['image/png']?.schema).toEqual({ type: 'string', format: 'binary' });
  });

  // Tagged so orval.config.ts can leave it out of the browser client.
  it.each(['get', 'post'])(
    'documents the operator route (%s) under its own tag, behind the operator token',
    (method) => {
      const operation = document.paths['/api/internal/log-level']?.[method];

      expect(operation?.tags).toEqual(['Operator']);
      expect(operation?.security).toEqual([{ operatorToken: [] }]);
    },
  );

  it.each([
    ['/health', 'get', 'public', []],
    ['/api/sessions', 'get', 'user', [{ cookieAuth: [] }]],
    ['/api/profile-image', 'delete', 'registered', [{ cookieAuth: [] }]],
    ['/api/admin/overview', 'get', 'admin', [{ cookieAuth: [] }]],
    ['/api/internal/log-level', 'get', 'operator', [{ operatorToken: [] }]],
  ])('documents %s (%s) at the %s Access level', (path, method, level, security) => {
    const operation = document.paths[path]?.[method];

    expect(operation?.security).toEqual(security);
    expect(operation?.description?.endsWith(`Access: ${level}`)).toBe(true);
  });

  it('gives each operation its own security array, so the YAML spec has no anchors', () => {
    expect(app.swagger({ yaml: true })).not.toMatch(/&a\d+|\*a\d+/);
  });

  it('sets no global security: each operation carries its own', () => {
    expect(document).not.toHaveProperty('security');
  });

  it('declares the operator token as a bearer scheme', () => {
    expect(document.components.securitySchemes['operatorToken']).toEqual({
      type: 'http',
      scheme: 'bearer',
    });
  });

  it('renders a response timestamp as a date-time string', () => {
    expect(document.components.schemas['Session']).toMatchObject({
      properties: { createdAt: { type: 'string', format: 'date-time' } },
    });
  });
});

describe('app routes', () => {
  it('serves the generated OpenAPI document', async () => {
    const res = await app.inject({ method: 'GET', url: '/openapi.json' });

    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual(JSON.parse(JSON.stringify(document)));
  });

  it.each(['/docs/', '/docs/json'])(
    'serves Swagger UI on %s while the docs are on',
    async (url) => {
      const res = await app.inject({ method: 'GET', url });

      expect(res.statusCode).toBe(200);
    },
  );

  it('responds 404 for an unknown route', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/nope' });

    expect(res.statusCode).toBe(404);
  });
});

describe('shutdown', () => {
  it('settles app.close() while a client has a request still in flight', async () => {
    const shutdownApp = await createTestApp();
    await shutdownApp.listen({ port: 0, host: '127.0.0.1' });
    const address = shutdownApp.server.address();
    if (address === null || typeof address === 'string') throw new Error('no TCP address');

    const socket = connect(address.port, '127.0.0.1');
    socket.on('error', () => undefined);
    await new Promise<void>((resolve) => socket.once('connect', resolve));
    // A request that never finishes, like an open reply stream: idle sockets are closed by Fastify either way.
    socket.write('POST /api/nope HTTP/1.1\r\nHost: x\r\nContent-Length: 10\r\n\r\nabc');
    await new Promise((resolve) => setTimeout(resolve, 50));

    await expect(shutdownApp.close()).resolves.toBeUndefined();
    socket.destroy();
  });
});

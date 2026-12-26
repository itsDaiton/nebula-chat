import { EventEmitter } from 'node:events';
import type { ClientBase } from 'pg';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CheckedPool } from '../checkedPool';

type QueryCallback = (err: Error | null, result?: { rows: string[] }) => void;
type CheckQuery = { text: string; query_timeout: number };

const PAUSE_MS = 60_000;

/** A pg Client without a socket. `silent` is a connection a NAT dropped: a query on it only ever times out. */
class FakeClient extends EventEmitter {
  static opened: FakeClient[] = [];
  readonly queries: string[] = [];
  readonly _queryable = true;
  state: 'open' | 'silent' | 'reset' | 'ended' = 'open';

  constructor() {
    super();
    FakeClient.opened.push(this);
  }

  connect(callback: (err?: Error) => void): void {
    callback();
  }

  query(query: string | CheckQuery, _values?: unknown, callback?: QueryCallback): unknown {
    const text = typeof query === 'string' ? query : query.text;
    this.queries.push(text);
    if (callback) return callback(null, { rows: [text] });
    if (this.state === 'reset') setTimeout(() => this.emit('error', new Error('read ECONNRESET')));
    if (this.state === 'open') return Promise.resolve({ rows: [text] });
    return new Promise((_resolve, reject) => {
      setTimeout(
        () => reject(new Error('Query read timeout')),
        (query as CheckQuery).query_timeout,
      );
    });
  }

  end(callback?: () => void): void {
    this.state = 'ended';
    callback?.();
  }
}

const createPool = (min: number) =>
  new CheckedPool({ min, Client: FakeClient as unknown as new () => ClientBase });

/** Checks out `count` connections together and returns them, so the pool holds that many idle ones. */
const open = async (pool: CheckedPool, count: number): Promise<FakeClient[]> => {
  const clients = await Promise.all(Array.from({ length: count }, () => pool.connect()));
  for (const client of clients) client.release();
  return FakeClient.opened.slice(-count);
};

beforeEach(() => {
  FakeClient.opened = [];
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('CheckedPool', () => {
  it('reuses a recently used connection without a check', async () => {
    const pool = createPool(1);
    const [client] = await open(pool, 1);

    await vi.advanceTimersByTimeAsync(5_000);
    await pool.query('select a');

    expect(client?.queries).toEqual(['select a']);
  });

  it('checks a connection that sat idle, then reuses it', async () => {
    const pool = createPool(1);
    const [client] = await open(pool, 1);

    await vi.advanceTimersByTimeAsync(PAUSE_MS);
    await pool.query('select a');
    await pool.query('select b');

    expect(client?.queries).toEqual(['SELECT 1', 'select a', 'select b']);
    expect(FakeClient.opened).toHaveLength(1);
  });

  it('answers on a new connection when every idle one died silently, after one check timeout', async () => {
    const pool = createPool(3);
    const dead = await open(pool, 3);
    for (const client of dead) client.state = 'silent';

    await vi.advanceTimersByTimeAsync(PAUSE_MS);
    const answer = pool.query('select a');
    await vi.advanceTimersByTimeAsync(1_000);

    await expect(answer).resolves.toMatchObject({ rows: ['select a'] });
    expect(dead.map(({ state }) => state)).toEqual(['ended', 'ended', 'ended']);
    expect(dead.flatMap(({ queries }) => queries)).toEqual(['SELECT 1']);
  });

  it('survives a connection that is reset while it is checked', async () => {
    const pool = createPool(1);
    const [client] = await open(pool, 1);
    if (client) client.state = 'reset';

    await vi.advanceTimersByTimeAsync(PAUSE_MS);
    const checkedOut = pool.connect();
    await vi.advanceTimersByTimeAsync(1_000);

    // With no 'error' listener on a checked-out client, EventEmitter throws and the process exits.
    await expect(checkedOut).resolves.toBe(FakeClient.opened[1]);
  });

  it('passes a failed connect on to a query', async () => {
    const pool = createPool(1);
    await pool.end();

    await expect(pool.query('select a')).rejects.toThrow('after calling end');
  });
});

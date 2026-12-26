import { Pool } from 'pg';
import type { PoolClient, PoolConfig } from 'pg';

type ConnectCallback = Extract<Parameters<Pool['connect']>, [unknown]>[0];

/** pg-pool's own idle timeout: up to here a connection is reused unchecked, as an unkept one always was. */
const CHECK_AFTER_IDLE_MS = 10_000;
const CHECK = { text: 'SELECT 1', query_timeout: 1_000 };

const answers = async (client: PoolClient): Promise<boolean> => {
  try {
    await client.query(CHECK);
    return true;
  } catch {
    return false;
  }
};

/** A Pool that hands out a long-idle connection only once it answers: a NAT or pooler can drop one without closing it. */
export class CheckedPool extends Pool {
  private readonly idleSince = new WeakMap<PoolClient, number>();
  private lastFailedCheck = -Infinity;

  constructor(config: PoolConfig) {
    super(config);
    this.on('release', (_err, client) => this.idleSince.set(client, performance.now()));
    // pg-pool listens only while a client is idle; unheard, an error on a checked-out one exits the process.
    this.on('connect', (client) => client.on('error', () => undefined));
  }

  override connect(): Promise<PoolClient>;
  override connect(callback: ConnectCallback): void;
  override connect(callback?: ConnectCallback): Promise<PoolClient> | undefined {
    const checkedOut = this.checkOut();
    if (!callback) return checkedOut;
    checkedOut.then(
      (client) => callback(undefined, client, client.release),
      (err: unknown) => callback(err as Error, undefined, () => undefined),
    );
    return undefined;
  }

  private async checkOut(): Promise<PoolClient> {
    const client = await super.connect();
    const idleSince = this.idleSince.get(client);
    if (idleSince === undefined || performance.now() - idleSince < CHECK_AFTER_IDLE_MS)
      return client;
    // The rest of the idle connections most likely died with the one that failed: one timeout, not one each.
    if (idleSince > this.lastFailedCheck && (await answers(client))) return client;
    this.lastFailedCheck = performance.now();
    client.release(true);
    return this.checkOut();
  }
}

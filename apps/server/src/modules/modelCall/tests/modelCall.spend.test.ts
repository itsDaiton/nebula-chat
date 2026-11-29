import { PgDialect } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import {
  messageCost,
  operatorCostPerCall,
  operatorSpend,
  rawCallColumns,
} from '@server/modules/modelCall/modelCall.spend';

const render = (query: Parameters<PgDialect['sqlToQuery']>[0]) =>
  new PgDialect().sqlToQuery(query).sql;

const aliased = rawCallColumns('mc');

describe('rawCallColumns', () => {
  it('names the columns bare, or under an alias', () => {
    expect(render(sql`${rawCallColumns().costUsd}`)).toBe('cost_usd');
    expect(render(sql`${rawCallColumns('mc').ownKey}`)).toBe('mc.own_key');
  });
});

describe('operatorSpend', () => {
  it('sums the calls the Operator paid for, leaving Own-key calls out', () => {
    expect(render(operatorSpend())).toBe(
      '(sum("model_calls"."cost_usd") filter (where not "model_calls"."own_key"))::float8',
    );
  });

  it('reads the columns of a raw query by their alias', () => {
    expect(render(operatorSpend(aliased))).toBe(
      '(sum(mc.cost_usd) filter (where not mc.own_key))::float8',
    );
  });
});

describe('operatorCostPerCall', () => {
  it('averages the same calls', () => {
    expect(render(operatorCostPerCall(aliased))).toBe(
      '(avg(mc.cost_usd) filter (where not mc.own_key))::float8',
    );
  });
});

describe('messageCost', () => {
  it('sums every call that made the reply, Own-key included', () => {
    expect(render(messageCost())).toBe('sum("model_calls"."cost_usd")::float8');
  });
});

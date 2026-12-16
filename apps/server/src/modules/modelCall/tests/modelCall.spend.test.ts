import { PgDialect } from 'drizzle-orm/pg-core';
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

describe('operatorSpend', () => {
  it('leaves Own-key calls out', () => {
    expect(render(operatorSpend())).toContain('not "model_calls"."own_key"');
  });

  it('reads the columns of a raw query by their alias', () => {
    expect(render(operatorSpend(aliased))).toContain('not mc.own_key');
  });
});

describe('operatorCostPerCall', () => {
  it('leaves Own-key calls out', () => {
    expect(render(operatorCostPerCall(aliased))).toContain('not mc.own_key');
  });
});

describe('messageCost', () => {
  it('counts every call that made the reply, Own-key included', () => {
    expect(render(messageCost())).not.toContain('own_key');
  });
});

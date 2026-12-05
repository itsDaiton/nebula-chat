import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { captureLogger, captureSpans, eventLines, LEVEL } from '@nebula-chat/otel/testing';
import type { Logger } from '@nebula-chat/otel';
import { defineProcessor } from '@worker/jobs/defineProcessor';

const schema = z.object({ thingId: z.string(), traceparent: z.string().optional() });

const spans = captureSpans();
afterAll(() => spans.stop());

let log: ReturnType<typeof captureLogger>;
let ran: { thingId: string; logger: Logger }[];

type Options = Partial<{
  component: 'chat';
  carrier: (payload: z.output<typeof schema>) => { traceparent?: string | undefined };
  run: (payload: z.output<typeof schema>) => Promise<void>;
}>;

const processor = (options: Options = {}) =>
  defineProcessor<typeof schema, { logger: Logger }>({
    queue: 'things',
    label: 'Thing',
    schema,
    attributes: (payload) => ({ 'nebula.run.id': payload.thingId }),
    run: async (payload, { logger }) => {
      ran.push({ thingId: payload.thingId, logger });
    },
    ...options,
  })({ logger: log.logger });

beforeEach(() => {
  log = captureLogger();
  ran = [];
  spans.reset();
});

describe('defineProcessor', () => {
  it('runs the job with its payload and a logger bound to the job and its IDs', async () => {
    await processor()({ id: 'job-1', data: { thingId: 't-1' } });

    expect(ran.map((r) => r.thingId)).toEqual(['t-1']);
    ran[0]!.logger.info('hello');
    expect(log.lines.at(-1)).toMatchObject({
      'nebula.job.id': 'job-1',
      'nebula.run.id': 't-1',
    });
  });

  it('runs it in a consumer span named after the queue', async () => {
    await processor()({ id: 'job-1', data: { thingId: 't-1' } });

    expect(spans.spans().map((s) => s.name)).toEqual(['things process']);
  });

  it('continues the trace the payload carries', async () => {
    const traceparent = '00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01';

    await processor({ carrier: (payload) => payload })({
      id: 'job-1',
      data: { thingId: 't-1', traceparent },
    });

    expect(spans.spans()[0]!.spanContext().traceId).toBe('0af7651916cd43dd8448eb211c80319c');
  });

  it('logs and drops a payload that breaks the contract, with the error, and runs nothing', async () => {
    await processor()({ id: 'job-1', data: { nope: true } });

    expect(ran).toEqual([]);
    expect(spans.spans()).toEqual([]);
    expect(eventLines(log.lines, 'job.payload.rejected')).toMatchObject([
      {
        level: LEVEL.error,
        'nebula.job.id': 'job-1',
        'error.type': 'Validation',
        msg: 'Thing job dropped: its payload breaks the contract',
      },
    ]);
    expect(eventLines(log.lines, 'job.payload.rejected')[0]).toHaveProperty('err');
  });

  it('logs a rejection under the job’s component, or none', async () => {
    await processor({ component: 'chat' })({ id: 'a', data: {} });
    await processor()({ id: 'b', data: {} });

    const [withComponent, without] = eventLines(log.lines, 'job.payload.rejected');
    expect(withComponent).toMatchObject({ 'nebula.component': 'chat' });
    expect(without).not.toHaveProperty('nebula.component');
  });

  it('lets a failing job throw, so BullMQ retries it', async () => {
    const failing = processor({
      run: async () => {
        throw new Error('try again');
      },
    });

    await expect(failing({ id: 'job-1', data: { thingId: 't-1' } })).rejects.toThrow('try again');
  });
});

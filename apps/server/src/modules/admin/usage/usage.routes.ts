import type { FastifyPluginCallbackZodOpenApi } from 'fastify-zod-openapi';
import { errorEnvelopeSchema } from '@nebula-chat/errors';
import {
  usageAgentDetailQuerySchema,
  usageAgentDetailSchema,
  usageDetailQuerySchema,
  usageDetailSchema,
  usageRunSeriesQuerySchema,
  usageRunSeriesSchema,
  usageSeriesQuerySchema,
  usageSeriesSchema,
  usageTotalsQuerySchema,
  usageTotalsSchema,
} from '@server/modules/admin/usage/usage.validation';
import { usageService } from '@server/modules/admin/usage/usage.service';
import { jsonResponse } from '@server/utils/http/jsonResponse';

const usageRoutes: FastifyPluginCallbackZodOpenApi = (app, _options, done) => {
  app.get('/series', {
    schema: {
      description:
        'One value per UTC day (today included, zeros filled in) for each Model, for the last 7, 14, 30 or 90 days. `prompts` counts user Messages: a reply is attributed to its Session’s Model and a Message that started a Run counts once, in the `run` series. `tokens` and `spend` sum Model calls per Model that served them. Only the top 8 Models are listed; the rest are grouped as `other`.',
      summary: 'Get Model usage per day',
      tags: ['Admin'],
      operationId: 'getModelUsageSeries',
      querystring: usageSeriesQuerySchema,
      response: {
        200: jsonResponse('Per-day series per Model', usageSeriesSchema),
        400: jsonResponse('Invalid query', errorEnvelopeSchema),
      },
    },
    config: { access: 'admin' },
    handler: async (req) => usageService.getSeries(req.query),
  });

  app.get('/detail', {
    schema: {
      description:
        'One Model on one UTC day: averages per Model call, cache replays, completion rate and duration, with its Prompts trend over the range.',
      summary: 'Get one Model’s usage on a day',
      tags: ['Admin'],
      operationId: 'getModelUsageDetail',
      querystring: usageDetailQuerySchema,
      response: {
        200: jsonResponse('The Model’s day', usageDetailSchema),
        400: jsonResponse('Invalid query', errorEnvelopeSchema),
      },
    },
    config: { access: 'admin' },
    handler: async (req) => usageService.getDetail(req.query),
  });

  app.get('/runs/series', {
    schema: {
      description:
        'One value per UTC day (today included, zeros filled in) for the last 7, 14, 30 or 90 days: Runs started that day by outcome, and the estimated spend and tokens of the Model calls Steps made, per Agent. Runs still queued, running or waiting are not counted by outcome.',
      summary: 'Get Run usage per day',
      tags: ['Admin'],
      operationId: 'getRunUsageSeries',
      querystring: usageRunSeriesQuerySchema,
      response: {
        200: jsonResponse('Per-day Runs and Agent spend', usageRunSeriesSchema),
        400: jsonResponse('Invalid query', errorEnvelopeSchema),
      },
    },
    config: { access: 'admin' },
    handler: async (req) => usageService.getRunSeries(req.query),
  });

  app.get('/runs/detail', {
    schema: {
      description:
        'One Agent on one UTC day: averages per Model call, cache replays, completion rate and duration, with its Model calls per day over the range.',
      summary: 'Get one Agent’s usage on a day',
      tags: ['Admin'],
      operationId: 'getRunUsageAgentDetail',
      querystring: usageAgentDetailQuerySchema,
      response: {
        200: jsonResponse('The Agent’s day', usageAgentDetailSchema),
        400: jsonResponse('Invalid query', errorEnvelopeSchema),
      },
    },
    config: { access: 'admin' },
    handler: async (req) => usageService.getAgentDetail(req.query),
  });

  app.get('/totals', {
    schema: {
      description: 'Totals over the range with those of the period just before it, for deltas.',
      summary: 'Get Model usage totals',
      tags: ['Admin'],
      operationId: 'getModelUsageTotals',
      querystring: usageTotalsQuerySchema,
      response: {
        200: jsonResponse('Range totals', usageTotalsSchema),
        400: jsonResponse('Invalid query', errorEnvelopeSchema),
      },
    },
    config: { access: 'admin' },
    handler: async (req) => usageService.getTotals(req.query),
  });
  done();
};

export default usageRoutes;

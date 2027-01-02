import { z } from 'zod';
import { parametersSchema, REPLY_MODES, SESSION_TITLE_MAX_LENGTH } from '@nebula-chat/contracts';
import { paginationConfig } from '@server/config/pagination.config';
import { isoDateTimeSchema } from '@server/utils/time/isoDate';
import { pageSchema } from '@server/utils/query/pagination';
import { booleanQuery } from '@server/utils/query/boolean';
import { idParams } from '@server/utils/query/idParams';
import { cursorQuery, limitQuery } from '@server/utils/query/limit';
import { searchQuery } from '@server/utils/query/search';

const replyModeSchema = z
  .enum(REPLY_MODES)
  .describe(
    "The Session's Reply mode: `direct` for Direct replies or `run` for Runs (Registered users only); fixed at creation",
  );

const sessionTitleSchema = z.string().trim().min(1).max(SESSION_TITLE_MAX_LENGTH);

export const createSessionSchema = z.object({
  title: sessionTitleSchema,
  replyMode: replyModeSchema.default('direct'),
  mock: z
    .boolean()
    .default(false)
    .describe(
      'Start a Mock Session, whose replies come from a script and cost nothing; fixed at creation. Refused unless `GET /api/mock-session` says the caller may',
    ),
});

export const renameSessionSchema = z.object({
  title: sessionTitleSchema,
});

export const sessionIdParamsSchema = idParams('sessionId');

export const sessionResponseSchema = z
  .object({
    id: z.uuid(),
    title: z.string(),
    createdAt: isoDateTimeSchema,
    archived: z.boolean().describe('Whether the owner has archived this Session'),
    archivedAt: isoDateTimeSchema
      .nullable()
      .describe('When the owner archived it; null while active'),
    messageCount: z.number().int().describe('How many Messages the Session holds'),
    replyMode: replyModeSchema,
    mock: z.boolean().describe('Whether the Session was created as a Mock Session'),
    parameters: parametersSchema.meta({
      id: 'Parameters',
      description:
        "The Parameters the User set for the Session's Direct replies; one left out takes the Model's default",
    }),
  })
  .meta({ id: 'Session' });

const sessionSearchResultSchema = sessionResponseSchema
  .extend({
    snippet: z
      .string()
      .optional()
      .describe(
        'Text around the first match in one of the Session’s Messages, ellipsised where cut; absent when only the title matched',
      ),
  })
  .meta({ id: 'SessionSearchResult' });

const archivedQuerySchema = booleanQuery(false).describe(
  'Return only archived Sessions (`true`) instead of only active ones (default)',
);

export const sessionDetailResponseSchema = sessionResponseSchema
  .extend({
    activeStreamId: z
      .uuid()
      .nullable()
      .describe(
        'The reply still being produced for this Session, to re-attach to with `GET /api/streams/{streamId}`; null when none is in flight',
      ),
    activeRunId: z
      .uuid()
      .nullable()
      .describe(
        'The Run producing the reply `activeStreamId` names; null for a Direct reply and when none is in flight',
      ),
    waitingRun: z
      .object({
        id: z.uuid(),
        streamId: z
          .uuid()
          .nullable()
          .describe(
            'The stream the question was asked on; `POST /api/streams/{streamId}/cancel` cancels the Run',
          ),
        stepsCompleted: z.number().int().nonnegative(),
      })
      .nullable()
      .describe(
        'The Run waiting for the answer to its Clarifying question; the next Message sent to the Session answers it',
      ),
  })
  .meta({ id: 'SessionDetail' });

export const sessionSearchResultsSchema = z
  .array(sessionSearchResultSchema)
  .max(paginationConfig.maxLimit);

export const searchSessionsQuerySchema = z.object({
  q: searchQuery.describe('Search query to filter sessions by title or Message content'),
  archived: archivedQuerySchema,
});

export const listSessionsQuerySchema = z.object({
  limit: limitQuery('sessions'),
  cursor: cursorQuery('Pagination cursor for fetching the next page of sessions'),
  archived: archivedQuerySchema,
});

export const paginatedSessionsResponseSchema = pageSchema(
  'SessionPage',
  'sessions',
  sessionResponseSchema,
);

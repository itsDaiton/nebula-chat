import { z } from 'zod';
import { REPLY_MODES } from '@nebula-chat/contracts';

const mockScenarioSchema = z
  .object({
    id: z.string(),
    label: z.string().describe('The name people see, e.g. "Normal reply"'),
    replyMode: z.enum(REPLY_MODES).describe('The Reply mode the scenario plays in'),
    prompt: z.string().describe('The Message that plays it'),
  })
  .meta({ id: 'MockScenario' });

export const mockSessionOptionsSchema = z
  .object({
    allowed: z.boolean().describe('Whether the caller may start a Mock Session'),
    only: z
      .boolean()
      .describe('Whether every Session is a Mock Session, whatever it was created as'),
    scenarios: z
      .array(mockScenarioSchema)
      .max(100)
      .describe('The scripted replies; empty for a caller who may not start one'),
  })
  .meta({ id: 'MockSessionOptions' });

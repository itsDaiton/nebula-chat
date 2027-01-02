import type { Effort } from '@nebula-chat/contracts';
import { resources } from '@/resources';

const { parameters: text } = resources;

/** An effort by its level's name, or what leaving it unset comes to. */
export const effortLabel = (effort: Effort | undefined, defaultLevel: Effort) =>
  effort ? text.levels[effort] : text.unset(text.levels[defaultLevel]);

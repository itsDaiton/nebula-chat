import { briefSection } from '@worker/agentIo/briefSection';
import type { Brief } from '@worker/runs/brief';

export const orchestratorInput = (brief: Brief, message: string): string =>
  `${briefSection(brief)}\n\n# The user's message\n\n${message}`;

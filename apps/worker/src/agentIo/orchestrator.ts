import { briefSection } from '@worker/agentIo/briefSection';
import { userMessageSection } from '@worker/agentIo/userMessage';
import type { Brief } from '@worker/runs/brief';

export const orchestratorInput = (brief: Brief, message: string): string =>
  `${briefSection(brief)}\n\n${userMessageSection(message)}`;

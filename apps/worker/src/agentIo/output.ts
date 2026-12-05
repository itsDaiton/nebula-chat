import { briefSection } from '@worker/agentIo/briefSection';
import type { Brief } from '@worker/runs/brief';

export const outputInput = (brief: Brief, message: string, findings: string): string =>
  `${briefSection(brief)}\n\n# Findings\n\n${findings}\n\n# The user's message\n\n${message}`;

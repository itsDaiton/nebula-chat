import { formatJson } from '@/modules/inspector/utils/formatJson';

/** An Intake Agent's findings, one per line without their field names; anything that isn't a plain object falls back to JSON. */
export const formatBriefPart = (part: unknown) =>
  typeof part === 'object' && part !== null && !Array.isArray(part)
    ? Object.values(part).map(formatJson).join('\n')
    : formatJson(part);

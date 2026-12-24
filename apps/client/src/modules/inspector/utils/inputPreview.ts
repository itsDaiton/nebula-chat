import { formatJson } from '@/modules/inspector/utils/formatJson';

// The same for every Step of an Agent, or told beside the preview already.
const SETUP_FIELDS = new Set(['model', 'parameters', 'system', 'toolCallId']);

/** What a Step was asked, on one line, so a clipped look shows the request rather than its setup. */
export const inputPreview = (input: unknown) => {
  if (typeof input !== 'object' || input === null) return formatJson(input);
  const request = Object.entries(input).filter(([field]) => !SETUP_FIELDS.has(field));
  return JSON.stringify(Object.fromEntries(request));
};

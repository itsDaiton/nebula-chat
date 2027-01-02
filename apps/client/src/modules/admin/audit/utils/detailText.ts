import { formatTimestampFull } from '@/shared/utils/format/date';
import { orDash } from '@/shared/utils/format/dash';

const ISO_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/;

const isTime = (value: string) => ISO_TIME.test(value) && !Number.isNaN(Date.parse(value));

/** One value of an entry's detail as text, whatever the action put there: nothing is shortened or dropped. */
export const auditDetailText = (value: unknown) => {
  if (typeof value === 'object' && value !== null) return JSON.stringify(value, null, 2);
  if (typeof value === 'string' && isTime(value)) return formatTimestampFull(value);
  return orDash(value);
};

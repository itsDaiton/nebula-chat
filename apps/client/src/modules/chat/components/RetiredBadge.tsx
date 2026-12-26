import { resources } from '@/resources';

/** Plain faint text: a filled badge would be the brightest thing on a row that cannot be picked. */
export const RetiredBadge = () => (
  <span className="text-xs text-faint">{resources.chat.modelPicker.retired}</span>
);

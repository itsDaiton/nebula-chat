import { resources } from '@/resources';

const { guest, locked } = resources.chat.run;

/** Why the Run toggle is off; a Guest outranks a pending clarifying answer, which outranks the Session lock. */
export const runBlockedReason = ({
  isRegistered,
  isAnswering,
}: {
  isRegistered: boolean;
  isAnswering: boolean;
}) => {
  if (!isRegistered) return guest;
  return isAnswering ? resources.chat.clarify.answerHint : locked;
};

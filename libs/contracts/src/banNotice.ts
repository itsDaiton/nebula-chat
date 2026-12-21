// What better-auth's `BANNED_USER` error carries in its message: the auth lib writes it, the client reads the reason and end from it.
const NO_REASON = 'No reason';

const BAN_NOTICE = /Reason: ([\s\S]*)\. (?:The ban ends (\S+)\.|The ban has no end\.)$/;

export const formatBanNotice = (
  reason: string | null | undefined,
  banExpires: Date | null | undefined,
): string =>
  `You have been banned. Reason: ${reason ?? NO_REASON}. ${
    banExpires ? `The ban ends ${banExpires.toISOString()}.` : 'The ban has no end.'
  }`;

/** The reason ('' when the Admin gave none) and the ISO end (`null` for a ban with no end) a ban notice states. */
export const parseBanNotice = (message: string): { reason: string; until: string | null } => {
  const [, reason = '', until = null] = BAN_NOTICE.exec(message) ?? [];
  return { reason: reason === NO_REASON ? '' : reason, until };
};

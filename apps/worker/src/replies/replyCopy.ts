export const EMPTY_REPLY_MESSAGE = 'The assistant did not generate a response.';

export const agentReturnedNothing = (agentName: string): string =>
  `The ${agentName} Agent returned nothing.`;

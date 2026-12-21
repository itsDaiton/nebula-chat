export const EMPTY_REPLY_MESSAGE = 'The assistant did not generate a response.';

export const REPLY_DECLINED_MESSAGE =
  'The Model declined to answer this message. Rephrase it or choose another Model.';

export const agentReturnedNothing = (agentName: string): string =>
  `The ${agentName} Agent returned nothing.`;

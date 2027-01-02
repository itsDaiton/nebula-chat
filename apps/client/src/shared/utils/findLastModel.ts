/** The Model of the newest message that names one; a Session shows and reopens on the Model it last used. */
export const findLastModel = (messages: readonly { model?: string | null }[]) =>
  messages.findLast((message) => message.model)?.model ?? undefined;

const HEADING = "# The user's message\n\n";

/** The user's Message as an Agent is given it, always the last section. */
export const userMessageSection = (message: string): string => `${HEADING}${message}`;

/** The Message back out of an Agent's input; a mock script reads which scenario to play from it. */
export const userMessageIn = (input: string): string =>
  input.slice(input.indexOf(HEADING) + HEADING.length);

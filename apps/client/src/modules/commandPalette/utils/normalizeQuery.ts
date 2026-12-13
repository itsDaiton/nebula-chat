/** The palette's one way to read typed text: trimmed and case-folded. */
export const normalizeQuery = (query: string) => query.trim().toLowerCase();

export const paginationConfig = {
  defaultLimit: 10,
  maxLimit: 100,
  // A whole Session is one list, not pages; the query and the response share this bound.
  maxMessages: 10_000,
};

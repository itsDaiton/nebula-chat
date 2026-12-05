/** The catalog's options plus any chosen id it no longer lists, so a retired Model still filters, under its id. */
export const withRetiredChoices = (
  options: { value: string; label: string }[],
  chosen: string[],
) => [
  ...options,
  ...chosen
    .filter((id) => !options.some(({ value }) => value === id))
    .map((id) => ({ value: id, label: id })),
];

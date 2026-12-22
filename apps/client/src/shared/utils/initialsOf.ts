/** The first letters of a name's first and last words, upper-cased. */
export const initialsOf = (name: string): string => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const ends = words.length > 1 ? [...words.slice(0, 1), ...words.slice(-1)] : words;
  return ends.map((word) => word.charAt(0).toUpperCase()).join('');
};

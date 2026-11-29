/** `plural(n, 'entry', 'entries')`; the count itself stays the caller's to format. */
export const plural = (count: number, one: string, other: string) => (count === 1 ? one : other);

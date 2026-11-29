export const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

export const ratio = (part: number, whole: number) => (whole === 0 ? null : part / whole);

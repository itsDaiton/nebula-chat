/** The row a statement that always returns one gave back, such as an insert with `returning`. */
export const onlyRow = <T>([row]: readonly T[]): T => {
  if (row === undefined) throw new Error('Expected the statement to return a row');
  return row;
};

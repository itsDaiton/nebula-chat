import { NotFoundError } from '@nebula-chat/errors';

/** The row, or a 404 naming what was not found; another owner's row reads as absent, so it lands here too. */
export const orNotFound = <T>(row: T | null | undefined, entity: string, id?: string): T => {
  if (row === null || row === undefined) throw new NotFoundError(entity, id);
  return row;
};

import { z } from 'zod';

export const idParams = <K extends string>(key: K, description?: string) => {
  const id = description ? z.uuid().describe(description) : z.uuid();
  return z.object({ [key]: id } as { [P in K]: z.ZodUUID });
};

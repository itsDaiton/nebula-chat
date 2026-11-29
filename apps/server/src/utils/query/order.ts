import { z } from 'zod';

const ORDERS = ['asc', 'desc'] as const;

export const orderQuery = (description?: string) => {
  const order = z.enum(ORDERS).default('desc');
  return description ? order.describe(description) : order;
};

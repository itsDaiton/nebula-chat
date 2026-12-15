// ADR-0008 forbids a live database: a driverless Drizzle raises the rendered query as its error, which is read back here.
export const sqlOf = async (run: () => Promise<unknown>) => {
  const error = await run().then(
    () => undefined,
    (cause: unknown) => cause as Error,
  );
  return error?.message ?? '';
};

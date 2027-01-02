import type { FastifySerializerCompiler } from 'fastify/types/schema.js';
import { serializerCompiler } from 'fastify-zod-openapi';
import type { ZodType } from 'zod';

/** Compiles a route's response serializer on its first response: compiling every route's at boot took a third of a bundled cold start. */
export const lazySerializerCompiler: FastifySerializerCompiler<ZodType> = (route) => {
  let serialize: ReturnType<typeof serializerCompiler> | undefined;
  return (data) => {
    serialize ??= serializerCompiler(route);
    return serialize(data);
  };
};

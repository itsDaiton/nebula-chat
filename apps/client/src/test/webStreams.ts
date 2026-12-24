// @ts-expect-error -- the client's tsconfig leaves Node's types out; only Vitest loads this file.
import * as webStreams from 'node:stream/web';

// A vmForks context has jsdom's globals but not Node's stream classes, which msw reads as it loads.
for (const [name, value] of Object.entries<unknown>(webStreams)) {
  if (!(name in globalThis)) {
    Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  }
}

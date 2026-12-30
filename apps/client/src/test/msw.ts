import { setupServer } from 'msw/node';
import { ws } from 'msw/ws';
import { getGetModelCatalogMockHandler } from '@/libs/api/generated/models/models.msw';
import { API_ROUTE } from '@/test/api';
import { testCatalog } from '@/test/models';

// Handlers are registered per-test with `server.use(...)`; an unhandled request
// fails the test (see setup.ts) rather than silently hitting the network.
// Two defaults, which the root route asks for on every page: the catalog, and a Live channel that never says anything.
export const server = setupServer(
  getGetModelCatalogMockHandler(testCatalog),
  ws.link(API_ROUTE.live).addEventListener('connection', () => undefined),
);

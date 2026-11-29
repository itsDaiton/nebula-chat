// The Zod-validated env module parses at import time, so every value the server
// needs must exist before any module under test is loaded.
import { fillEnvPlaceholders } from '@server/env/placeholders';

fillEnvPlaceholders();
process.env['NODE_ENV'] ??= 'test';
// 'fatal' is the quietest level env.ts's Zod enum accepts; Pino's 'silent' fails env parsing before any test runs.
process.env['LOG_LEVEL'] ??= 'fatal';
// The shared operator secret gating /api/internal/* (32+ characters, as env.ts insists).
process.env['OPERATOR_TOKEN'] ??= 'test-operator-token-0123456789abcdef';

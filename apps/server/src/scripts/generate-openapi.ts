import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fillEnvPlaceholders } from '@server/env/placeholders';

// env.ts parses process.env on import, so the placeholders must be set before @server/app loads.
// No connection is opened (pg, Redis and the job queue are lazy), so placeholders suffice; a real var wins.
fillEnvPlaceholders();

const main = async (): Promise<void> => {
  const { buildApp } = await import('@server/app.js');
  const app = await buildApp();
  await app.ready();

  const spec = app.swagger({ yaml: true });
  const outputPath = resolve(process.cwd(), '../../openapi/openapi.yaml');
  writeFileSync(outputPath, spec);

  process.stdout.write(`OpenAPI spec written to ${outputPath}\n`);
  await app.close();
};

main().catch((err: unknown) => {
  process.stderr.write(`Error generating OpenAPI spec: ${String(err)}\n`);
  process.exit(1);
});

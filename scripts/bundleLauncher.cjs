'use strict';
// What Render starts: scripts/bundle-app.ts copies it beside the bundle as `<app>.js` (docs/adr/0045).
const { subscribe } = require('node:diagnostics_channel');
const { enableCompileCache, setSourceMapsSupport } = require('node:module');
const { basename, join, resolve } = require('node:path');

// Both apps open their port as the last step of the boot, so an open port means the bundle works.
let started = false;
subscribe('tracing:net.server.listen:asyncEnd', () => {
  started = true;
});

// Node prints an uncaught error only after the exit handlers, which is too late here.
let uncaught;
process.on('uncaughtExceptionMonitor', (error) => {
  uncaught = error;
});

process.on('exit', (code) => {
  if (started || code === 0) return;
  const plainBuild = resolve(__dirname, '..', basename(__filename));
  if (uncaught) console.error(uncaught);
  console.error(
    `The bundle failed to start (exit code ${code}); starting the plain build instead: ${plainBuild}`,
  );
  // Replaces this process: nothing of the bundle stays in memory, and signals and the exit code are the plain build's.
  process.execve(process.execPath, [process.execPath, ...process.execArgv, plainBuild]);
});

setSourceMapsSupport(true);
// A missing or stale cache only costs time: Node compiles the source instead.
enableCompileCache({ directory: join(__dirname, 'compile-cache'), portable: true });
require('./app.js').start();

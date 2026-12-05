import { createServer } from 'node:http';

// Render's free plan has no background workers: the worker is a web service, and the
// server's ping to /health on every enqueue is what wakes it (ADR-0013).
export const startHealthServer = async (port: number): Promise<() => Promise<void>> => {
  const health = createServer((req, res) => {
    if (req.method === 'GET' && req.url === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ status: 'ok', timestamp: new Date().toISOString() }));
      return;
    }
    res.writeHead(404).end();
  });
  await new Promise<void>((resolve) => health.listen(port, '0.0.0.0', resolve));
  return () => new Promise<void>((resolve) => health.close(() => resolve()));
};

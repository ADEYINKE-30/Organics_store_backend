import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import app from '../src/app.ts';

let server: ReturnType<typeof app.listen> | undefined;
let baseUrl = '';

before(async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise<void>((resolve, reject) => {
    server?.once('error', reject);
    server?.once('listening', resolve);
  });

  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new Error('Test server did not bind to a TCP port.');
  }

  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  const currentServer = server;
  if (!currentServer) {
    return;
  }

  await new Promise<void>((resolve, reject) => {
    currentServer.close((error) => error ? reject(error) : resolve());
  });
});

test('health endpoint reports an unavailable database as unhealthy', async () => {
  const response = await fetch(`${baseUrl}/api/health`);

  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), {
    status: 'unavailable',
    database: 'disconnected',
  });
});

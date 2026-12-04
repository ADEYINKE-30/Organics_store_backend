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
  if (!currentServer) return;

  await new Promise<void>((resolve, reject) => {
    currentServer.close((error) => error ? reject(error) : resolve());
  });
});

test('product creation requires an admin token', async () => {
  const response = await fetch(`${baseUrl}/api/products`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({}),
  });

  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), {
    error: 'Authentication is required.',
  });
});

test('admin login requires both email and password', async () => {
  const response = await fetch(`${baseUrl}/api/admin/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'admin@example.com' }),
  });

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), {
    error: 'Email and password are required.',
  });
});

test('customer registration rejects invalid credentials before database access', async () => {
  const response = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name: 'Customer', email: 'customer@example.com', password: 'short' }),
  });

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), {
    error: 'Provide a name, valid email, and password between 12 and 128 characters.',
  });
});

test('customer account, orders, and admin data require authentication', async () => {
  const requests = [
    fetch(`${baseUrl}/api/account`),
    fetch(`${baseUrl}/api/orders`),
    fetch(`${baseUrl}/api/admin/orders`),
    fetch(`${baseUrl}/api/admin/users`),
    fetch(`${baseUrl}/api/account/wishlist/product-id`, { method: 'DELETE' }),
  ];
  const responses = await Promise.all(requests);

  for (const response of responses) {
    assert.equal(response.status, 401);
    assert.deepEqual(await response.json(), {
      error: 'Authentication is required.',
    });
  }
});

test('CORS allows the deployed frontend origin', async () => {
  const response = await fetch(`${baseUrl}/api/products`, {
    method: 'OPTIONS',
    headers: {
      Origin: 'https://organicsapp.netlify.app',
      'Access-Control-Request-Method': 'GET',
    },
  });

  assert.equal(response.headers.get('access-control-allow-origin'), 'https://organicsapp.netlify.app');
});

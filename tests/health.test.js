import test from 'node:test';
import assert from 'node:assert';
import { app } from '../src/app.js';

test('health endpoint returns 200', async (t) => {
  // Start server on random port (0) for testing
  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const port = server.address().port;

  try {
    const response = await fetch(`http://localhost:${port}/api/health`);
    assert.strictEqual(response.status, 200);
    const data = await response.json();
    assert.strictEqual(data.name, 'dawn-night-shift');
    assert.strictEqual(response.headers.get('x-powered-by'), null);
  } finally {
    // Properly shutdown the server
    await new Promise((resolve) => server.close(resolve));
  }
});

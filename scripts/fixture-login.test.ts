import assert from 'node:assert/strict';
import test from 'node:test';
import { randomUUID } from 'node:crypto';
import { setFixtureLogin, fixtureLoginHeader } from '../cypress/support/fixture-login';

// Cypress runs support and feature files as separate bundles with one shared public configuration.
function publicConfiguration() {
  const config = new Map<string, unknown>();
  return (key: string, ...values: unknown[]) => {
    if (values.length) config.set(key, values[0]);
    return config.get(key);
  };
}

test('limits the active login to same-origin protected fixture writes and clears on restore', (t) => {
  Object.defineProperty(globalThis, 'Cypress', { configurable: true, value: { expose: publicConfiguration() } });
  t.after(() => {
    Reflect.deleteProperty(globalThis, 'Cypress');
  });
  const base = 'http://localhost';
  const path = '/opal-user-service/resource';
  const value = randomUUID();
  setFixtureLogin(value);
  for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) assert.ok(fixtureLoginHeader(base, path, method) === value);
  assert.equal(fixtureLoginHeader(base, path, 'GET'), undefined);
  assert.equal(fixtureLoginHeader(base, path + '-other', 'GET'), undefined);
  assert.equal(fixtureLoginHeader(base, '/opal-user-service-other/resource', 'POST'), undefined);
  assert.equal(fixtureLoginHeader(base, 'https://example.invalid' + path, 'POST'), undefined);
  setFixtureLogin(randomUUID());
  assert.ok(fixtureLoginHeader(base, path, 'DELETE') !== value);
  setFixtureLogin(undefined);
  assert.equal(fixtureLoginHeader(base, path, 'DELETE'), undefined);
});

test('attaches only the validated actor to bodyless cleanup, including after restore and logout', async (t) => {
  type Request = { url: string; method: string; headers?: Record<string, string> };
  type Overwrite = (original: (options: Request) => Request, options: Request) => Request;
  let overwrite: Overwrite;
  Object.defineProperty(globalThis, 'Cypress', {
    configurable: true,
    value: {
      expose: publicConfiguration(),
      config: () => 'https://app.example.test',
      Commands: {
        overwrite: (name: string, handler: Overwrite) => {
          if (name === 'request') overwrite = handler;
        },
      },
    },
  });
  t.after(() => {
    Reflect.deleteProperty(globalThis, 'Cypress');
  });
  // Force the request overwrite to load a separate copy from the login action above.
  const fixturePath = require.resolve('../cypress/support/fixture-login');
  delete require.cache[fixturePath];
  assert.notEqual(require(fixturePath).setFixtureLogin, setFixtureLogin);
  const { registerRequestDigestCommand } = await import('../cypress/support/commands');
  registerRequestDigestCommand();
  const cleanup = { method: 'DELETE', url: '/opal-fines-service/resource/1', headers: { 'If-Match': '"2"' } };
  const send = (request = cleanup) => overwrite((input) => input, request).headers;
  const first = randomUUID();
  setFixtureLogin(first);
  assert.ok(send()?.['X-Opal-Login'] === first);
  assert.equal(send()?.['If-Match'], '"2"');
  assert.equal(send({ ...cleanup, url: 'https://other.example.test' + cleanup.url })?.['X-Opal-Login'], undefined);
  const next = randomUUID();
  setFixtureLogin(next);
  assert.ok(send()?.['X-Opal-Login'] === next);
  setFixtureLogin(undefined);
  assert.equal(send()?.['X-Opal-Login'], undefined);
  setFixtureLogin([next, first]);
  assert.equal(send()?.['X-Opal-Login'], undefined);
});

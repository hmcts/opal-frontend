const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { cp, mkdtemp, readFile, rm, writeFile } = require('node:fs/promises');
const { createServer, get } = require('node:http');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');
const { createInterface } = require('node:readline');
const { text } = require('node:stream/consumers');
const { test } = require('node:test');
const { createDocument } = require('domino-ext');

const repo = resolve(__dirname, '..');
const scriptUrl = 'https://example.dynatrace.com/agent.js';
const prerenderMarker = 'ng-server-context="ssg"';

// Angular resolves relative HTTP calls against Host. Keep those separate from document requests on the socket.
async function observeRequests(t) {
  const outboundPaths = [];
  const listener = createServer((req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname;
    outboundPaths.push(path);
    if (path === '/sso/authenticated') {
      res.writeHead(401, { 'Content-Type': 'application/json' }).end('false');
    } else if (path === '/api/user-state') {
      res.writeHead(401, { 'Content-Type': 'text/plain' }).end('Unauthorized');
    } else {
      res.writeHead(404).end();
    }
  });
  listener.listen(0, 'localhost');
  await once(listener, 'listening');
  t.after(() => listener[Symbol.asyncDispose]());

  const host = `localhost:${listener.address().port}`;
  const control = await fetch(`http://${host}/sso/authenticated`, { signal: t.signal });
  assert.equal(control.status, 401);
  assert.equal(await control.json(), false);
  assert.deepEqual(outboundPaths, ['/sso/authenticated']);
  outboundPaths.length = 0;
  return { host, outboundPaths };
}

async function startServer(t, { dynatrace = false, prerendered = false } = {}) {
  const { host, outboundPaths } = await observeRequests(t);
  const directory = await mkdtemp(join(tmpdir(), 'opal-ssr-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const socketPath = join(directory, 'http.sock');
  if (prerendered) {
    const browser = 'dist/opal-frontend/browser';
    const fixture = join(directory, browser);
    await cp(join(repo, browser), fixture, { recursive: true });
    const index = join(fixture, 'index.html');
    const template = await readFile(index, 'utf8');
    await writeFile(join(fixture, 'index.original.html'), template);
    await writeFile(index, template.replace('<app-root>', `<app-root ${prerenderMarker}>`));
    await cp(index, join(fixture, 'fines', 'dashboard', 'accounts', 'index.html'));
  }

  const server = spawn(process.execPath, [join(repo, 'dist/opal-frontend/server/main.js')], {
    cwd: prerendered ? directory : repo,
    env: {
      ...process.env,
      NODE_ENV: 'production',
      NODE_CONFIG_DIR: join(repo, 'config'),
      LOG_LEVEL: 'INFO',
      PORT: socketPath,
      FEATURES_REDIS_ENABLED: 'false',
      FEATURES_SSO_ENABLED: 'false',
      FEATURES_LAUNCH_DARKLY_ENABLED: 'false',
      FEATURES_APP_INSIGHTS_ENABLED: 'false',
      DYNATRACE_ENABLED: String(dynatrace),
      DYNATRACE_SCRIPT_URL: scriptUrl,
    },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const closed = once(server, 'close');
  t.after(async () => {
    server.kill();
    await closed;
  });
  const output = createInterface({ input: server.stdout, signal: t.signal });
  for await (const line of output) {
    if (line.includes('Server listening on')) {
      return { request, outboundPaths };
    }
  }
  assert.fail('SSR server did not start. Run corepack yarn build:ssr before this test.');

  async function request(path) {
    const req = get({ socketPath, path, headers: { Host: host }, signal: t.signal });
    const [response] = await once(req, 'response');
    return { statusCode: response.statusCode, headers: response.headers, body: await text(response) };
  }
}

function assertShell({ statusCode, body: html }) {
  assert.equal(statusCode, 200);
  assert.match(html, /id="main-content"/);
  assert.doesNotMatch(html, /<opal-lib-moj-primary-navigation\b/);
  assert.doesNotMatch(html, /"business_unit_users"|"securityToken"|"permissions"|"user_id"/);
  assert.ok(!html.includes(scriptUrl));
  const document = createDocument(html);
  const state = JSON.parse(document.querySelector('script[id$="-state"]').textContent);
  assert.equal(state.serverTransferState.userStateDomain, 'fines');
  const outlet = document.querySelector('#main-content router-outlet');
  assert.ok(outlet);
  assert.equal(outlet.nextElementSibling, null);
}

test('renders the shell without session or resolver requests', { timeout: 30_000 }, async (t) => {
  const { request, outboundPaths } = await startServer(t);
  const deepLink = '/fines/draft/create-and-manage/tabs';
  const dashboard = '/fines/dashboard/accounts';
  for (const path of [
    '/',
    '/dashboard',
    dashboard,
    deepLink,
    deepLink,
    '/sign-in',
    '/account-created',
    '/access-denied',
    '/no-such-page',
  ]) {
    const response = await request(path);
    assert.deepEqual(outboundPaths, [], path);
    assertShell(response);
  }

  const responses = await Promise.all([request(dashboard), request(deepLink)]);
  assert.deepEqual(outboundPaths, []);
  responses.forEach(assertShell);
});

test('renders the public error headings on direct requests', { timeout: 15_000 }, async (t) => {
  const { request, outboundPaths } = await startServer(t);
  for (const [path, heading] of [
    ['/error/concurrency-failure', 'Sorry, there is a problem'],
    ['/error/permission-denied', 'You do not have permission for this'],
    ['/error/internal-server', 'Sorry, there is a problem with the service'],
  ]) {
    const { statusCode, body } = await request(path);
    assert.equal(statusCode, 200);
    assert.equal(createDocument(body).querySelector('#main-content h1').textContent, heading);
  }
  assert.deepEqual(outboundPaths, []);
});

test('Express still handles health and missing sessions', { timeout: 15_000 }, async (t) => {
  const { request } = await startServer(t);
  const health = await request('/health');
  assert.equal(health.statusCode, 200);
  assert.equal(JSON.parse(health.body).status, 'UP');

  const auth = await request('/sso/authenticated');
  assert.equal(auth.statusCode, 401);
  assert.equal(auth.body, 'false');
  assert.equal(auth.headers['cache-control'], 'no-store, must-revalidate');
});

for (const prerendered of [false, true]) {
  test(`renders one Dynatrace script when enabled (prerendered: ${prerendered})`, { timeout: 15_000 }, async (t) => {
    const { request, outboundPaths } = await startServer(t, { dynatrace: true, prerendered });
    const { statusCode, body } = await request('/');
    assert.equal(statusCode, 200);
    assert.deepEqual(outboundPaths, []);
    assert.ok(!body.includes(prerenderMarker));
    const scripts = createDocument(body).querySelectorAll(`script[src="${scriptUrl}"]`);
    assert.equal(scripts.length, 1);
    assert.equal(scripts[0].parentElement.localName, 'head');
    assert.ok(scripts[0].hasAttribute('async'));
    assert.equal(scripts[0].getAttribute('crossorigin'), 'anonymous');
  });
}

test(
  'renders the shell with runtime state despite prerendered files and Dynatrace off',
  { timeout: 15_000 },
  async (t) => {
    const { request, outboundPaths } = await startServer(t, { prerendered: true });
    const root = await request('/');
    assert.ok(!root.body.includes(prerenderMarker));
    assertShell(root);
    assert.deepEqual(outboundPaths, []);

    // Use a trailing slash to avoid Express redirecting the fixture directory.
    const deepLink = await request('/fines/dashboard/accounts/');
    assert.ok(!deepLink.body.includes(prerenderMarker));
    assertShell(deepLink);
    assert.deepEqual(outboundPaths, []);
  },
);

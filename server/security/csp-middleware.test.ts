import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Request, RequestHandler, Response } from 'express';
import { createCspMiddleware } from './csp-middleware';

async function requestHeaders(middleware: RequestHandler) {
  const headers = new Map<string, string>();
  const response = {
    locals: {},
    setHeader: (name: string, value: string) => headers.set(name.toLowerCase(), value),
    removeHeader: (name: string) => headers.delete(name.toLowerCase()),
  } as unknown as Response;
  const request = { method: 'GET', url: '/', headers: {} } as Request;
  await new Promise<void>((resolve, reject) => {
    Promise.resolve(middleware(request, response, (error?: unknown) => (error ? reject(error) : resolve()))).catch(
      reject,
    );
  });
  const directives = new Map(
    headers
      .get('content-security-policy')
      ?.split(';')
      .map((directive) => {
        const [name, ...sources] = directive.trim().split(/\s+/);
        return [name, sources] as const;
      }),
  );
  return { directives, nonce: response.locals['cspNonce'] as string | undefined };
}

test('switches between complete CSPs on subsequent requests without restarting the middleware', async () => {
  let releaseEnabled = false;
  const middleware = await createCspMiddleware(false, true, async () => releaseEnabled);
  let previousNonce: string | undefined;

  for (const enabled of [false, true, false, true]) {
    releaseEnabled = enabled;
    const { directives, nonce } = await requestHeaders(middleware);
    if (enabled) {
      assert.ok(nonce);
      assert.notEqual(nonce, previousNonce);
      previousNonce = nonce;
      assert.deepEqual(directives.get('style-src'), ["'self'", `'nonce-${nonce}'`]);
      assert.deepEqual(directives.get('style-src-attr'), ["'none'"]);
      assert.deepEqual(directives.get('script-src-attr'), ["'none'"]);
      assert.ok(!directives.get('connect-src')?.includes('*.azure.com'));
    } else {
      assert.equal(nonce, undefined);
      assert.deepEqual(directives.get('style-src'), ["'self'", "'unsafe-inline'"]);
      assert.deepEqual(directives.get('script-src-attr'), ["'unsafe-inline'"]);
      assert.equal(directives.has('style-src-attr'), false);
      assert.ok(directives.get('connect-src')?.includes('*.azure.com'));
    }
  }
});

test('does not evaluate the release flag or install CSP when Helmet is disabled', async () => {
  let evaluations = 0;
  const middleware = await createCspMiddleware(false, false, () => {
    evaluations++;
    return true;
  });
  const { directives, nonce } = await requestHeaders(middleware);
  assert.equal(evaluations, 0);
  assert.equal(directives.size, 0);
  assert.equal(nonce, undefined);
});

test('forwards evaluation failures to the Express error handler', async () => {
  const failure = new Error('Flag evaluation failed');
  const middleware = await createCspMiddleware(false, true, () => Promise.reject(failure));
  await assert.rejects(requestHeaders(middleware), failure);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { LDContext, LDOptions } from '@launchdarkly/node-server-sdk';
import { RELEASE_1A_1_3_FEATURE_FLAG } from '../../src/app/flows/fines/constants/release-feature-flags.constant';
import { createCspFeatureFlag } from './csp-feature-flag';
import { createCspMiddleware } from './csp-middleware';
import type { Request, Response } from 'express';

function createClient(initialization = Promise.resolve()) {
  let value: unknown = false;
  let failure: Error | undefined;
  let initializations = 0;
  let closes = 0;
  let clientOptions: LDOptions | undefined;
  const evaluations: { key: string; context: LDContext; fallback: boolean }[] = [];
  const client = {
    waitForInitialization: async (options: { timeout: number }) => {
      assert.equal(options.timeout, 5);
      await initialization;
    },
    variation: async (key: string, context: LDContext, fallback: boolean) => {
      evaluations.push({ key, context, fallback });
      if (failure) {
        throw failure;
      }
      return value;
    },
    close: () => {
      closes++;
    },
  };
  const initialize = (_key: string, options: LDOptions) => {
    initializations++;
    clientOptions = options;
    return client;
  };
  return {
    initialize,
    evaluations,
    setValue: (next: unknown) => {
      value = next;
    },
    failEvaluations: () => {
      failure = new Error('Evaluation failed');
    },
    get initializations() {
      return initializations;
    },
    get closes() {
      return closes;
    },
    get options() {
      return clientOptions;
    },
  };
}

test('uses a single streaming client and evaluates the current release flag for every response', async () => {
  const client = createClient();
  const flag = createCspFeatureFlag({ enabled: true, sdkKey: 'test-sdk-key' }, client.initialize);

  for (const enabled of [false, true, false]) {
    client.setValue(enabled);
    assert.equal(await flag.isStrictEnabled(), enabled);
  }
  assert.equal(client.initializations, 1);
  assert.equal(client.options?.stream, true);
  assert.ok(client.evaluations.every(({ key, fallback }) => key === RELEASE_1A_1_3_FEATURE_FLAG && fallback === false));
  assert.deepEqual(client.evaluations[0].context, { kind: 'user', key: 'opal-frontend-csp', anonymous: true });

  flag.close();
  flag.close();
  assert.equal(client.closes, 1);
  assert.equal(await flag.isStrictEnabled(), false);
  assert.equal(client.evaluations.length, 3);
});

for (const enabled of [false, true]) {
  test(`respects an explicit local release override of ${enabled} without connecting to LaunchDarkly`, async () => {
    const client = createClient();
    const flag = createCspFeatureFlag(
      { enabled: true, sdkKey: 'test-sdk-key', overrideValue: enabled },
      client.initialize,
    );
    assert.equal(await flag.isStrictEnabled(), enabled);
    assert.equal(client.initializations, 0);
    flag.close();
  });
}

test('uses legacy CSP without creating a client when LaunchDarkly is disabled or the server key is missing', async () => {
  for (const configuration of [{ enabled: false, sdkKey: 'test-sdk-key' }, { enabled: true }]) {
    const client = createClient();
    const flag = createCspFeatureFlag(configuration, client.initialize);
    assert.equal(await flag.isStrictEnabled(), false);
    assert.equal(client.initializations, 0);
  }
});

test('keeps evaluating new flag data if initial SDK initialization fails', async () => {
  const client = createClient(Promise.reject(new Error('Initialization failed')));
  const flag = createCspFeatureFlag({ enabled: true, sdkKey: 'test-sdk-key' }, client.initialize);
  await flag.ready;
  assert.equal(await flag.isStrictEnabled(), false);
  client.setValue(true);
  assert.equal(await flag.isStrictEnabled(), true);
  flag.close();
});

test('uses legacy CSP for failed or non-boolean flag evaluations', async () => {
  const client = createClient();
  const flag = createCspFeatureFlag({ enabled: true, sdkKey: 'test-sdk-key' }, client.initialize);
  for (const value of [undefined, null, 'true', 1]) {
    client.setValue(value);
    assert.equal(await flag.isStrictEnabled(), false);
  }
  client.failEvaluations();
  assert.equal(await flag.isStrictEnabled(), false);
  flag.close();
});

test('uses legacy CSP if creating the SDK client throws', async () => {
  const flag = createCspFeatureFlag({ enabled: true, sdkKey: 'test-sdk-key' }, () => {
    throw new Error('Unable to create client');
  });
  assert.equal(await flag.isStrictEnabled(), false);
});

test('changes the actual CSP header when the streamed release value changes', async () => {
  const client = createClient();
  const flag = createCspFeatureFlag({ enabled: true, sdkKey: 'test-sdk-key' }, client.initialize);
  const middleware = await createCspMiddleware(false, true, () => flag.isStrictEnabled());

  for (const enabled of [false, true, false]) {
    client.setValue(enabled);
    const headers = new Map<string, string>();
    const response = {
      locals: {},
      setHeader: (name: string, value: string) => headers.set(name.toLowerCase(), value),
      removeHeader: (name: string) => headers.delete(name.toLowerCase()),
    } as unknown as Response;
    await new Promise<void>((resolve, reject) => {
      Promise.resolve(
        middleware({ method: 'GET', url: '/', headers: {} } as Request, response, (error?: unknown) =>
          error ? reject(error) : resolve(),
        ),
      ).catch(reject);
    });
    const policy = headers.get('content-security-policy') ?? '';
    if (enabled) {
      assert.ok(response.locals['cspNonce']);
      assert.ok(policy.includes(`style-src 'self' 'nonce-${response.locals['cspNonce']}'`));
      assert.ok(policy.includes("style-src-attr 'none'"));
    } else {
      assert.equal(response.locals['cspNonce'], undefined);
      assert.ok(policy.includes("style-src 'self' 'unsafe-inline'"));
      assert.ok(policy.includes("script-src-attr 'unsafe-inline'"));
    }
  }
  flag.close();
});

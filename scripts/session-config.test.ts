import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import test from 'node:test';

// node-config loads its environment once. Give each startup an isolated process.
function startup(sso: boolean, redis: boolean, redisConnection?: string) {
  const result = spawnSync(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      `
      const setup = await import('./server-setup.ts');
      const { getRoutesConfig, configureSession, configureCsrf, configureApiProxyRoutes } = setup.default ?? setup;
      const { Routes } = await import('@hmcts/opal-frontend-common-node/routes');
      const settings = (await import('config')).default;
      const app = (await import('express')).default();
      configureSession(app);
      configureCsrf(app);
      const config = getRoutesConfig();
      configureApiProxyRoutes(app, config.proxyConfiguration);
      const ssoEnabled = settings.get('features.sso.enabled');
      new Routes().enableFor({
        ...config,
        app,
        ssoEnabled,
        expiryConfiguration: config.sessionExpiryConfiguration,
        opalUserServiceConfig: config.opalUserServiceConfiguration,
        ssoConfiguration: {
          login: '/sso/login',
          loginCallback: '/sso/login-callback',
          logout: '/sso/logout',
          logoutCallback: '/sso/logout-callback',
          authenticated: '/sso/authenticated',
        },
        sessionConfiguration: { sessionExpiryUrl: '/session/expiry' },
      });
      // No request or provider communication is needed for this startup contract.
      app.locals.redisClient?.destroy();
      if ('renewal' in config.routesConfiguration) {
        process.stdout.write('unexpected-renewal-config');
      } else {
        process.stdout.write(ssoEnabled ? config.routesConfiguration.frontendHostname : 'stub');
      }
      `,
    ],
    {
      encoding: 'utf8',
      env: {
        ...process.env,
        NODE_ENV: 'production',
        FRONTEND_HOSTNAME: 'https://frontend.example.test:8443',
        FEATURES_SSO_ENABLED: String(sso),
        FEATURES_REDIS_ENABLED: String(redis),
        REDIS_CONNECTION_STRING: redisConnection ?? 'redis://127.0.0.1:1',
        FRONTEND_COOKIE_SECRET: randomUUID(),
        FRONTEND_SESSION_SECRET: randomUUID(),
        AZURE_AD_CLIENT_ID: randomUUID(),
        AZURE_AD_CLIENT_SECRET: randomUUID(),
        AZURE_AD_TENANT_ID: randomUUID(),
        LOG_LEVEL: 'OFF',
      },
    },
  );
  if (result.error) throw result.error;
  if (result.status !== 0) {
    if (
      result.stderr.includes('SSO requires Redis session storage') ||
      result.stderr.includes('Invalid Redis session configuration')
    )
      return 'missing Redis';
    throw new Error('Unexpected route startup failure');
  }
  return result.stdout.trim().split(/\s+/).at(-1);
}

test('stub sign-in skips renewal with or without Redis', () => {
  assert.equal(startup(false, false), 'stub');
  assert.equal(startup(false, true), 'stub');
});

test('SSO starts with the configured frontend URL and Redis without a separate renewal setting', () => {
  assert.equal(startup(true, true), 'https://frontend.example.test:8443');
});

test('SSO refuses to start when Redis is disabled or its connection is blank', () => {
  assert.equal(startup(true, false), 'missing Redis');
  assert.equal(startup(true, true, '   '), 'missing Redis');
});

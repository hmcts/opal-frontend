import 'zone.js/node';
import '@angular/compiler';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { Component } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideServerRendering } from '@angular/platform-server';

@Component({
  selector: 'app-root',
  template: '<p>Rendered by Angular</p>',
  styles: ':host { display: block; }',
})
class SsrFixture {}

test('serves both HTML entry points with fresh matching CSP and style nonces and no-store', async (t) => {
  t.mock.property(process, 'env', {
    ...process.env,
    NODE_ENV: 'production',
    FEATURES_HELMET_ENABLED: 'true',
    FEATURE_FLAGS_OVERRIDE: 'true',
    RELEASE_1A_1_3_ENABLED: 'true',
    FEATURES_LAUNCH_DARKLY_ENABLED: 'false',
    FEATURES_REDIS_ENABLED: 'false',
    FEATURES_SSO_ENABLED: 'false',
    FEATURES_APP_INSIGHTS_ENABLED: 'false',
  });

  const { createApp } = await import('../app');
  const distFolder = await mkdtemp(join(tmpdir(), 'opal-csp-'));
  t.after(() => rm(distFolder, { recursive: true, force: true }));
  const indexHtmlDocument = '<!doctype html><html><head></head><body><app-root></app-root></body></html>';
  // A real static index lets the test detect if middleware serves it ahead of SSR.
  await writeFile(join(distFolder, 'index.html'), indexHtmlDocument);

  const { server, closeSecurityHeaders } = await createApp({
    distFolder,
    indexHtmlDocument,
    bootstrap: (context) => bootstrapApplication(SsrFixture, { providers: [provideServerRendering()] }, context),
  });
  t.after(closeSecurityHeaders);
  const listener = server.listen(0, 'localhost');
  await once(listener, 'listening');
  t.after(() => listener[Symbol.asyncDispose]());
  const address = listener.address();
  assert.ok(address && typeof address === 'object');

  const nonces = new Set<string>();
  for (const path of ['/', '/index.html', '/', '/index.html']) {
    const response = await fetch(`http://localhost:${address.port}${path}`, {
      redirect: 'manual',
      signal: AbortSignal.timeout(5000),
    });
    const html = await response.text();
    assert.equal(response.status, 200, path);
    assert.equal(response.headers.get('cache-control'), 'no-store', path);
    assert.ok(html.includes('Rendered by Angular'), `${path} must be rendered by Angular`);

    const styleSource = response.headers
      .get('content-security-policy')
      ?.split(';')
      .find((directive) => directive.trimStart().startsWith('style-src '));
    const nonce = styleSource?.match(/\s'nonce-([^'\s]+)'(?=\s|$)/)?.[1];
    assert.ok(nonce, `${path} must advertise a style nonce in its CSP`);
    assert.ok(!nonces.has(nonce), `${path} must receive a fresh nonce`);
    nonces.add(nonce);

    assert.equal(html.match(/<app-root\b[^>]*\sngcspnonce="([^"]+)"/i)?.[1], nonce, path);
    const styles = [...html.matchAll(/<style\b([^>]*)>/gi)];
    assert.ok(styles.length, `${path} must contain rendered styles`);
    for (const [, attributes] of styles) {
      assert.equal(attributes.match(/\snonce="([^"]+)"/i)?.[1], nonce, path);
    }
  }
});

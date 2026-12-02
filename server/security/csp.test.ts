import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createSsrDocument, isHtmlDocumentPath } from './csp';

const template = '<html><body><app-root id="app"></app-root></body></html>';

test('supplies each response nonce without modifying the cached template', () => {
  const first = createSsrDocument(template, 'first-response');
  const second = createSsrDocument(template, 'second-response');
  assert.match(first, /<app-root ngCspNonce="first-response" id="app">/);
  assert.match(second, /<app-root ngCspNonce="second-response" id="app">/);
  assert.doesNotMatch(second, /first-response/);
  assert.doesNotMatch(template, /ngCspNonce/);
});

test('preserves the template when security headers are disabled', () => {
  assert.equal(createSsrDocument(template, undefined), template);
});

test('fails if a nonce cannot be supplied to the Angular root', () => {
  assert.throws(() => createSsrDocument('<app-root-other></app-root-other>', 'response'), /app-root element/);
});

test('routes direct and URL-encoded HTML paths through SSR', () => {
  for (const path of ['/index.html', '/INDEX.HTML', '/index%2ehtml', '/assets%2findex.html']) {
    assert.equal(isHtmlDocumentPath(path), true, path);
  }
  for (const path of ['/main.js', '/styles.css', '/assets/image.png', '/malformed%path']) {
    assert.equal(isHtmlDocumentPath(path), false, path);
  }
});

test('routes HTML paths with encoded separators and dot segments through SSR', () => {
  for (const path of ['/index.html%2f.', '/index.html/.', '/index.html//.', '/assets%2f..%2findex%2ehtml%2f%2e']) {
    assert.equal(isHtmlDocumentPath(path), true, path);
  }
  assert.equal(isHtmlDocumentPath('/assets/main.js%2f.'), false);
  assert.equal(isHtmlDocumentPath('/assets/../styles.css'), false);
});

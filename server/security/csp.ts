import { normalize } from 'node:path';

/** Supplies the request nonce to Angular during SSR and subsequent browser rendering. */
export function createSsrDocument(template: string, nonce: string | undefined): string {
  if (!nonce) {
    return template;
  }

  const rootElement = /<app-root(?=[\s>])/;
  if (!rootElement.test(template)) {
    throw new Error('SSR template must contain an app-root element.');
  }

  return template.replace(rootElement, `<app-root ngCspNonce="${nonce}"`);
}

/** Static HTML would bypass response-specific nonce injection. */
export function isHtmlDocumentPath(path: string): boolean {
  try {
    return normalize(decodeURIComponent(path)).toLowerCase().endsWith('.html');
  } catch {
    // Let the static middleware handle malformed URL encodings.
    return false;
  }
}

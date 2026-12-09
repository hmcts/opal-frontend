import 'zone.js/node';
import '@angular/compiler';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Component, CSP_NONCE } from '@angular/core';
import {
  bootstrapApplication,
  provideClientHydration,
  withEventReplay,
  withNoHttpTransferCache,
} from '@angular/platform-browser';
import { provideServerRendering } from '@angular/platform-server';
import { CommonEngine } from '@angular/ssr/node';
import { CustomScrollablePanesComponent } from '@hmcts/opal-frontend-common/components/custom/custom-scrollable-panes';
import { CustomScrollablePanesInnerPaneComponent } from '@hmcts/opal-frontend-common/components/custom/custom-scrollable-panes/custom-scrollable-panes-inner-pane';
import { CustomVerticalScrollPaneInnerPaneComponent } from '@hmcts/opal-frontend-common/components/custom/custom-vertical-scroll-pane/custom-vertical-scroll-pane-inner-pane';
import { CustomVerticalScrollPaneOuterPaneComponent } from '@hmcts/opal-frontend-common/components/custom/custom-vertical-scroll-pane/custom-vertical-scroll-pane-outer-pane';
import { GovukTabsPanelComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-tabs/govuk-tabs-panel';
import type { Express, Request, RequestHandler, Response } from 'express';
import { createSsrDocument } from './csp';

@Component({
  selector: 'app-root',
  imports: [
    CustomScrollablePanesComponent,
    CustomScrollablePanesInnerPaneComponent,
    CustomVerticalScrollPaneInnerPaneComponent,
    CustomVerticalScrollPaneOuterPaneComponent,
    GovukTabsPanelComponent,
  ],
  template: `
    <opal-lib-custom-scrollable-panes height="123px">Pane</opal-lib-custom-scrollable-panes>
    <opal-lib-custom-scrollable-panes-inner-pane maxHeight="234px">Inner</opal-lib-custom-scrollable-panes-inner-pane>
    <opal-lib-custom-vertical-scroll-pane-inner-pane maxHeight="345px"
      >Inner</opal-lib-custom-vertical-scroll-pane-inner-pane
    >
    <opal-lib-custom-vertical-scroll-pane-outer-pane height="456px"
      >Outer</opal-lib-custom-vertical-scroll-pane-outer-pane
    >
    <opal-lib-govuk-tabs-panel id="panel">Panel</opal-lib-govuk-tabs-panel>
  `,
})
class StyleFixture {}

async function createSecurityMiddleware(strict = true): Promise<RequestHandler[]> {
  const { Helmet } = await import('@hmcts/opal-frontend-common-node/helmet');
  const middleware: RequestHandler[] = [];
  const app = { use: (handler: RequestHandler) => middleware.push(handler) } as unknown as Express;
  new Helmet(false).enableFor(app, true, strict);
  return middleware;
}

function createSecurityResponse(middleware: RequestHandler[]): { nonce: string | undefined; policy: string } {
  const headers = new Map<string, string>();
  const response = {
    locals: {},
    setHeader: (name: string, value: string) => headers.set(name.toLowerCase(), value),
    removeHeader: (name: string) => headers.delete(name.toLowerCase()),
  } as unknown as Response;
  for (const handler of middleware) {
    handler({} as Request, response, (error?: unknown) => assert.ifError(error));
  }
  const policy = headers.get('content-security-policy');
  assert.ok(policy);
  return { nonce: response.locals['cspNonce'] as string | undefined, policy };
}

for (const strict of [false, true]) {
  test(`renders Angular and configurable dimensions under the ${strict ? 'strict' : 'legacy'} CSP before hydration`, async () => {
    const middleware = await createSecurityMiddleware(strict);
    const engine = new CommonEngine({ allowedHosts: ['localhost'] });
    let previousNonce: string | undefined;

    for (let request = 0; request < 2; request++) {
      const { nonce, policy } = createSecurityResponse(middleware);
      if (strict) {
        assert.ok(nonce);
        assert.notEqual(nonce, previousNonce);
        previousNonce = nonce;
        assert.ok(policy.includes(`style-src 'self' 'nonce-${nonce}'`));
      } else {
        assert.equal(nonce, undefined);
        assert.ok(policy.includes("style-src 'self' 'unsafe-inline'"));
      }

      const html = await engine.render({
        document: createSsrDocument('<html><head></head><body><app-root></app-root></body></html>', nonce),
        url: 'http://localhost/',
        inlineCriticalCss: false,
        bootstrap: (context) =>
          bootstrapApplication(
            StyleFixture,
            {
              providers: [
                provideServerRendering(),
                provideClientHydration(withNoHttpTransferCache()),
                { provide: CSP_NONCE, useValue: nonce ?? null },
              ],
            },
            context,
          ),
      });

      if (strict) {
        assert.ok(html.includes(`ngcspnonce="${nonce}"`) || html.includes(`ngCspNonce="${nonce}"`));
      } else {
        assert.doesNotMatch(html, /ngcspnonce=/i);
      }
      assert.doesNotMatch(html, /\sstyle\s*=/i);
      const styles = html.match(/<style\b[^>]*>/g) ?? [];
      assert.ok(styles.length >= 5);
      assert.ok(styles.every((style) => (strict ? style.includes(`nonce="${nonce}"`) : !style.includes('nonce='))));
      for (const dimension of ['height: 123px', 'max-height: 234px', 'max-height: 345px', 'height: 456px']) {
        assert.ok(html.includes(dimension), dimension);
      }
    }
  });
}

@Component({
  selector: 'app-root',
  template: '<button type="button" (click)="clicked = true">Replay event</button>',
})
class EventReplayFixture {
  clicked = false;
}

test('keeps response nonces scoped to styles when rendering Angular-generated scripts', async () => {
  const middleware = await createSecurityMiddleware();
  const engine = new CommonEngine({ allowedHosts: ['localhost'] });
  let previousNonce: string | undefined;

  for (let request = 0; request < 2; request++) {
    const { nonce, policy } = createSecurityResponse(middleware);
    assert.ok(nonce);
    const html = await engine.render({
      document: createSsrDocument(
        '<html><head></head><body><script id="ng-event-dispatch-contract" src="/event-dispatch.js"></script><app-root></app-root></body></html>',
        nonce,
      ),
      url: 'http://localhost/',
      inlineCriticalCss: false,
      bootstrap: (context) =>
        bootstrapApplication(
          EventReplayFixture,
          {
            providers: [
              provideServerRendering(),
              provideClientHydration(withNoHttpTransferCache(), withEventReplay()),
              { provide: CSP_NONCE, useValue: nonce },
            ],
          },
          context,
        ),
    });

    const replayScript = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\b[^>]*>/gi)].find((script) =>
      script[2].startsWith('window.__jsaction_bootstrap('),
    );
    assert.ok(replayScript, 'Angular must generate the event-replay initialization script');
    const scriptNonce = replayScript[1].match(/\bnonce="([^"]+)"/)?.[1];
    assert.equal(scriptNonce, nonce);
    const directives = new Map(
      policy.split(';').map((directive) => {
        const [name, ...sources] = directive.trim().split(/\s+/);
        return [name, sources] as const;
      }),
    );
    const scriptSources =
      directives.get('script-src-elem') ?? directives.get('script-src') ?? directives.get('default-src') ?? [];
    assert.deepEqual(scriptSources, [
      "'self'",
      '*.dynatrace.com',
      "'sha256-+6WnXIl4mbFTCARd8N3COQmT3bJJmo32N8q8ZSQAIcU='",
    ]);
    assert.deepEqual(directives.get('style-src'), ["'self'", `'nonce-${nonce}'`]);
    assert.ok(!scriptSources.includes(`'nonce-${scriptNonce}'`));
    assert.ok(!scriptSources.includes("'unsafe-inline'"));
    assert.deepEqual(directives.get('script-src-attr'), ["'none'"]);
    if (previousNonce) {
      assert.notEqual(scriptNonce, previousNonce);
      assert.ok(!scriptSources.includes(`'nonce-${previousNonce}'`));
    }
    previousNonce = nonce;
  }
});

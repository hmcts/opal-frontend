import 'zone.js/node';
import '@angular/compiler';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Component, CSP_NONCE } from '@angular/core';
import { bootstrapApplication, provideClientHydration, withNoHttpTransferCache } from '@angular/platform-browser';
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

test('renders Angular and configurable dimensions with the matching response nonce before hydration', async () => {
  const { Helmet } = await import('@hmcts/opal-frontend-common-node/helmet');
  const middleware: RequestHandler[] = [];
  const app = { use: (handler: RequestHandler) => middleware.push(handler) } as unknown as Express;
  new Helmet(false).enableFor(app, true);
  const engine = new CommonEngine({ allowedHosts: ['localhost'] });
  let previousNonce: string | undefined;

  for (let request = 0; request < 2; request++) {
    const headers = new Map<string, string>();
    const response = {
      locals: {},
      setHeader: (name: string, value: string) => headers.set(name.toLowerCase(), value),
      removeHeader: (name: string) => headers.delete(name.toLowerCase()),
    } as unknown as Response;
    for (const handler of middleware) {
      handler({} as Request, response, (error?: unknown) => assert.ifError(error));
    }
    const nonce = response.locals['cspNonce'] as string;
    assert.notEqual(nonce, previousNonce);
    previousNonce = nonce;
    assert.ok(headers.get('content-security-policy')?.includes(`style-src 'self' 'nonce-${nonce}'`));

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
              { provide: CSP_NONCE, useValue: nonce },
            ],
          },
          context,
        ),
    });

    assert.ok(html.includes(`ngcspnonce="${nonce}"`) || html.includes(`ngCspNonce="${nonce}"`));
    assert.doesNotMatch(html, /\sstyle\s*=/i);
    const styles = html.match(/<style\b[^>]*>/g) ?? [];
    assert.ok(styles.length >= 5);
    assert.ok(styles.every((style) => style.includes(`nonce="${nonce}"`)));
    for (const dimension of ['height: 123px', 'max-height: 234px', 'max-height: 345px', 'height: 456px']) {
      assert.ok(html.includes(dimension), dimension);
    }
  }
});

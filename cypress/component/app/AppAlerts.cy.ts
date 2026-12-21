import { of } from 'rxjs';
import { setupAppComponent } from './setup/AppComponent.setup';

const LIVE_ALERT = 'opal-lib-custom-deferred-live-region-announcement output[role="alert"]';

const assertLiveAlert = (message: string): void => {
  cy.get(LIVE_ALERT).should('contain.text', message);
};

describe('Global alerts', { tags: ['@JIRA-STORY:PO-9041', '@JIRA-EPIC:PO-2472'] }, () => {
  it('announces the session expiry warning', () => {
    setupAppComponent().then(({ fixture }) => {
      fixture.componentInstance.thresholdInMinutes = 5;
      fixture.componentInstance.minutesRemaining$ = of(1);
      fixture.detectChanges();
    });

    assertLiveAlert(
      'Warning: Your session will expire soon. Please save your work and log out, then log back in to continue.',
    );
  });

  it('announces the session expired warning', () => {
    setupAppComponent().then(({ fixture }) => {
      fixture.componentInstance.showExpiredWarning = true;
      fixture.detectChanges();
    });

    assertLiveAlert('warning: Your session has expired. Please log back in.');
  });

  it('announces the global error banner', () => {
    setupAppComponent().then(({ fixture }) => {
      fixture.componentInstance.globalStore.setAuthenticated(true);
      fixture.componentInstance.globalStore.setBannerError({
        error: true,
        title: 'There is a problem',
        message: 'The service is unavailable.',
        operationId: null,
      });
      fixture.detectChanges();
    });

    assertLiveAlert('error: There is a problem. The service is unavailable.');
  });
});

describe('Session renewal', () => {
  const buildTags = () => ['@JIRA-STORY:PO-11644', '@JIRA-EPIC:PO-2472'];

  it('keeps the shell free of expiry warnings and manual sign-in prompts', { tags: buildTags() }, () => {
    cy.intercept('GET', '**/session/expiry*', {
      body: { expiry: null, warningThresholdInMilliseconds: null },
    }).as('expiry');
    setupAppComponent({ useSessionService: true }).then(({ fixture }) => {
      fixture.componentInstance.globalStore.setSsoEnabled(true);
      fixture.componentInstance.globalStore.setAuthenticated(true);
      fixture.detectChanges();
    });
    cy.wait('@expiry');
    cy.get('main').should('exist').and('not.contain.text', 'Your session');
    cy.get('main a[href="/sso/login"]').should('not.exist');
    cy.injectAxe({ axeCorePath: 'node_modules/axe-core/axe.min.js' });
    cy.checkA11y('main', { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] } });
  });
});

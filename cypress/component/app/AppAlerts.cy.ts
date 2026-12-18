import { setupAppComponent } from './setup/AppComponent.setup';

const LIVE_ALERT = 'opal-lib-custom-deferred-live-region-announcement output[role="alert"]';

const assertLiveAlert = (message: string): void => {
  cy.get(LIVE_ALERT).should('contain.text', message);
};

describe('Global alerts', { tags: ['@JIRA-STORY:PO-9041', '@JIRA-EPIC:PO-2472'] }, () => {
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
    cy.intercept('GET', '**/session/expiry*').as('expiry');
    setupAppComponent().then(({ fixture }) => {
      fixture.componentInstance.globalStore.setAuthenticated(true);
      fixture.detectChanges();
    });
    cy.get('main').should('exist').and('not.contain.text', 'Your session');
    cy.get('main a[href="/sso/login"]').should('not.exist');
    cy.get('@expiry.all').should('have.length', 0);
    cy.injectAxe({ axeCorePath: 'node_modules/axe-core/axe.min.js' });
    cy.checkA11y('main', { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] } });
  });
});

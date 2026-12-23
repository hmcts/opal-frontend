import { Component } from '@angular/core';
import { provideRouter, Router, RouterOutlet } from '@angular/router';
import { FINES_ROUTING_PATHS } from '@routing/fines/constants/fines-routing-paths.constant';
import { FINES_ACCOUNT_STATE } from '@app/flows/fines/fines-acc/constants/fines-acc-state.constant';
import { FINES_ACC_DEFENDANT_DETAILS_TABS_KEYS } from '@app/flows/fines/fines-acc/fines-acc-defendant-details/constants/fines-acc-defendant-details-tabs-keys.constant';
import { FinesAccWriteOffDeniedComponent } from '@app/flows/fines/fines-acc/fines-acc-write-off-denied/fines-acc-write-off-denied.component';
import { FINES_ACC_DEFENDANT_ROUTING_PATHS } from '@app/flows/fines/fines-acc/routing/constants/fines-acc-defendant-routing-paths.constant';
import { FINES_ACC_ROUTING_PATHS } from '@app/flows/fines/fines-acc/routing/constants/fines-acc-routing-paths.constant';
import { FINES_ACC_WRITE_OFF_ROUTING_PATHS } from '@app/flows/fines/fines-acc/routing/constants/fines-acc-write-off-routing-paths.constant';
import { FinesAccountStore } from '@app/flows/fines/fines-acc/stores/fines-acc.store';
import { mount } from 'cypress/angular';
import { interceptAuthenticatedUser } from 'cypress/component/CommonIntercepts/auth/AuthIntercepts';
import { interceptWriteOffPost } from 'cypress/component/release1b/fineAccountEnquiry/accountEnquiry/intercept/defendantAccountIntercepts';
import { WRITE_OFF_ACCOUNT_HEADER_MOCK } from 'cypress/component/release1b/fineAccountEnquiry/accountEnquiry/mocks/write-off-entry.mock';
import { setupWriteOffEntry } from 'cypress/component/release1b/fineAccountEnquiry/accountEnquiry/setup/WriteOffEntrySetup';
import { ACCOUNT_ENQUIRY_IMPOSITIONS_ELEMENTS as IMPOSITIONS } from 'cypress/shared/selectors/account-enquiry/account.enquiry.impositions.locators';

const buildTags = (): string[] => [
  '@JIRA-STORY:PO-12523',
  '@JIRA-EPIC:PO-12491',
  '@JIRA-LABEL:account-enquiry',
  '@R1CWriteOff',
];
const accountPath = `${FINES_ROUTING_PATHS.root}/${FINES_ACC_ROUTING_PATHS.root}/${FINES_ACC_DEFENDANT_ROUTING_PATHS.root}`;
const detailsPath = FINES_ACC_DEFENDANT_ROUTING_PATHS.children.details;
const deniedPath = `${FINES_ACC_WRITE_OFF_ROUTING_PATHS.root}/${FINES_ACC_WRITE_OFF_ROUTING_PATHS.denied}`;
const impositions = FINES_ACC_DEFENDANT_DETAILS_TABS_KEYS.impositions;

@Component({
  imports: [RouterOutlet],
  template: `
    <a id="before-content" href="#content">Skip to main content</a>
    <main id="content"><router-outlet /></main>
  `,
})
class TestRouterOutletComponent {}

@Component({ template: '<h1>Account details</h1>' })
class TestAccountDetailsComponent {}

function mountDeniedPage(accountId: number): void {
  mount(TestRouterOutletComponent, {
    providers: [
      provideRouter([
        {
          path: `${accountPath}/:accountId`,
          children: [
            { path: deniedPath, component: FinesAccWriteOffDeniedComponent },
            { path: detailsPath, component: TestAccountDetailsComponent },
          ],
        },
      ]),
    ],
  }).then(({ fixture }) => {
    const router = fixture.debugElement.injector.get(Router);
    fixture.debugElement.injector.get(FinesAccountStore).setAccountState({
      ...FINES_ACCOUNT_STATE,
      account_id: accountId,
      account_number: `TEST-${accountId}`,
      party_name: 'Example defendant',
    });

    return router.navigateByUrl(`/${accountPath}/${accountId}/${deniedPath}`).then((navigated) => {
      expect(navigated).to.be.true;
      fixture.detectChanges();
      cy.wrap(router, { log: false }).as('router');
    });
  });
}

function verifyKeyboardReturnToImpositions(accountId: number): void {
  const returnUrl = `/${accountPath}/${accountId}/${detailsPath}#${impositions}`;
  mountDeniedPage(accountId);

  cy.get('#before-content').focus();
  cy.press(Cypress.Keyboard.Keys.TAB);
  cy.get('main a').should('have.text', 'Go back').and('be.focused').and('have.attr', 'href', returnUrl);
  cy.press(Cypress.Keyboard.Keys.ENTER);

  cy.get('@router').its('url').should('equal', returnUrl);
  cy.get('main h1').should('have.text', 'Account details');
}

describe('Write Off Denied', () => {
  it('AC1, AC4. should show the current account and permission denial', { tags: [...buildTags()] }, () => {
    mountDeniedPage(77);

    cy.get('main h1').should('have.length', 1).and('be.visible');
    cy.get('main h1 span').should('have.text', 'TEST-77 - Example defendant');
    cy.get('main h1').should(($heading) => {
      const heading = $heading.clone();
      heading.find('span').remove();
      expect(heading.text().trim()).to.equal('You cannot write off this account');
    });
    cy.get('main p').should('have.text', 'You do not have the required permissions for this business unit.');
  });

  it('AC2, AC4. should return to Impositions for account 77 using the keyboard', { tags: [...buildTags()] }, () => {
    verifyKeyboardReturnToImpositions(77);
  });

  it('AC2, AC4. should return to Impositions for account 88 using the keyboard', { tags: [...buildTags()] }, () => {
    verifyKeyboardReturnToImpositions(88);
  });

  it(
    'AC2. should return from denial to the same Impositions tab without posting a write-off',
    { tags: [...buildTags()] },
    () => {
      const accountId = WRITE_OFF_ACCOUNT_HEADER_MOCK.defendant_account_id;
      const accountUrl = `/${accountPath}/${accountId}`;
      interceptWriteOffPost();
      interceptAuthenticatedUser();
      setupWriteOffEntry({ grant: 'other', withApplicationPath: true });
      cy.wait('@getImpositions');
      cy.get(IMPOSITIONS.component)
        .contains('button', /^\s*Write off\s*$/)
        .click();

      cy.get<Router>('@router').its('url').should('equal', `${accountUrl}/${deniedPath}`);
      cy.contains('h1', 'You cannot write off this account').should('be.visible');
      cy.contains('a', 'Go back').click();

      cy.get<Router>('@router').its('url').should('equal', `${accountUrl}/${detailsPath}#${impositions}`);
      cy.wait('@getImpositions');
      cy.get(IMPOSITIONS.table).should('be.visible');
      cy.get('@writeOffPost.all').should('have.length', 0);
    },
  );

  it('AC3. should offer only Go back', { tags: [...buildTags()] }, () => {
    mountDeniedPage(77);

    cy.get('main a')
      .should('have.length', 1)
      .and('have.text', 'Go back')
      .and('have.attr', 'aria-label', 'Go back to Impositions');
    cy.get('main form, main button, main [role="button"]').should('not.exist');
  });

  it(
    'AC4. should have no automatically detectable accessibility violations in the denial content',
    { tags: [...buildTags()] },
    () => {
      mountDeniedPage(77);

      cy.injectAxe({ axeCorePath: 'node_modules/axe-core/axe.min.js' });
      cy.checkA11y('main', { includedImpacts: ['critical', 'serious', 'moderate', 'minor'] });
    },
  );
});

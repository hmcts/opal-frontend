import { Component } from '@angular/core';
import { provideRouter, Router, RouterOutlet } from '@angular/router';
import { RELEASE_1C_WRITE_OFF_FEATURE_FLAG } from '@app/flows/fines/constants/release-feature-flags.constant';
import { FINES_ACCOUNT_STATE } from '@app/flows/fines/fines-acc/constants/fines-acc-state.constant';
import { routing } from '@app/flows/fines/fines-acc/routing/fines-acc.routes';
import { FinesAccountStore } from '@app/flows/fines/fines-acc/stores/fines-acc.store';
import { LaunchDarklyService } from '@hmcts/opal-frontend-common/services/launch-darkly-service';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { IOpalFinesAccountDefendantDetailsImposition } from '@services/fines/opal-fines-service/interfaces/opal-fines-account-defendant-details-imposition.interface';
import { OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-account-defendant-details-impositions.mock';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { mount } from 'cypress/angular';
import { of } from 'rxjs';

const buildTags = (): string[] => [
  '@JIRA-STORY:PO-12526',
  '@JIRA-EPIC:PO-3685',
  '@JIRA-LABEL:account-enquiry',
  '@R1CWriteOff',
];
const accountUrl = '/fines/account/defendant/77';
const selectionUrl = `${accountUrl}/write-off/select/impositions`;
const { impositions } = OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK;
const selectionRows = Array.from({ length: 26 }, (_, index) => ({
  ...impositions[index % impositions.length],
  imposition_id: index + 1,
  balance: 2 * (index + 1),
}));
const writeOffRoutes = routing
  .find(({ path }) => path === 'defendant/:accountId')
  ?.children?.find(({ path }) => path === '')
  ?.children?.filter(({ path }) => path?.startsWith('write-off/'));

@Component({
  imports: [RouterOutlet],
  template: '<main class="govuk-main-wrapper"><div class="govuk-grid-row"><router-outlet /></div></main>',
})
class SelectionOutletComponent {}

@Component({ template: '<h1>Account Details</h1>' })
class AccountDetailsStubComponent {}

function mountSelection(rows: IOpalFinesAccountDefendantDetailsImposition[] = selectionRows): void {
  mount(SelectionOutletComponent, {
    providers: [
      provideRouter([
        {
          path: 'fines/account/defendant/:accountId',
          children: [
            { path: 'details', component: AccountDetailsStubComponent },
            { path: '', children: writeOffRoutes },
          ],
        },
      ]),
      { provide: LaunchDarklyService, useValue: {} },
      {
        provide: OpalFines,
        useValue: { getDefendantAccountImpositionsTabData: () => of({ impositions: rows, version: '"7"' }) },
      },
    ],
  }).then(({ fixture }) => {
    const injector = fixture.debugElement.injector;
    const router = injector.get(Router);
    injector.get(GlobalStore).setFeatureFlags({ [RELEASE_1C_WRITE_OFF_FEATURE_FLAG]: true });
    injector.get(FinesAccountStore).setAccountState({
      ...FINES_ACCOUNT_STATE,
      account_id: 77,
      account_number: 'TEST-77',
      party_name: 'Example defendant',
    });
    return router.navigateByUrl(selectionUrl).then(() => {
      fixture.detectChanges();
      cy.wrap(router, { log: false }).as('router');
    });
  });
}

function checkAccessibility(): void {
  cy.injectAxe({ axeCorePath: 'node_modules/axe-core/axe.min.js' });
  cy.checkA11y('main', { includedImpacts: ['critical', 'serious', 'moderate', 'minor'] });
}

function toggleCheckbox(id: string): void {
  cy.get(`#${id}`).focus().should('be.focused');
  cy.press(Cypress.Keyboard.Keys.SPACE);
}

describe('Select write-off impositions', () => {
  it(
    'AC2. focuses the checklist from the error summary and clears the error after selection',
    { tags: buildTags() },
    () => {
      mountSelection();
      cy.contains('button', /^Continue$/)
        .should('be.enabled')
        .click();
      cy.get('.govuk-error-summary').should('be.focused');
      cy.get('#selectedImpositionIds-error').should('contain.text', 'Select 1 or more impositions');
      checkAccessibility();
      cy.contains('.govuk-error-summary a', 'Select 1 or more impositions').click();
      cy.get('#write-off-imposition-1').should('be.focused');
      toggleCheckbox('write-off-imposition-1');
      cy.get('#selectedImpositionIds-error').should('not.exist');
    },
  );

  it('AC1. hides Continue and keeps Back and Cancel on successful empty results', { tags: buildTags() }, () => {
    mountSelection(impositions.map((row) => ({ ...row, balance: 0 })));
    cy.contains('There are no impositions eligible for write-off.').should('be.visible');
    cy.get('main table').should('not.exist');
    cy.contains('button', /^Continue$/).should('not.exist');
    cy.contains('a', /^Back$/).should('be.visible');
    cy.contains('a', /^Cancel$/).should('be.visible');
    checkAccessibility();
  });

  it('AC1. presents an accessible empty state when the endpoint returns no impositions', { tags: buildTags() }, () => {
    mountSelection([]);
    cy.contains('There are no impositions eligible for write-off.').should('be.visible');
    cy.contains('button', /^Continue$/).should('not.exist');
    checkAccessibility();
  });

  it(
    'AC3, AC5. keeps selection across pages and sorts, and exposes accessible creditor links',
    { tags: buildTags() },
    () => {
      cy.viewport(1100, 640);
      mountSelection();
      cy.get('main th[aria-sort]').should('have.length', 8);
      cy.get('[role="region"][aria-label="Impositions table"]').should(($region) => {
        expect($region[0].scrollHeight).to.be.greaterThan($region[0].clientHeight);
      });
      toggleCheckbox('write-off-impositions-select-all');
      cy.get('#write-off-imposition-1').should('be.checked');
      cy.get('nav[aria-label="Pagination"] a[aria-label="Page 2"]').click();
      cy.get('#write-off-imposition-26').should('be.checked');
      toggleCheckbox('write-off-imposition-26');
      cy.get('#write-off-impositions-select-all').should('not.be.checked').and('have.prop', 'indeterminate', false);
      toggleCheckbox('write-off-impositions-select-all');
      cy.get('#write-off-imposition-26').should('be.checked');
      toggleCheckbox('write-off-impositions-select-all');
      cy.get('#write-off-imposition-26').should('not.be.checked');
      toggleCheckbox('write-off-imposition-26');
      cy.get('#write-off-imposition-26').should('be.checked');
      cy.contains('th button', 'Balance').click();
      cy.contains('th button', 'Balance').click();
      cy.get('th[aria-sort="descending"]').should('have.length', 1).and('contain.text', 'Balance');
      cy.get('tbody tr').first().find('#write-off-imposition-26').should('be.checked');
      cy.contains('th button', 'Balance').click();
      cy.get('#write-off-imposition-1').should('not.be.checked');
      toggleCheckbox('write-off-imposition-1');
      cy.get('tbody a[target="_blank"]')
        .first()
        .should(($link) => {
          expect($link).to.have.attr('href', '/fines/account/major-creditor/770000000001/details');
          expect($link.attr('aria-label')).to.include('major creditor details (opens in new tab)');
        });
      cy.get('tbody a[target="_blank"]')
        .eq(1)
        .should(($link) => {
          expect($link).to.have.attr('href', '/fines/account/minor-creditor/660000000001/details');
          expect($link.attr('aria-label')).to.include('minor creditor details (opens in new tab)');
        });
      cy.get('#write-off-imposition-1').should('be.checked');
      checkAccessibility();
    },
  );

  it(
    'AC4. keeps changes after dismissing Cancel and returns to Impositions after confirming',
    { tags: buildTags() },
    () => {
      mountSelection();
      toggleCheckbox('write-off-imposition-1');
      cy.window().then((window) => {
        const confirm = cy.stub(window, 'confirm').as('confirm');
        confirm.onFirstCall().returns(false);
        confirm.onSecondCall().returns(true);
      });
      cy.contains('a', /^Cancel$/).click();
      cy.get('@confirm')
        .should('have.been.calledOnce')
        .and('have.been.calledWithMatch', 'Any information you entered will be lost.');
      cy.get('@router').its('url').should('equal', selectionUrl);
      cy.get('#write-off-imposition-1').should('be.checked');
      cy.contains('a', /^Cancel$/).click();
      cy.get('@confirm').should('have.been.calledTwice');
      cy.get('@router').its('url').should('equal', `${accountUrl}/details#impositions`);
    },
  );
});

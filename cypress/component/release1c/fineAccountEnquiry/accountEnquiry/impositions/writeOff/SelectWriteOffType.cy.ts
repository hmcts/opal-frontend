import { provideHttpClient } from '@angular/common/http';
import { Component } from '@angular/core';
import { provideRouter, Router, RouterOutlet } from '@angular/router';
import { RELEASE_1C_WRITE_OFF_FEATURE_FLAG } from '@app/flows/fines/constants/release-feature-flags.constant';
import { FINES_ACCOUNT_STATE } from '@app/flows/fines/fines-acc/constants/fines-acc-state.constant';
import { FinesAccComponent } from '@app/flows/fines/fines-acc/fines-acc.component';
import { FINES_ACC_WRITE_OFF_ENTRY_MOCK } from '@app/flows/fines/fines-acc/fines-acc-write-off/mocks/fines-acc-write-off-entry.mock';
import { TFinesAccWriteOffType } from '@app/flows/fines/fines-acc/fines-acc-write-off/types/fines-acc-write-off-type.type';
import { FINES_ACC_WRITE_OFF_ROUTING_PATHS } from '@app/flows/fines/fines-acc/routing/constants/fines-acc-write-off-routing-paths.constant';
import { routing } from '@app/flows/fines/fines-acc/routing/fines-acc.routes';
import { FinesAccountStore } from '@app/flows/fines/fines-acc/stores/fines-acc.store';
import { LaunchDarklyService } from '@hmcts/opal-frontend-common/services/launch-darkly-service';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { OPAL_FINES_PATHS } from '@services/fines/opal-fines-service/constants/opal-fines-paths.constant';
import { OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-account-defendant-details-impositions.mock';
import { mount } from 'cypress/angular';
import {
  interceptDefendantHeader,
  interceptImpositions,
  interceptWriteOffPost,
} from 'cypress/component/release1b/fineAccountEnquiry/accountEnquiry/intercept/defendantAccountIntercepts';

const buildTags = (): string[] => [
  '@JIRA-STORY:PO-12525',
  '@JIRA-EPIC:PO-12491',
  '@JIRA-LABEL:account-enquiry',
  '@R1CWriteOff',
];
const accountId = 77;
const accountPath = 'fines/account/defendant';
const accountUrl = `/${accountPath}/${accountId}`;
const writeOff = FINES_ACC_WRITE_OFF_ROUTING_PATHS;
const selectTypeUrl = `${accountUrl}/write-off/select/type`;
const radioSelector = 'main input[type="radio"]';
const fullRadio = `${radioSelector}[value="full"]`;
const partialRadio = `${radioSelector}[value="partial"]`;
const summarySelector = 'main .govuk-error-summary';
const missingTypeError = 'Select whether full or partial write-off';
const defendantRoute = routing.find(({ path }) => path === 'defendant/:accountId');
const journeyRoutes = defendantRoute?.children?.find(({ path }) => path === '')?.children ?? [];
const writeOffRoutes = journeyRoutes.filter(({ path }) => path?.startsWith(`${writeOff.root}/`));

@Component({
  imports: [RouterOutlet],
  template: `
    <a id="before-content" href="#content">Skip to main content</a>
    <main id="content">
      <div class="govuk-grid-row"><router-outlet /></div>
    </main>
  `,
})
class TestRouterOutletComponent {}

@Component({ template: '<h1>Destination</h1>' })
class TestDestinationComponent {}

function mountSelectTypePage(selectedType: TFinesAccWriteOffType | null = null): void {
  const { accountHeading } = FINES_ACC_WRITE_OFF_ENTRY_MOCK;
  interceptDefendantHeader(accountId, accountHeading, accountHeading.version);
  interceptImpositions(
    accountId,
    OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK,
    accountHeading.version,
  );
  cy.intercept({ method: 'GET', pathname: OPAL_FINES_PATHS.writeOffCodes }, { write_off_codes: [] });

  mount(TestRouterOutletComponent, {
    providers: [
      provideHttpClient(),
      provideRouter([
        {
          path: accountPath,
          component: FinesAccComponent,
          children: [
            {
              path: ':accountId',
              children: [
                { path: 'details', component: TestDestinationComponent },
                { path: '', children: writeOffRoutes },
              ],
            },
          ],
        },
      ]),
      { provide: LaunchDarklyService, useValue: {} },
    ],
  }).then(({ fixture }) => {
    const router = fixture.debugElement.injector.get(Router);
    const accountStore = fixture.debugElement.injector.get(FinesAccountStore);
    const globalStore = fixture.debugElement.injector.get(GlobalStore);
    globalStore.setFeatureFlags({ [RELEASE_1C_WRITE_OFF_FEATURE_FLAG]: true });
    globalStore.setUserState(FINES_ACC_WRITE_OFF_ENTRY_MOCK.userState);
    accountStore.setAccountState({
      ...FINES_ACCOUNT_STATE,
      account_id: accountId,
      account_number: `TEST-${accountId}`,
      party_name: 'Example defendant',
      base_version: accountHeading.version,
    });
    accountStore.setWriteOffType(selectedType);

    return router.navigateByUrl(selectTypeUrl).then((navigated) => {
      expect(navigated).to.be.true;
      fixture.detectChanges();
      cy.wrap(router, { log: false }).as('router');
    });
  });
}

function checkWriteOffAccessibility(): void {
  cy.checkA11y('main', { includedImpacts: ['critical', 'serious', 'moderate', 'minor'] });
}

describe('Select Write Off Type', () => {
  it('AC1. should identify the account and show both write-off options unselected', { tags: [...buildTags()] }, () => {
    mountSelectTypePage();

    cy.contains('main h1', 'What type of write-off do you want to do?').should('be.visible');
    cy.contains('main h1 span', `TEST-${accountId} - Example defendant`).should('be.visible');
    cy.get('main label[for="writeOffType-full"]').should(($label) => {
      expect($label.text().trim()).to.equal('Full write-off (this will close the account)');
    });
    cy.get('main label[for="writeOffType-partial"]').should(($label) => {
      expect($label.text().trim()).to.equal('Partial write-off');
    });
    cy.get(radioSelector).should('have.length', 2);
    cy.get(`${radioSelector}:checked`).should('not.exist');
  });

  it(
    'AC1, AC4. should show both validation errors and focus the radios from the summary link',
    { tags: [...buildTags()] },
    () => {
      mountSelectTypePage();

      cy.contains('main button', /^Continue$/).click();

      cy.get('@router').its('url').should('equal', selectTypeUrl);
      cy.contains('main fieldset .govuk-error-message', missingTypeError)
        .should('be.visible')
        .then(($error) => {
          cy.get('main fieldset').should('have.attr', 'aria-describedby', $error.attr('id'));
        });
      cy.get(summarySelector).should('be.focused');
      cy.get(summarySelector).find('[role="alert"]').should('exist');
      cy.contains(`${summarySelector} h2`, /^There is a problem$/).should('be.visible');
      cy.press(Cypress.Keyboard.Keys.TAB);
      cy.contains(`${summarySelector} a`, missingTypeError).should('be.focused');
      cy.press(Cypress.Keyboard.Keys.ENTER);
      cy.get(fullRadio).should('be.focused');
    },
  );

  it('AC2. should continue with full write-off directly to the full amount page', { tags: [...buildTags()] }, () => {
    mountSelectTypePage();

    cy.contains('main', /pending enforcement case/i).should('not.exist');
    cy.get(fullRadio).check();
    cy.contains('main button', /^Continue$/).click();

    cy.get('@router').its('url').should('equal', `${accountUrl}/write-off/amount/full`);
    cy.contains('main h1', 'Full write-off').should('be.visible');
    cy.contains('main a', /^Back$/).should('have.attr', 'href', selectTypeUrl);
    cy.injectAxe({ axeCorePath: 'node_modules/axe-core/axe.min.js' });
    checkWriteOffAccessibility();
  });

  it(
    'AC2, AC4. should select partial write-off with the keyboard and continue to select impositions',
    {
      tags: [...buildTags()],
    },
    () => {
      mountSelectTypePage();

      cy.get('#before-content').focus();
      cy.press(Cypress.Keyboard.Keys.TAB);
      cy.get(fullRadio).should('be.focused');
      cy.press(Cypress.Keyboard.Keys.RIGHT);
      cy.get(partialRadio).should('be.focused').and('be.checked');
      cy.press(Cypress.Keyboard.Keys.TAB);
      cy.contains('main button', /^Continue$/)
        .should('be.focused')
        .type('{enter}');

      cy.get('@router').its('url').should('equal', `${accountUrl}/write-off/select/impositions`);
      cy.contains('main h1', 'Select impositions to write off against').should('be.visible');
      cy.injectAxe({ axeCorePath: 'node_modules/axe-core/axe.min.js' });
      checkWriteOffAccessibility();

      cy.contains('main a', /^Back$/).focus();
      cy.press(Cypress.Keyboard.Keys.ENTER);
      cy.get('@router').its('url').should('equal', selectTypeUrl);
      cy.get(partialRadio).should('be.checked');
    },
  );

  it(
    'AC3. should restore the saved type and return to the same account’s Impositions on Cancel',
    { tags: [...buildTags()] },
    () => {
      interceptWriteOffPost();
      mountSelectTypePage('partial');

      cy.get(partialRadio).should('be.checked');
      cy.contains('main a', /^Cancel$/).focus();
      cy.press(Cypress.Keyboard.Keys.ENTER);

      cy.get('@router').its('url').should('equal', `${accountUrl}/details#impositions`);
      cy.get('@writeOffPost.all').should('have.length', 0);
    },
  );

  it(
    'AC3. should preserve a changed selection when the user dismisses the Cancel warning',
    { tags: [...buildTags()] },
    () => {
      mountSelectTypePage('partial');
      const confirm = cy.stub().returns(false);
      cy.on('window:confirm', confirm);

      cy.get(fullRadio).check().should('be.checked');
      cy.contains('main a', /^Cancel$/).click();

      cy.wrap(confirm).should('have.been.calledOnce');
      cy.get('@router').its('url').should('equal', selectTypeUrl);
      cy.get(fullRadio).should('be.checked');
    },
  );

  it('AC3. should warn before browser unload when the selection changes', { tags: [...buildTags()] }, () => {
    mountSelectTypePage('partial');

    cy.window().then((win) => {
      const beforeUnload = new win.Event('beforeunload', { cancelable: true });
      expect(win.dispatchEvent(beforeUnload)).to.equal(true);
    });

    cy.get(fullRadio).check().should('be.checked');

    cy.window().then((win) => {
      const beforeUnload = new win.Event('beforeunload', { cancelable: true });
      expect(win.dispatchEvent(beforeUnload)).to.equal(false);
    });
  });

  it(
    'AC4. should expose a radio legend and have no Axe violations before and after validation',
    { tags: [...buildTags()] },
    () => {
      mountSelectTypePage();

      cy.get('main fieldset legend').should(($legend) => {
        expect($legend.text().trim()).to.equal('Write-off type');
      });
      cy.injectAxe({ axeCorePath: 'node_modules/axe-core/axe.min.js' });
      checkWriteOffAccessibility();

      cy.contains('main button', /^Continue$/).click();
      cy.get(summarySelector).should('be.visible');
      checkWriteOffAccessibility();
    },
  );
});

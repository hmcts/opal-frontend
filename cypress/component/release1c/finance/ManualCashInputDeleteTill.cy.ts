import { Router } from '@angular/router';
import { FINES_DASHBOARD_ROUTING_PATHS } from 'src/app/flows/fines/constants/fines-dashboard-routing-paths.constant';
import { FINES_MCI_ROUTING_PATHS } from 'src/app/flows/fines/fines-mci/routing/constants/fines-mci-routing-paths.constant';
import { FinesMciStore } from 'src/app/flows/fines/fines-mci/stores/fines-mci.store';
import { FINES_ROUTING_PATHS } from 'src/app/flows/fines/routing/constants/fines-routing-paths.constant';
import { ManualCashInputLocators as Mci } from '../../../shared/selectors/finance.locators';
import { DELETE_TILL_PAYMENT } from './mocks/delete-till-payment.mock';
import { setupFinancePageComponent } from './setup/SetupComponent';

const TAGS = ['@JIRA-STORY:PO-3487', '@JIRA-LABEL:manual-cash-input', '@JIRA-EPIC:PO-2439', '@R1CFinancialMovements'];
const root = `/${FINES_ROUTING_PATHS.root}/${FINES_MCI_ROUTING_PATHS.root}`;
const tillRoot = `${root}/${FINES_MCI_ROUTING_PATHS.children.create}/${FINES_MCI_ROUTING_PATHS.children.till}`;
const detailsUrl = `${tillRoot}/${FINES_MCI_ROUTING_PATHS.children.details}`;
const confirmationUrl = `${tillRoot}/${FINES_MCI_ROUTING_PATHS.children.cancel}`;
const createAllocateUrl = `${root}/${FINES_MCI_ROUTING_PATHS.children.createAllocate}`;

const openConfirmation = (): void => {
  cy.intercept({ method: 'GET', pathname: '/opal-fines-service/tills' }, { tills: [] }).as('tills');
  setupFinancePageComponent({ dashboardType: FINES_DASHBOARD_ROUTING_PATHS.children.finance });
  cy.get('@financeRouter').then((router) =>
    (router as Router).navigateByUrl(`${tillRoot}/${FINES_MCI_ROUTING_PATHS.children.selectBusinessUnit}`),
  );
  cy.get(Mci.continueButton).click();
  cy.get('@financeRouter').its('url').should('eq', detailsUrl);
  cy.get('@finesMciStore').then((store) => {
    const mciStore = store as InstanceType<typeof FinesMciStore>;
    mciStore.setSuspensePayment(structuredClone(DELETE_TILL_PAYMENT));
    mciStore.setSuspenseNote('Test note');
    mciStore.saveSuspensePayment();
    cy.wrap(structuredClone(mciStore.businessUnit())).as('savedBusinessUnit');
    cy.wrap(structuredClone(mciStore.tills())).as('savedTills');
  });
  cy.get(Mci.tillPaymentRows).should('have.length', 1).and('contain.text', 'Suspense');
  cy.get(Mci.deleteTillLink).click();
  cy.get('@financeRouter').its('url').should('eq', confirmationUrl);
  cy.get(Mci.deleteTillConfirmation).should('be.visible');
};

const assertDraftRetained = (): void => {
  cy.get('@savedBusinessUnit').then((businessUnit) => {
    cy.get('@finesMciStore').should((store) => {
      expect((store as InstanceType<typeof FinesMciStore>).businessUnit()).to.deep.equal(businessUnit);
    });
  });
  cy.get('@savedTills').then((tills) => {
    cy.get('@finesMciStore').should((store) => {
      expect((store as InstanceType<typeof FinesMciStore>).tills()).to.deep.equal(tills);
    });
  });
};

describe('Manual Cash Input - Delete Till', () => {
  it(
    'AC1, AC1a. should open the confirmation and display its choices',
    { tags: [...TAGS, '@JIRA-STORY:PO-3485'] },
    () => {
      openConfirmation();
      cy.get(Mci.deleteTillConfirmation)
        .contains('h1', 'Are you sure you want to delete this till?')
        .should('be.visible');
      cy.get(Mci.deleteTillConfirmation).should(
        'contain.text',
        'You will lose any payments you have added and will need to start again.',
      );
      cy.get(Mci.confirmDeleteTillButton).should('be.visible').and('contain.text', 'Yes \u2013 delete till');
      cy.get(Mci.keepTillLink).should('be.visible').and('contain.text', 'No \u2013 go back');
    },
  );

  it('AC2, AC2a. should discard the till and payments and return to Manual cash input', { tags: TAGS }, () => {
    openConfirmation();
    cy.get(Mci.confirmDeleteTillButton).click();
    cy.get('@financeRouter').its('url').should('eq', createAllocateUrl);
    cy.contains('h1', 'Manual cash input').should('be.visible');
    cy.get('@finesMciStore').should((store) => {
      const mciStore = store as InstanceType<typeof FinesMciStore>;
      expect(mciStore.businessUnit()).to.be.null;
      expect(mciStore.tills()).to.be.empty;
      expect(mciStore.suspensePayment()).to.be.null;
      expect(mciStore.suspenseNote()).to.equal('');
    });
  });

  it('AC3, AC3a. should return to Till details with the till and payment retained', { tags: TAGS }, () => {
    openConfirmation();
    cy.get(Mci.keepTillLink).click();
    cy.get('@financeRouter').its('url').should('eq', detailsUrl);
    cy.get(Mci.tillDetails).contains('h1', 'Till details').should('be.visible');
    cy.get(Mci.tillPaymentRows).should('have.length', 1).and('contain.text', 'Suspense');
    assertDraftRetained();
  });

  it('AC3, AC3a. should return to Till details using the keyboard', { tags: TAGS }, () => {
    openConfirmation();
    cy.get(Mci.confirmDeleteTillButton).focus();
    cy.press(Cypress.Keyboard.Keys.TAB);
    cy.get(Mci.keepTillLink).should('be.focused');
    cy.press(Cypress.Keyboard.Keys.ENTER);
    cy.get('@financeRouter').its('url').should('eq', detailsUrl);
    cy.get(Mci.tillDetails).contains('h1', 'Till details').should('be.visible');
    assertDraftRetained();
  });

  it(
    'AC4. should request a browser warning on exit or refresh and retain the draft if cancelled',
    { tags: TAGS },
    () => {
      openConfirmation();
      cy.window().then((window) => {
        const event = new Event('beforeunload', { cancelable: true });
        expect(window.dispatchEvent(event)).to.be.false;
        expect(event.defaultPrevented).to.be.true;
      });
      cy.get(Mci.deleteTillConfirmation).should('be.visible');
      assertDraftRetained();
    },
  );
});

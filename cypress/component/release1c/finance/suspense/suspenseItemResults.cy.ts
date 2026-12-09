import { Router } from '@angular/router';
import { FinesSuspenseItemStore } from 'src/app/flows/fines/fines-suspense-item/stores/fines-suspense-item.store';
import { FINES_SUSPENSE_ITEM_ROUTING_TITLES } from 'src/app/flows/fines/fines-suspense-item/routing/constants/fines-suspense-item-routing-titles.constant';
import { SuspenseResultsLocators as Results } from '../../../../shared/selectors/suspense-results.locators';
import { RESULTS_COPY } from './constants/results.constant';
import { resultsPath, SEARCH_PATH } from './setup/results-paths';
import { FOUND_RESULTS_MOCK, LONG_REFERENCE, RESULTS_SEARCH_MOCK } from './mocks/results.mock';
import { interceptSummary, summaryPath } from './intercept/results.intercept';
import { setupResultsComponent } from './setup/SetupResultsComponent';

const buildTags = () => ['@JIRA-STORY:PO-9764', '@JIRA-EPIC:PO-9026', '@R1CSuspense'];

const assertRoute = (path: string): void => {
  cy.get<Router>('@suspenseRouter').should((router) => expect(router.url).to.equal(path));
};

describe('Suspense item results - not found', () => {
  beforeEach(() => {
    interceptSummary(RESULTS_SEARCH_MOCK.reference, 'initialLookup');
    cy.intercept('GET', '**/suspense-accounts/*/suspense-items/*/summary').as('summaryRequests');
    setupResultsComponent();
    cy.wait('@initialLookup');
  });

  it('AC1, AC2, AC6. should render the not-found result without item details or actions', { tags: buildTags() }, () => {
    assertRoute(resultsPath(RESULTS_SEARCH_MOCK.reference));
    cy.get(Results.heading).should('have.length', 1).and('have.text', RESULTS_COPY.notFound);
    cy.get(Results.reference).should('have.value', RESULTS_SEARCH_MOCK.reference);
    cy.get(Results.context).should('contain.text', RESULTS_SEARCH_MOCK.businessUnitName);
    cy.get(Results.page).should('contain.text', RESULTS_COPY.explanation);
    cy.get(Results.reasons).should(($reasons) => {
      expect([...$reasons].map((reason) => reason.textContent?.trim())).to.deep.equal(RESULTS_COPY.reasons);
    });
    cy.get(Results.found).should('not.exist');
    cy.get(Results.summaryDetails).should('not.exist');
    cy.get(Results.managementControls).should('not.exist');
    cy.title().should('equal', `OPAL - ${FINES_SUSPENSE_ITEM_ROUTING_TITLES.children.results}`);
    cy.injectAxe();
    cy.checkA11y(Results.page);
  });

  it(
    'AC3, AC4. should retry amended and unchanged references with fresh lookups in the retained BU',
    { tags: buildTags() },
    () => {
      const reference = '9876544';
      interceptSummary(reference, 'retryLookup');
      cy.get(Results.reference).clear().type(reference);
      cy.get(Results.search).click();
      cy.wait('@retryLookup').its('request.url').should('include', summaryPath(reference));
      assertRoute(resultsPath(reference));
      cy.get(Results.heading).should('have.text', RESULTS_COPY.notFound);
      cy.get(Results.reference).should('have.value', reference);
      cy.get(Results.search).click();
      cy.wait('@retryLookup');
      cy.get('@retryLookup.all').should('have.length', 2);
      cy.get(Results.heading).should('have.text', RESULTS_COPY.notFound);
      cy.get(Results.context).should('contain.text', RESULTS_SEARCH_MOCK.businessUnitName);
      cy.get<InstanceType<typeof FinesSuspenseItemStore>>('@suspenseStore').should((store) => {
        expect(store.searchCriteria()).to.deep.equal({ ...RESULTS_SEARCH_MOCK, reference });
        expect(store.unsavedChanges()).to.equal(false);
      });
    },
  );

  it('AC1b, AC3, AC4. should normalise a 7-digit retry and switch to the found result', { tags: buildTags() }, () => {
    interceptSummary(LONG_REFERENCE, 'foundLookup', FOUND_RESULTS_MOCK);
    cy.get(Results.reference).clear().type(`000${LONG_REFERENCE}`);
    cy.get(Results.search).click();
    cy.wait('@foundLookup').its('request.url').should('include', summaryPath(LONG_REFERENCE));
    assertRoute(resultsPath(LONG_REFERENCE));
    cy.get(Results.reference).should('have.value', LONG_REFERENCE);
    cy.get(Results.found).should('be.visible');
    cy.get(Results.heading).should(($heading) => {
      expect($heading.text().replace(/\s+/g, ' ').trim()).to.equal(
        `${FOUND_RESULTS_MOCK.business_unit_details!.business_unit_name} ${FOUND_RESULTS_MOCK.suspense_item_number}`,
      );
    });
    cy.get(Results.page).should('not.contain.text', RESULTS_COPY.notFound);
    cy.get(Results.page).should('not.contain.text', RESULTS_COPY.explanation);
    cy.get(Results.context).should('contain.text', RESULTS_SEARCH_MOCK.businessUnitName);
  });

  it(
    'AC5. should return to the real search page by keyboard with the selected BU restored',
    { tags: buildTags() },
    () => {
      cy.get(Results.back).focus();
      cy.press(Cypress.Keyboard.Keys.ENTER);
      assertRoute(SEARCH_PATH);
      cy.get(Results.searchHeading).should('have.text', 'Search for suspense item');
      cy.get(Results.businessUnit).should('have.value', RESULTS_SEARCH_MOCK.businessUnitName);
      cy.get(Results.searchReference).should('have.value', '');
      cy.get<InstanceType<typeof FinesSuspenseItemStore>>('@suspenseStore').should((store) => {
        expect(store.selectedBusinessUnitId()).to.equal(RESULTS_SEARCH_MOCK.businessUnitId);
        expect(store.selectedBusinessUnitName()).to.equal(RESULTS_SEARCH_MOCK.businessUnitName);
      });
    },
  );

  it(
    'AC3, AC6. should block an empty retry, focus its error link and recover using the keyboard',
    { tags: buildTags() },
    () => {
      const reference = '9876544';
      interceptSummary(reference, 'correctedLookup');
      cy.get(Results.reference).clear();
      cy.get(Results.search).click();
      cy.get(Results.errorSummary).should('be.visible').and('contain.text', 'There is a problem');
      cy.get(Results.referenceError).should('contain.text', RESULTS_COPY.required);
      cy.get(Results.errorLink).should('have.text', RESULTS_COPY.required).click();
      cy.get(Results.reference)
        .should('be.focused')
        .and('have.attr', 'aria-describedby', 'fsir_suspense_reference_number-error-message');
      assertRoute(resultsPath(RESULTS_SEARCH_MOCK.reference));
      cy.get('@summaryRequests.all').should('have.length', 1);
      cy.get('@correctedLookup.all').should('have.length', 0);
      cy.injectAxe();
      cy.checkA11y(Results.page);
      cy.get(Results.reference).type(reference);
      cy.press(Cypress.Keyboard.Keys.TAB);
      cy.get(Results.search).should('be.focused').type('{enter}');
      cy.wait('@correctedLookup');
      assertRoute(resultsPath(reference));
      cy.get(Results.errorSummary).should('not.exist');
      cy.get(Results.referenceError).should('not.exist');
      cy.get(Results.heading).should('have.text', RESULTS_COPY.notFound);
      cy.get(Results.context).should('contain.text', RESULTS_SEARCH_MOCK.businessUnitName);
    },
  );
});

import { SuspenseResultsLocators as Results } from '../../../../../shared/selectors/suspense-results.locators';
import { findBusinessUnitUser, requestLoggedInUserState } from '../user-state.actions';
import { SUSPENSE_SEARCH_RESULTS_MOCK, SUSPENSE_SEARCH_SUMMARIES } from '../../mocks/finance/suspense-search.mock';
import { SuspenseSearchLocators as L } from '../../../../../shared/selectors/suspense-search.locators';

// Permission IDs from the user-state contract, matching View/Manage Suspense Items.
const SUSPENSE_PERMISSION_IDS = [25, 26];

type BusinessUnitCatalogue = {
  refData: { business_unit_id: number; business_unit_name: string }[];
};

/** Search interactions and lookup outcomes integrated with the results route. */
export class SuspenseSearchActions {
  /** Opens the direct route because the Finance link is delivered by PO-9762. */
  public openSearch(): void {
    cy.intercept('GET', '**/suspense-accounts/*/suspense-items/*/summary').as('suspenseSummary');
    cy.visit('/fines/suspense-item/search');
  }

  /** Controls found-result responses; authentication and permitted BU retrieval remain live. */
  public prepareControlledSummaries(): void {
    cy.intercept('GET', '**/suspense-items/*/history', (request) => {
      const match = new URL(request.url).pathname.match(/\/suspense-items\/(\d+)\/history$/);
      const history = match && SUSPENSE_SEARCH_RESULTS_MOCK.historyById[Number(match[1])];
      if (!history) {
        throw new Error('Unexpected internal item ID in the controlled suspense history scenario');
      }
      request.reply({ statusCode: 200, body: structuredClone(history) });
    }).as('controlledSuspenseHistory');
    cy.intercept('GET', '**/mappings/source', structuredClone(SUSPENSE_SEARCH_RESULTS_MOCK.sourceMappings));
    cy.intercept('GET', '**/suspense-accounts/*/suspense-items/*/summary', (request) => {
      const match = new URL(request.url).pathname.match(/\/suspense-accounts\/(\d+)\/suspense-items\/(\d+)\/summary$/);
      const summary = match && SUSPENSE_SEARCH_SUMMARIES[`${match[1]}/${match[2]}`];
      if (!summary) {
        throw new Error('Unexpected BU/reference combination in the controlled suspense search scenario');
      }
      request.reply({ statusCode: 200, body: structuredClone(summary) });
    }).as('controlledSuspenseSummary');
  }

  /**
   * Selects a real permitted BU through the autocomplete.
   * @param name - Exact BU option to choose.
   */
  public selectBusinessUnit(name: string): void {
    cy.get(L.businessUnit).clear().type(name);
    cy.get(L.businessUnitOptions).contains('[role="option"]', name).click();
    cy.get(L.businessUnit).should('have.value', name);
  }

  /**
   * Starts a lookup through the UI; the scenario separately asserts the request contract.
   * @param reference - User-entered reference, including any leading zeroes under test.
   */
  public searchForReference(reference: string): void {
    cy.get(L.reference).clear().type(reference);
    cy.get(L.continueButton).click();
  }

  /**
   * Confirms the submitted criteria and their presentation on the real results page.
   * Does not claim that an intercepted response proves provider behaviour or results rendering.
   * @param businessUnitId - Expected selected or automatic BU ID.
   * @param reference - Expected normalised reference text without numeric conversion.
   */
  public assertControlledLookup(businessUnitId: number, reference: string): void {
    cy.wait('@controlledSuspenseSummary').then(({ request }) => {
      expect(request.method).to.equal('GET');
      expect(new URL(request.url).pathname).to.equal(
        `/opal-fines-service/suspense-accounts/${businessUnitId}/suspense-items/${reference}/summary`,
      );
    });
    const summary = SUSPENSE_SEARCH_SUMMARIES[`${businessUnitId}/${reference}`];
    expect(summary, 'controlled lookup has an expected results context').to.exist;
    cy.wait('@controlledSuspenseHistory').then(({ request }) => {
      expect(request.method).to.equal('GET');
      expect(new URL(request.url).pathname).to.equal(
        `/opal-fines-service/suspense-items/${summary.suspense_item_id}/history`,
      );
      expect(request.headers['business-unit-id']).to.equal(String(businessUnitId));
    });
    cy.location('pathname').should('eq', `/fines/suspense-item/${reference}/results`);
    cy.get(Results.reference).should('have.value', reference);
    cy.get(Results.context).should(
      'contain.text',
      `Searching items for ${summary.business_unit_details.business_unit_name}`,
    );
  }

  /**
   * Confirms that a second lookup retains the selected BU without another selection.
   * @param name - Expected selection after the lookup completes.
   */
  public assertRetainedBusinessUnit(name: string): void {
    cy.get(L.businessUnit).should('have.value', name);
  }

  /** Fails BU retrieval at the HTTP boundary to exercise the real resolver and shared error handler. */
  public openSearchWithUnavailableBusinessUnits(): void {
    cy.intercept(
      { method: 'GET', pathname: '/opal-fines-service/business-units' },
      {
        statusCode: 500,
        body: {
          retriable: false,
          title: 'Business units unavailable',
          detail: 'The business unit list could not be retrieved.',
          operation_id: 'po9763-business-units-unavailable',
        },
      },
    ).as('unavailableSuspenseBusinessUnits');
    this.openSearch();
  }

  /**
   * Asserts the authenticated user's single-BU presentation without stubbing permissions.
   * @param name - Expected business unit name from the test user's seeded membership.
   */
  public assertSingleBusinessUnit(name: string): void {
    cy.title().should('eq', 'OPAL - Search for suspense item');
    cy.get(L.singleBusinessUnit).should('be.visible').and('contain.text', name);
    cy.get(L.businessUnit).should('not.exist');
    cy.get(L.reference).should('be.visible').and('have.value', '');
  }

  /** Checks that the real resolved list exposes the multi-BU control rather than the read-only variant. */
  public assertMultipleBusinessUnits(): void {
    cy.title().should('eq', 'OPAL - Search for suspense item');
    cy.get(L.businessUnit).should('be.visible').and('have.value', '');
    cy.get(L.singleBusinessUnit).should('not.exist');
    cy.get(L.reference).should('be.visible').and('have.value', '');
  }

  /** Compares the complete live option list with user permissions, including an excluded BU. */
  public assertAuthorisedBusinessUnitOptions(): void {
    requestLoggedInUserState().then((userState) => {
      cy.request<BusinessUnitCatalogue>('/opal-fines-service/business-units').then(({ status, body }) => {
        expect(status).to.equal(200);
        expect(body.refData, 'live BU catalogue').to.be.an('array').and.not.be.empty;
        const permitted = body.refData.filter((unit) => {
          const permissions = findBusinessUnitUser(userState, unit.business_unit_id)?.['permissions'];
          return (
            Array.isArray(permissions) &&
            permissions.some((permission: { permission_id: number }) =>
              SUSPENSE_PERMISSION_IDS.includes(permission.permission_id),
            )
          );
        });
        const permittedNames = permitted.map((unit) => unit.business_unit_name);
        const excluded = body.refData.find((unit) => !permittedNames.includes(unit.business_unit_name));
        expect(permittedNames, 'multi-BU user has suspense permissions').to.have.length.greaterThan(1);
        expect(excluded, 'catalogue includes a BU without suspense permission').to.exist;

        cy.get(L.businessUnit).click();
        cy.get(L.businessUnitOptions)
          .find('[role="option"]')
          .should(($options) => {
            const names = [...$options].map((option) => option.textContent?.trim());
            expect(names, 'all and only authorised BUs, without duplicates').to.have.members(permittedNames);
            expect(names).to.have.length(permittedNames.length);
            expect(names, 'BU without suspense permission is excluded').not.to.include(excluded?.business_unit_name);
          });
        cy.get(L.businessUnit).should('have.value', '');
      });
    });
  }

  /** Submits the empty search to expose the page's validation state without requiring DB records. */
  public submitEmptySearch(): void {
    cy.get(L.continueButton).click();
  }

  /** Verifies inline and summary reference validation and the absence of a lookup. */
  public assertRequiredReference(): void {
    cy.get(L.errorSummaryHeading).should('have.text', 'There is a problem');
    cy.get(L.errorSummary).should('contain.text', 'Enter suspense reference number');
    cy.get(L.referenceError).should('be.visible').and('contain.text', 'Enter suspense reference number');
    cy.get('@suspenseSummary.all').should('have.length', 0);
  }

  /** Verifies the extra required selection error specific to multi-BU searches. */
  public assertRequiredBusinessUnit(): void {
    cy.get(L.errorSummary).should('contain.text', 'Select a business unit');
    cy.get(L.businessUnitError).should('be.visible').and('contain.text', 'Select a business unit');
  }
}

export const suspenseSearchActions = new SuspenseSearchActions();

import { SuspenseResultsLocators as Results } from '../../../../../shared/selectors/suspense-results.locators';
import { SuspenseSearchLocators as Search } from '../../../../../shared/selectors/suspense-search.locators';
import { SUSPENSE_RESULTS_MOCK } from '../../mocks/finance/suspense-results.mock';

const SEARCH_PATH = '/fines/suspense-item/search';

/** Results-journey interactions and observable outcome assertions. */
export class SuspenseResultsActions {
  /** Controls only summary responses; unknown criteria fail rather than silently returning no match. */
  public prepareNotFoundSummaries(): void {
    cy.intercept('GET', '**/suspense-accounts/*/suspense-items/*/summary', (request) => {
      const match = new URL(request.url).pathname.match(/\/suspense-accounts\/(\d+)\/suspense-items\/(\d+)\/summary$/);
      const key = match ? `${match[1]}/${match[2]}` : '';
      if (!SUSPENSE_RESULTS_MOCK.permittedLookups.some((lookup) => lookup === key)) {
        throw new Error(`Unexpected suspense lookup in controlled not-found scenario: ${key}`);
      }
      request.reply({ statusCode: 200, body: structuredClone(SUSPENSE_RESULTS_MOCK.emptySummary) });
    }).as('notFoundSummary');
  }

  /**
   * Opens the real search page and submits through the user's live BU autocomplete.
   * @param reference - Suspense reference entered on the initial search page.
   * @param businessUnit - Permitted business unit selected through the UI.
   */
  public startSearch(reference: string, businessUnit: string): void {
    cy.visit(SEARCH_PATH);
    cy.get(Search.page).should('be.visible');
    cy.get(Search.businessUnit).clear().type(businessUnit);
    cy.get(Search.businessUnitOptions).contains('[role="option"]', businessUnit).click();
    cy.get(Search.reference).type(reference);
    cy.get(Search.continueButton).click();
  }

  /**
   * Amends the results input and submits without visiting the search or Finance pages.
   * @param reference - Replacement suspense reference.
   */
  public retrySearch(reference: string): void {
    cy.get(Results.reference).clear().type(reference);
    cy.get(Results.search).click();
  }

  /**
   * Proves that the real UI sent the expected criteria and renders the same search context.
   * @param businessUnitId - Expected business unit ID in the summary request.
   * @param businessUnit - Expected business unit name in the results context.
   * @param reference - Expected submitted suspense reference.
   */
  public assertLookupAndContext(businessUnitId: number, businessUnit: string, reference: string): void {
    cy.wait('@notFoundSummary').then(({ request }) => {
      expect(request.method).to.equal('GET');
      expect(new URL(request.url).pathname).to.equal(
        `/opal-fines-service/suspense-accounts/${businessUnitId}/suspense-items/${reference}/summary`,
      );
    });
    cy.location('pathname').should('equal', `/fines/suspense-item/${reference}/results`);
    cy.get(Results.reference).should('have.value', reference);
    cy.get(Results.context).should('contain.text', `Searching items for ${businessUnit}`);
    cy.get(Results.found).should('not.exist');
  }

  /** Uses the page's Back control rather than browser history or a direct visit. */
  public backToSearch(): void {
    cy.get(Results.back).click();
  }

  /**
   * Checks the destination page's real restored selection, not only its heading.
   * @param businessUnit - Expected retained selection on returning to search.
   */
  public assertReturnedSearch(businessUnit: string): void {
    cy.location('pathname').should('equal', SEARCH_PATH);
    cy.get(Search.businessUnit).should('have.value', businessUnit);
    cy.get(Search.reference).should('have.value', '');
  }
}

export const suspenseResultsActions = new SuspenseResultsActions();

import { FinesFpuToPublishLocators as L } from '../../../../shared/selectors/fines-fpu-to-publish.locators';
import { createScopedLogger } from '../../../../support/utils/log.helper';

const log = createScopedLogger('FinesFpuToPublishActions');

/** Actions for the Fixed Penalty To publish page. */
export class FinesFpuToPublishActions {
  /** Intercepts the To publish draft-account request. */
  public monitorDraftAccountsRequest(): void {
    cy.intercept('GET', '**/opal-fines-service/draft-accounts**').as('getFpuDraftAccounts');
  }

  /** Supplies an empty VPFPO draft list independently of shared test data. */
  public stubEmptyDraftAccounts(): void {
    cy.intercept(
      { method: 'GET', pathname: '/opal-fines-service/draft-accounts', query: { source: 'VPFPO' } },
      { count: 0, summaries: [] },
    ).as('getFpuDraftAccounts');
  }

  /** Supplies submitted drafts for two business units in the signed-in user's request. */
  public stubPopulatedDraftAccounts(): void {
    cy.intercept(
      { method: 'GET', pathname: '/opal-fines-service/draft-accounts', query: { source: 'VPFPO' } },
      (request) => {
        const businessUnitIds = [...new Set(new URL(request.url).searchParams.getAll('business_unit').map(Number))];
        expect(businessUnitIds, 'business units available for publication').to.have.length.greaterThan(1);

        const summaries = [
          { businessUnitId: businessUnitIds[0], name: 'Eastshire' },
          { businessUnitId: businessUnitIds[0], name: 'Eastshire' },
          { businessUnitId: businessUnitIds[1], name: 'Westshire' },
        ].map(({ businessUnitId, name }, index) => ({
          business_unit_id: businessUnitId,
          draft_account_id: index + 1,
          account_status: 'Submitted',
          account_snapshot: { business_unit_name: name },
        }));

        request.reply({ count: summaries.length, summaries });
      },
    ).as('getFpuDraftAccounts');
  }

  /** Asserts that the To publish request uses the VPFPO source. */
  public assertDraftAccountsRequest(): void {
    cy.wait('@getFpuDraftAccounts').its('request.url').should('include', 'source=VPFPO');
  }

  /**
   * Asserts the rendered Business Unit names and ticket totals.
   * @param expectedRows - Expected rendered Business Unit rows.
   */
  public assertBusinessUnitRows(expectedRows: Array<{ name: string; tickets: number }>): void {
    log('assert', 'Checking To publish business-unit rows', { expectedRows });
    cy.get(L.rows).should('have.length', expectedRows.length);
    expectedRows.forEach(({ name, tickets }) => {
      cy.get(L.rows)
        .contains('td', name)
        .closest('tr')
        .within(() => {
          cy.get('td').last().should('have.text', String(tickets));
        });
    });
  }

  /** Asserts the empty To publish state contains no table or selection controls. */
  public assertEmptyState(): void {
    cy.contains('There are no tickets to register or publish.').should('be.visible');
    cy.get(L.table).should('not.exist');
    cy.get(L.selectAll).should('not.exist');
  }

  /**
   * Opens a Fixed Penalty Uploads tab by its visible label.
   * @param tabLabel - Tab label to open.
   */
  public openTab(tabLabel: 'Published' | 'Upload errors'): void {
    cy.get('nav a').contains(tabLabel).click();
  }

  /**
   * Asserts that the selected tab is represented by the expected URL fragment.
   * @param fragment - Expected URL hash fragment.
   */
  public assertTabFragment(fragment: 'published' | 'upload-errors'): void {
    cy.location('hash').should('eq', `#${fragment}`);
    cy.get('nav a[aria-current="page"]').should(
      'contain.text',
      fragment === 'published' ? 'Published' : 'Upload errors',
    );
  }

  /**
   * Selects and clears every displayed Business Unit using the header checkbox.
   * @param expectedNames - Displayed Business Unit names to verify.
   */
  public selectAndDeselectAllBusinessUnits(expectedNames: string[]): void {
    cy.get(L.selectAll).check();
    expectedNames.forEach((name) =>
      cy.get(L.rows).contains('td', name).closest('tr').find('input[type="checkbox"]').should('be.checked'),
    );
    cy.get(L.selectAll).uncheck();
    expectedNames.forEach((name) =>
      cy.get(L.rows).contains('td', name).closest('tr').find('input[type="checkbox"]').should('not.be.checked'),
    );
  }
}

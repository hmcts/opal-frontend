import { ConsolidatedAccountsLocators as L } from '../../../../../shared/selectors/account-details/account.consolidated-accounts.locators';

/** View-only interactions with consolidated accounts returned by the legacy service. */
export class LegacyConsolidatedAccountsActions {
  /** Opens the tab while observing the live request without replacing its response. */
  public openTab(): void {
    cy.intercept('GET', '**/defendant-accounts/*/consolidated-accounts').as('legacyConsolidatedAccounts');
    cy.get(L.tabLink, { timeout: 15000 }).should('be.visible').click();
    cy.wait('@legacyConsolidatedAccounts', { timeout: 15000 }).its('response.statusCode').should('eq', 200);
  }

  /**
   * Verifies live child rows and, where supplied, their fixture-backed account numbers and names.
   * @param expected - Expected seeded child accounts, in displayed order.
   */
  public assertChildAccounts(expected?: Array<{ accountNumber: string; name: string }>): void {
    cy.get(L.tabRoot, { timeout: 15000 }).should('be.visible');
    cy.get(L.activeTabLink).should('contain.text', 'Consolidated accounts');
    cy.get(L.tableRows).should('have.length.at.least', 1);
    if (expected) {
      cy.get(L.tableRows).should('have.length', expected.length);
      expected.forEach((account, index) => {
        cy.get(L.firstChildAccountLink(index))
          .should('be.visible')
          .invoke('text')
          .then((text) => expect(text.trim()).to.eq(account.accountNumber));
        cy.get(L.cell('name', index)).should('contain.text', account.name);
      });
    }
  }

  /** Opens the first live child, preserving its identity for an explicit outcome assertion. */
  public openFirstChild(): void {
    cy.get(L.firstChildAccountLink(0))
      .should('be.visible')
      .then(($link) => {
        const href = $link.attr('href');
        expect(href, 'child account link').to.be.a('string').and.not.be.empty;
        const url = new URL(href!, Cypress.config('baseUrl')!);
        const accountId = url.pathname.match(/\/defendant\/(\d+)\/details$/)?.[1];
        expect(accountId, 'child account ID').to.match(/^\d+$/);
        expect(url.hash, 'child account tab').to.eq('#at-a-glance');
        cy.wrap({ accountNumber: $link.text().trim(), pathname: url.pathname }, { log: false }).as(
          'legacySelectedChild',
        );
        cy.intercept('GET', `**/defendant-accounts/${accountId}/header-summary`).as('legacyChildHeader');
        cy.intercept('GET', `**/defendant-accounts/${accountId}/at-a-glance`).as('legacyChildAtAGlance');
        cy.wrap($link).invoke('removeAttr', 'target').click();
      });
    cy.wait('@legacyChildHeader', { timeout: 15000 }).its('response.statusCode').should('eq', 200);
    cy.wait('@legacyChildAtAGlance', { timeout: 15000 }).its('response.statusCode').should('eq', 200);
  }

  /** Verifies the opened record is the selected live child at its At a glance view. */
  public assertSelectedChild(): void {
    cy.get<{ accountNumber: string; pathname: string }>('@legacySelectedChild').then((child) => {
      cy.location('pathname').should('eq', child.pathname);
      cy.location('hash').should('eq', '#at-a-glance');
      cy.get(L.headerCaption, { timeout: 15000 }).should('be.visible').and('contain.text', child.accountNumber);
    });
  }
}

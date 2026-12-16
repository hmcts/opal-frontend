import { AutoEnforcementLocators as L } from '../../../../../shared/selectors/auto-enforcement/auto-enforcement.locators';
import { PrimaryNavigationLocators } from '../../../../../shared/selectors/primary-navigation.locators';
import { assertAuthenticatedEndpointStatus } from '../login.actions';

const CONFIG_PATH = '/fines/auto-enforcement/config';
const AMEND_PATH = '/fines/auto-enforcement/amend-values';
const ACCOUNT_TYPES_API = '/opal-fines-service/enforcement-accounts-types';
const UNSAVED_CHANGES_WARNING =
  'WARNING: Are you sure you want to leave this page? Any information you entered will be lost.';

/** Browser interactions for Amend enforcement values. */
export class AutoEnforcementActions {
  private originalValues: { minimum: string; highValue: string } | null = null;
  private restoreRequired = false;

  /** Opens the existing collection-order row without changing saved thresholds. */
  public openCollectionOrderAmendForm(): void {
    cy.visit(CONFIG_PATH);
    cy.get(L.collectionOrderChange).should('be.visible').click();
    cy.location('pathname').should('eq', AMEND_PATH);
    cy.get(L.amendForm).should('be.visible');
    cy.get(L.heading).should('contain.text', 'Adult - Collection order');
    cy.get(L.minimum).should('be.enabled');
    cy.get(L.highValue).should('be.enabled');
  }

  /** Exposes both field errors so Axe scans the rendered error state. */
  public showAmountValidationErrors(): void {
    cy.get(L.minimum).clear();
    cy.get(L.highValue).clear().type('abc');
    cy.get(L.save).click();
    cy.get(L.errorSummary).should('be.visible').and('contain.text', 'There is a problem');
    cy.get(L.errorSummary).should('contain.text', 'Enter a minimum enforcement value');
    cy.get(L.errorSummary).should(
      'contain.text',
      'Enter a high enforcement value in numbers between 0 and 9,999,999.99',
    );
  }

  /** Removes browser session state and verifies the server considers the user signed out. */
  public clearAuthenticatedSession(): void {
    cy.clearAllCookies();
    cy.clearAllLocalStorage();
    cy.clearAllSessionStorage();
    assertAuthenticatedEndpointStatus(401);
  }

  /** Attempts a deep link without entering through the Account types tab. */
  public openAmendFormDirectly(): void {
    cy.visit(`${AMEND_PATH}?enforcementAccountTypeId=2`);
  }

  /** Verifies that authentication redirection did not expose the protected editing controls. */
  public assertAmendFormHidden(): void {
    cy.get(L.amendForm).should('not.exist');
    cy.get(L.save).should('not.exist');
  }

  /** Captures the current values for cleanup without assuming any particular seeded thresholds. */
  public rememberOriginalValues(): void {
    this.originalValues = null;
    this.restoreRequired = false;
    cy.get(L.minimum)
      .invoke('val')
      .then((minimum) => {
        cy.get(L.highValue)
          .invoke('val')
          .then((highValue) => {
            this.originalValues = { minimum: String(minimum), highValue: String(highValue) };
          });
      });
  }

  /** Chooses valid amounts that always change the loaded minimum and require a real save. */
  public enterChangedValues(): void {
    cy.get(L.minimum)
      .invoke('val')
      .then((originalMinimum) => {
        const minimum = Number(originalMinimum) === 123.45 ? '124.45' : '123.45';
        cy.wrap({ minimum, highValue: '567.89' }).as('expectedEnforcementValues');
        cy.get(L.minimum).clear().type(minimum);
        cy.get(L.highValue).clear().type('567.89');
      });
  }

  /** Observes the real PATCH and keeps cleanup enabled even if a later assertion fails. */
  public saveToBackend(): void {
    cy.intercept('PATCH', ACCOUNT_TYPES_API).as('saveEnforcementValues');
    cy.then(() => {
      this.restoreRequired = true;
    });
    cy.get(L.save).click();
    cy.wait('@saveEnforcementValues').its('response.statusCode').should('eq', 200);
  }

  /** Checks the success notification and amounts returned to the selected account type row. */
  public assertSavedValues(): void {
    cy.location('pathname').should('eq', CONFIG_PATH);
    cy.get(L.successBanner).should('be.visible').and('contain.text', 'Enforcement values updated.');
    cy.get<{ minimum: string; highValue: string }>('@expectedEnforcementValues').then((expected) => {
      cy.get(L.collectionOrderMinimum).should('contain.text', `£${expected.minimum}`);
      cy.get(L.collectionOrderHighValue).should('contain.text', `£${expected.highValue}`);
    });
  }

  /** Reloads the document to discard client state, then verifies persisted amounts in the table and form. */
  public reloadAndAssertPersistedValues(): void {
    cy.reload();
    cy.get<{ minimum: string; highValue: string }>('@expectedEnforcementValues').then((expected) => {
      cy.get(L.collectionOrderMinimum).should('contain.text', `£${expected.minimum}`);
      cy.get(L.collectionOrderHighValue).should('contain.text', `£${expected.highValue}`);
      cy.get(L.collectionOrderChange).click();
      cy.get(L.minimum).should('have.value', expected.minimum);
      cy.get(L.highValue).should('have.value', expected.highValue);
    });
  }

  /** Restores the original national thresholds through the UI after the persistence scenario, including failures. */
  public restoreOriginalValues(): void {
    if (!this.restoreRequired || !this.originalValues) return;
    const original = this.originalValues;
    this.openCollectionOrderAmendForm();
    cy.get(L.minimum).clear().type(original.minimum);
    cy.get(L.highValue).clear();
    if (original.highValue) cy.get(L.highValue).type(original.highValue);
    cy.get(L.save).click();
    cy.location('pathname').should('eq', CONFIG_PATH);
    cy.get(L.collectionOrderChange).click();
    cy.get(L.minimum).should('have.value', original.minimum);
    cy.get(L.highValue).should('have.value', original.highValue);
    cy.then(() => {
      this.restoreRequired = false;
    });
  }

  /** Observes write requests so navigating away cannot silently save the edited thresholds. */
  public observeUnsavedValueRequests(): void {
    cy.intercept('PATCH', ACCOUNT_TYPES_API).as('unsavedEnforcementPatch');
  }

  /**
   * Registers a single confirmation response before attempting application navigation.
   * @param leave - Whether the user accepts leaving the editing screen.
   */
  public requestDepartureForSearch(leave: boolean): void {
    cy.then(() => {
      const confirmation = cy.stub().as(leave ? 'confirmEnforcementDeparture' : 'cancelEnforcementDeparture');
      confirmation.returns(leave);
      cy.once('window:confirm', confirmation);
      cy.get(PrimaryNavigationLocators.itemByText(PrimaryNavigationLocators.labels.search)).click();
    });
  }

  /** Verifies the required warning was declined and the unsaved form values remain intact. */
  public assertDepartureCancelled(): void {
    cy.get('@cancelEnforcementDeparture').should('have.been.calledOnceWithExactly', UNSAVED_CHANGES_WARNING);
    cy.location('pathname').should('eq', AMEND_PATH);
    cy.get<{ minimum: string; highValue: string }>('@expectedEnforcementValues').then((expected) => {
      cy.get(L.minimum).should('have.value', expected.minimum);
      cy.get(L.highValue).should('have.value', expected.highValue);
    });
    cy.get('@unsavedEnforcementPatch.all').should('have.length', 0);
    cy.get(L.successBanner).should('not.exist');
  }

  /** Verifies confirmed departure and a fresh return discard edits without changing the stored amounts. */
  public assertDepartureConfirmedAndEditsDiscarded(): void {
    cy.get('@confirmEnforcementDeparture').should('have.been.calledOnceWithExactly', UNSAVED_CHANGES_WARNING);
    cy.location('pathname').should('eq', '/fines/dashboard/search');
    cy.get(L.amendForm).should('not.exist');
    this.openCollectionOrderAmendForm();
    cy.then(() => {
      const original = this.originalValues;
      expect(original, 'original saved thresholds captured before editing').not.to.be.null;
      cy.get(L.minimum).should('have.value', original!.minimum);
      cy.get(L.highValue).should('have.value', original!.highValue);
    });
    cy.get('@unsavedEnforcementPatch.all').should('have.length', 0);
    cy.get(L.successBanner).should('not.exist');
  }
}

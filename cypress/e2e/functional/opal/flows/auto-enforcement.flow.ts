import { AutoEnforcementActions } from '../actions/auto-enforcement/auto-enforcement.actions';

/** Composes the persistence and unsaved-changes journeys using the shared page actions. */
export class AutoEnforcementFlow {
  private readonly actions = new AutoEnforcementActions();

  /** Opens a form and captures the values needed to restore this test's changes. */
  public preparePersistenceCheck(): void {
    this.actions.openCollectionOrderAmendForm();
    this.actions.rememberOriginalValues();
  }

  /** Changes and saves valid amounts through the UI and the real backend. */
  public saveChangedValues(): void {
    this.actions.enterChangedValues();
    this.actions.saveToBackend();
  }

  /** Verifies saved values and the success notification before refreshing the page. */
  public assertSavedValues(): void {
    this.actions.assertSavedValues();
  }

  /** Verifies saved amounts survive a full reload and populate the reopened form. */
  public assertPersistedValues(): void {
    this.actions.reloadAndAssertPersistedValues();
  }

  /** Restores saved thresholds even when the persistence scenario fails after submitting. */
  public restoreOriginalValues(): void {
    this.actions.restoreOriginalValues();
  }

  /** Records the saved values, makes unsaved edits and observes any unexpected writes. */
  public prepareUnsavedChangesCheck(): void {
    this.actions.openCollectionOrderAmendForm();
    this.actions.rememberOriginalValues();
    this.actions.observeUnsavedValueRequests();
    this.actions.enterChangedValues();
  }

  /** Declines the application warning when navigating to Search. */
  public declineDepartureForSearch(): void {
    this.actions.requestDepartureForSearch(false);
  }

  /** Verifies the cancelled departure retains edits and makes no write request. */
  public assertDepartureCancelled(): void {
    this.actions.assertDepartureCancelled();
  }

  /** Accepts the application warning when navigating to Search. */
  public confirmDepartureForSearch(): void {
    this.actions.requestDepartureForSearch(true);
  }

  /** Verifies returning to the form loads saved values rather than discarded edits. */
  public assertEditsDiscarded(): void {
    this.actions.assertDepartureConfirmedAndEditsDiscarded();
  }
}

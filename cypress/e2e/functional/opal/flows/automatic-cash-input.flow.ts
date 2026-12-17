import { AutomaticCashInputActions } from '../actions/automatic-cash-input.actions';

/**
 * Business journeys for Automatic Cash Input.
 */
export class AutomaticCashInputFlow {
  private readonly actions = new AutomaticCashInputActions();

  /**
   * Opens the Automatic Cash Input Select Business Units screen.
   */
  public openSelectBusinessUnits(): void {
    this.actions.openSelectBusinessUnits();
  }

  /** Selects one permitted business unit and allocates its available till. */
  public allocateOneTill(): void {
    this.actions.allocateTills();
  }

  /** Displays the allocation selection validation. */
  public submitAllocationWithoutSelection(): void {
    this.actions.allocateTills(1, 'no-selection');
  }

  /** Displays the allocation failure feedback. */
  public submitAllocationWithFailure(): void {
    this.actions.allocateTills(1, 'failure');
  }

  /** Selects all five available tills and submits them together. */
  public allocateFiveTills(): void {
    this.actions.allocateTills(5);
  }

  /** Confirms the Allocate success feedback and resulting empty state. */
  public assertTillAllocated(): void {
    this.actions.assertTillAllocated();
  }

  /** Confirms the acknowledgement and empty state after submitting five tills. */
  public assertFiveTillsAllocated(): void {
    this.actions.assertTillAllocated(5);
  }

  /** Opens the Cash List report summary list. */
  public openCashListReport(): void {
    this.actions.openCashListReport();
  }

  /**
   * Verifies the displayed BUs are restricted to the signed-in user's permission scope.
   */
  public assertOnlyPermittedBusinessUnitsAreDisplayed(): void {
    this.actions.assertOnlyPermittedBusinessUnitsAreDisplayed();
  }

  /**
   * Selects BUs and moves to Processing with deterministic eligible file data.
   */
  public selectBusinessUnitsAndContinueWithStubbedProcessFiles(): void {
    this.actions.selectBusinessUnitsAndContinueWithStubbedProcessFiles();
  }

  /**
   * Verifies Processing only renders files for the BUs selected earlier in the journey.
   */
  public assertOnlySelectedBusinessUnitFilesAreDisplayed(): void {
    this.actions.assertOnlySelectedBusinessUnitFilesAreDisplayed();
  }

  /**
   * Selects a file and moves from Processing to Confirm before processing.
   */
  public selectAProcessFileAndOpenConfirmProcess(): void {
    this.actions.selectAProcessFileAndOpenConfirmProcess();
  }

  /** Selects a business unit and loads deterministic ignored-file data. */
  public selectBusinessUnitsAndContinueWithStubbedIgnoredFiles(): void {
    this.actions.selectBusinessUnitsAndContinueWithStubbedIgnoredFiles();
  }

  /** Checks the ignored-files tab and follows its file-summary link. */
  public assertIgnoredFilesAndOpenFileSummary(): void {
    this.actions.assertIgnoredFilesAndOpenFileSummary();
  }
}

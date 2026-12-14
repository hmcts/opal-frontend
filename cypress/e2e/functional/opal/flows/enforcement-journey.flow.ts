import type { DataTable } from '@badeball/cypress-cucumber-preprocessor';
import { EnforcementJourneyActions } from '../actions/account-details/details.enforcement-journey.actions';
import { AccountDetailsEnforcementActions } from '../actions/account-details/details.enforcement.actions';
import { createEnforcementJourneyAccount } from '../../../../support/utils/enforcement-journey.setup';

/** Composes the live journeys without changing shared mocked or legacy scenarios. */
export class EnforcementJourneyFlow {
  private readonly actions = new EnforcementJourneyActions();
  private readonly enforcement = new AccountDetailsEnforcementActions();

  /**
   * Publishes scenario data and opens it as the required checker.
   * @param precondition Account state needed by the journey.
   */
  public prepareAccount(precondition: 'eligible' | 'bilingual' | 'held'): void {
    createEnforcementJourneyAccount(precondition);
    this.actions.openAccount();
    if (precondition === 'bilingual') this.actions.assertWelshBusinessUnit();
    this.actions.assertInitialPaymentTerms();
    if (precondition === 'held') {
      this.enforcement.assertEnforcementActionSummary('(NOENF)');
    } else {
      this.enforcement.assertNoOutstandingEnforcementActionMessage('There is no outstanding enforcement action.');
    }
  }

  /** Opens the live list of actions permitted for the current account. */
  public considerPermittedActions(): void {
    this.enforcement.openAddEnforcementActionForm();
    this.enforcement.assertAddEnforcementActionFormVisible();
  }

  /** Prepares COLLO from the permitted actions without submitting it. */
  public prepareCollectionOrder(): void {
    this.enforcement.selectEnforcementAction('COLLO');
    this.enforcement.submitAddEnforcementActionForm();
    this.actions.assertActionFormReady('COLLO');
  }

  /** Starts a new collection order from the account's enforcement overview. */
  public startCollectionOrder(): void {
    this.considerPermittedActions();
    this.prepareCollectionOrder();
  }

  /**
   * Adds a permitted withdrawal, retaining its confirmation for an explicit Then assertion.
   * @param reason Business reason for the action.
   */
  public addWithdrawal(reason: string): void {
    this.considerPermittedActions();
    this.enforcement.selectEnforcementAction('WDN');
    this.enforcement.submitAddEnforcementActionForm();
    this.actions.assertActionFormReady('WDN');
    this.enforcement.enterEnforcementActionReason(reason);
    this.enforcement.submitAddEnforcementActionForm();
  }

  /** Checks the user-visible confirmation while preserving the write check for the saved-outcome step. */
  public assertActionConfirmed(): void {
    this.enforcement.assertSuccessBannerText('Enforcement action added');
    this.enforcement.assertAddNewEnforcementActionFormVisible();
  }

  /**
   * Saves a prepared order without changing the existing payment terms.
   * @param table Business details, including both reserve-term versions when supplied.
   */
  public addPreparedCollectionOrder(table: DataTable): void {
    const values: Record<string, string> = {};
    const allowed = ['Reason', 'Collection type', 'Reserve terms', 'Reserve terms - Welsh version'];
    table.raw().forEach((row) => {
      const [label, value] = row;
      if (row.length !== 2 || !allowed.includes(label) || !value || Object.hasOwn(values, label)) {
        throw new Error(`Expected unique, supported collection order details: ${allowed.join(', ')}`);
      }
      values[label] = value;
    });
    if (!values['Reason'] || values['Collection type'] !== 'Not applicable') {
      throw new Error('Reason and Collection type "Not applicable" are required for this journey.');
    }
    const english = values['Reserve terms'];
    const welsh = values['Reserve terms - Welsh version'];
    if (Boolean(english) !== Boolean(welsh)) throw new Error('Both reserve-term language versions must be provided.');
    if (english && welsh) this.actions.enterBilingualReserveTerms(english, welsh);
    this.enforcement.chooseChangeExistingPaymentTerms('No');
    this.confirmCollectionOrder(values['Reason']);
  }

  /**
   * Proposes new terms on a prepared COLLO, keeping its expanded state available for accessibility checks.
   * @param amount Weekly instalment amount, starting fourteen days ahead.
   */
  public proposeWeeklyInstalments(amount: string): void {
    this.enforcement.chooseChangeExistingPaymentTerms('Yes');
    this.actions.enterWeeklyInstalments(amount);
  }

  /**
   * Adds a collection order with changed terms through the full selection and confirmation journey.
   * @param amount Weekly instalment amount, starting fourteen days ahead.
   * @param reason Business reason for the order.
   */
  public addCollectionOrderWithInstalments(amount: string, reason: string): void {
    this.startCollectionOrder();
    this.proposeWeeklyInstalments(amount);
    this.confirmCollectionOrder(reason);
  }

  /**
   * Confirms the prepared order and its proposed terms without resetting the selected payment choice.
   * @param reason Business reason for the order.
   */
  public confirmCollectionOrder(reason: string): void {
    this.enforcement.enterEnforcementActionReason(reason);
    this.enforcement.chooseCollectionType('Not applicable');
    this.enforcement.submitAddEnforcementActionForm();
  }

  /** Opens the existing hold's removal proposal for review. */
  public reviewHoldRemoval(): void {
    this.enforcement.openRemoveEnforcementHoldForm();
    this.enforcement.assertRemoveEnforcementHoldFormVisible();
  }

  /**
   * Removes the existing hold through the complete UI journey.
   * @param reason Reason to record as an account note.
   */
  public removeHold(reason: string): void {
    this.reviewHoldRemoval();
    this.confirmHoldRemoval(reason);
  }

  /**
   * Confirms the hold-removal proposal already under review.
   * @param reason Reason to record as an account note.
   */
  public confirmHoldRemoval(reason: string): void {
    this.enforcement.enterRemoveEnforcementHoldReason(reason);
    this.enforcement.clickRemoveEnforcementHoldButton('Remove');
  }

  /** Verifies the real hold-removal response and its user-visible confirmation. */
  public assertHoldRemovalConfirmed(): void {
    this.actions.assertSaveSucceeded('hold removal');
    this.enforcement.assertSuccessBannerText('Enforcement hold removed');
    this.enforcement.assertAddNewEnforcementActionFormVisible();
  }

  /** Completes the journey without adding another enforcement action. */
  public finishWithoutAnotherAction(): void {
    this.actions.chooseAdditionalAction('No');
    this.enforcement.assertEnforcementTabVisible();
  }

  /** Continues from the removal confirmation into the account's permitted next actions. */
  public continueWithAnotherAction(): void {
    this.actions.chooseAdditionalAction('Yes');
    this.enforcement.assertAddEnforcementActionFormVisible();
  }

  /**
   * Validates the scenario's expected values before checking saved UI and backend state.
   * @param table Independently specified business fields and values.
   */
  public assertReloadedAction(table: DataTable): void {
    const parameterNames: Record<string, string> = {
      Reason: 'reason',
      'Collection type': 'collectiontype',
      'Reserve terms': 'reserveterms',
      'Reserve terms - Welsh version': 'reserveterms_cy',
    };
    const expected: Record<string, string> = {};
    let resultId = '';
    const seen = new Set<string>();
    table.raw().forEach((row) => {
      const [label, value] = row;
      if (row.length !== 2 || !value || seen.has(label)) {
        throw new Error('Expected unique non-empty two-column enforcement details.');
      }
      seen.add(label);
      if (label === 'Enforcement action') {
        if (!['WDN', 'COLLO'].includes(value)) throw new Error(`Unsupported enforcement result: ${value}`);
        resultId = value;
      } else {
        const parameter = parameterNames[label];
        if (!parameter) throw new Error(`Unsupported enforcement detail: ${label}`);
        expected[parameter] = value;
      }
    });
    if (!resultId || !expected['reason']) throw new Error('Enforcement action and Reason are required.');
    this.actions.assertSaveSucceeded('action');
    this.actions.assertReloadedAction(resultId, expected);
  }
}

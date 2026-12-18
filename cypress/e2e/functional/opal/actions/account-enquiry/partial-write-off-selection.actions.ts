import { ACCOUNT_ENQUIRY_IMPOSITIONS_ELEMENTS as IMPOSITIONS } from '../../../../../shared/selectors/account-enquiry/account.enquiry.impositions.locators';
import { PARTIAL_WRITE_OFF_SELECTION_ELEMENTS as SELECTION } from '../../../../../shared/selectors/account-enquiry/partial-write-off-selection.locators';

/** Page interactions for the partial write-off checklist and its adjacent steps. */
export class PartialWriteOffSelectionActions {
  /**
   * Starts the selected write-off path from either form of the Impositions action.
   * @param type - The write-off option to select.
   */
  public openFromImpositions(type: 'full' | 'partial' = 'partial'): void {
    const actionButtons = `${IMPOSITIONS.standaloneActions}, ${IMPOSITIONS.menuItems}`;
    const writeOffLabel = /^Write off$/;

    cy.contains(actionButtons, writeOffLabel).then(($action) => {
      if ($action.closest(IMPOSITIONS.actionsMenu).prop('hidden')) {
        cy.get(IMPOSITIONS.actionsMenuToggle).click();
      }
    });
    cy.contains(actionButtons, writeOffLabel).click();
    cy.get(type === 'full' ? SELECTION.fullType : SELECTION.partialType).check();
    cy.get(SELECTION.typeContinue).click();
  }

  /** Submits the current selection, including an empty selection when testing validation. */
  public continueFromChecklist(): void {
    cy.get(SELECTION.selectionContinue).click();
  }

  /** Selects the first eligible imposition using the keyboard. */
  public chooseFirstEligibleImposition(): void {
    cy.get(SELECTION.eligibleImpositionCheckbox).first().focus().should('be.focused');
    cy.press(Cypress.Keyboard.Keys.SPACE);
  }

  /** Returns to the checklist using the amount step's Back link. */
  public returnFromAmountEntry(): void {
    cy.get(SELECTION.amountBackLink).click();
  }

  /** Verifies that the first eligible imposition is still selected after returning. */
  public assertFirstEligibleImpositionChecked(): void {
    cy.get(SELECTION.eligibleImpositionCheckbox).first().should('be.checked');
  }

  /** Leaves the checklist using its Cancel link. */
  public cancelSelection(): void {
    cy.contains(SELECTION.cancelLink, /^Cancel$/).click();
  }
}

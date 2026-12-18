import { Then, When } from '@badeball/cypress-cucumber-preprocessor';
import { PartialWriteOffSelectionActions } from '../../../e2e/functional/opal/actions/account-enquiry/partial-write-off-selection.actions';

const selection = new PartialWriteOffSelectionActions();

When('I continue to partial write-off selection from Impositions', () => {
  selection.openFromImpositions();
});

When('I continue from the write-off impositions checklist', () => {
  selection.continueFromChecklist();
});

When('I choose the first eligible imposition for write-off', () => {
  selection.chooseFirstEligibleImposition();
});

When('I go back from partial write-off amount entry', () => {
  selection.returnFromAmountEntry();
});

Then('the first eligible imposition should still be checked', () => {
  selection.assertFirstEligibleImpositionChecked();
});

When('I cancel write-off imposition selection', () => {
  selection.cancelSelection();
});

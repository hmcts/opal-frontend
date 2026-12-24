import { Then, When } from '@badeball/cypress-cucumber-preprocessor';
import { AutomaticCashInputSummaryActions } from '../../e2e/functional/opal/actions/automatic-cash-input-summary.actions';

const actions = (): AutomaticCashInputSummaryActions => new AutomaticCashInputSummaryActions();

When('I open the controlled {string} processing summary from its tab', (mode: string) => {
  actions().open(summaryMode(mode));
});

Then('the selected {string} processing summary is displayed without changing payments', (mode: string) => {
  actions().expectReport(summaryMode(mode));
});

When('I print the processing summary using the keyboard', () => {
  actions().printWithKeyboard();
});

Then('the browser print function is called once for the processing summary', () => {
  actions().expectPrintedOnce();
});

When('I return from the processing summary using the keyboard', () => {
  actions().goBack();
});

Then('I return to the originating tab for the {string} processing summary without confirmation', (mode: string) => {
  actions().expectReturned(summaryMode(mode));
});

/**
 * Rejects unsupported Gherkin modes rather than silently opening a different report.
 * @param mode Version supplied by the scenario.
 * @returns The validated summary version.
 */
function summaryMode(mode: string): 'Till' | 'File' {
  if (mode !== 'Till' && mode !== 'File') throw new Error(`Unknown processing summary mode: ${mode}`);
  return mode;
}

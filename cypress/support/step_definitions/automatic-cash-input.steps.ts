import { Then, When } from '@badeball/cypress-cucumber-preprocessor';
import { AutomaticCashInputFlow } from '../../e2e/functional/opal/flows/automatic-cash-input.flow';

const automaticCashInputFlow = () => new AutomaticCashInputFlow();

When('I open Automatic Cash Input Select Business Units', () => {
  automaticCashInputFlow().openSelectBusinessUnits();
});

When('I allocate one available till', () => {
  automaticCashInputFlow().allocateOneTill();
});

When('I request allocation without selecting a till', () => {
  automaticCashInputFlow().submitAllocationWithoutSelection();
});

When('allocation of an available till fails', () => {
  automaticCashInputFlow().submitAllocationWithFailure();
});

When('I select and allocate all five available tills', () => {
  automaticCashInputFlow().allocateFiveTills();
});

Then('the till is acknowledged as allocated and no longer available', () => {
  automaticCashInputFlow().assertTillAllocated();
});

Then('all five tills are acknowledged as being allocated and no longer available', () => {
  automaticCashInputFlow().assertFiveTillsAllocated();
});

Then('I can open the Cash List report summary list', () => {
  automaticCashInputFlow().openCashListReport();
});

Then('only business units with Process and allocate payments permission are displayed', () => {
  automaticCashInputFlow().assertOnlyPermittedBusinessUnitsAreDisplayed();
});

When('I select business units and continue to Processing', () => {
  automaticCashInputFlow().selectBusinessUnitsAndContinueWithStubbedProcessFiles();
});

Then('only files for the selected business units are displayed', () => {
  automaticCashInputFlow().assertOnlySelectedBusinessUnitFilesAreDisplayed();
});

When('I select a Process file and open Confirm before processing', () => {
  automaticCashInputFlow().selectAProcessFileAndOpenConfirmProcess();
});

When('I select a business unit and continue to Ignored files', () => {
  automaticCashInputFlow().selectBusinessUnitsAndContinueWithStubbedIgnoredFiles();
});

Then('I can view ignored files from the last 14 days and open their File Summary', () => {
  automaticCashInputFlow().assertIgnoredFilesAndOpenFileSummary();
});

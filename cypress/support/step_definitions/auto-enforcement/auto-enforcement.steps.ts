import { After, Given, Then, When } from '@badeball/cypress-cucumber-preprocessor';
import { AutoEnforcementActions } from '../../../e2e/functional/opal/actions/auto-enforcement/auto-enforcement.actions';
import { AutoEnforcementFlow } from '../../../e2e/functional/opal/flows/auto-enforcement.flow';

const autoEnforcement = new AutoEnforcementActions();
const autoEnforcementFlow = new AutoEnforcementFlow();

When('I amend the Adult collection order enforcement values', () => {
  autoEnforcement.openCollectionOrderAmendForm();
});

When('both enforcement amounts have validation errors', () => {
  autoEnforcement.showAmountValidationErrors();
});

Given('I do not have an authenticated Opal session', () => {
  autoEnforcement.clearAuthenticatedSession();
});

When('I attempt direct access to Amend enforcement values', () => {
  autoEnforcement.openAmendFormDirectly();
});

Then('the Amend enforcement values form is not available', () => {
  autoEnforcement.assertAmendFormHidden();
});

Given('I am amending enforcement values with their original amounts recorded', () => {
  autoEnforcementFlow.preparePersistenceCheck();
});

When('I save different valid enforcement values', () => {
  autoEnforcementFlow.saveChangedValues();
});

Then('the changed enforcement values are displayed with a success message', () => {
  autoEnforcementFlow.assertSavedValues();
});

Then('the changed enforcement values remain available after refreshing', () => {
  autoEnforcementFlow.assertPersistedValues();
});

Given('I have unsaved enforcement value changes', () => {
  autoEnforcementFlow.prepareUnsavedChangesCheck();
});

When('I decline the warning about leaving Amend enforcement values for Search', () => {
  autoEnforcementFlow.declineDepartureForSearch();
});

Then('I remain on Amend enforcement values with my edits retained and nothing saved', () => {
  autoEnforcementFlow.assertDepartureCancelled();
});

When('I confirm the warning about leaving Amend enforcement values for Search', () => {
  autoEnforcementFlow.confirmDepartureForSearch();
});

Then('I return to the saved enforcement values without the discarded edits', () => {
  autoEnforcementFlow.assertEditsDiscarded();
});

After({ tags: '@restoreEnforcementValues' }, () => {
  autoEnforcementFlow.restoreOriginalValues();
});

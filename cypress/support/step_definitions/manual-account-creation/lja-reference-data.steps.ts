import { Given, When, Then, After, DataTable } from '@badeball/cypress-cucumber-preprocessor';
import { ManualReviewAccountActions } from '../../../e2e/functional/opal/actions/manual-account-creation/review-account.actions';
import { ManualAccountCreationFlow } from '../../../e2e/functional/opal/flows/manual-account-creation.flow';
import { createLjaReferenceData, CreatedLja, deleteLjaReferenceData } from '../../utils/lja-reference-data';

const scenarioLjaAlias = 'scenarioLjaReferenceData';
let createdLja: CreatedLja | undefined;

Given('a new LJA reference data record is created through the backend support endpoint', () => {
  createLjaReferenceData().then((lja) => {
    createdLja = lja;
    cy.wrap(lja).as(scenarioLjaAlias);
  });
});

When(
  'I complete manual account creation using the newly created LJA and following fields and defaults:',
  (table: DataTable) => {
    cy.get<CreatedLja>(`@${scenarioLjaAlias}`).then(({ name }) => {
      new ManualAccountCreationFlow().completeManualAccountWithSeededLja(table.raw(), name);
    });
  },
);

Then('the newly created LJA is shown in the manual review Court details summary', () => {
  cy.get<CreatedLja>(`@${scenarioLjaAlias}`).then(({ name }) => {
    new ManualReviewAccountActions().assertSummaryList('courtDetails', [
      { label: 'Sending area or Local Justice Area (LJA)', value: name },
    ]);
  });
});

After({ tags: '@LjaBackendTestData' }, () => {
  if (!createdLja) return;
  return deleteLjaReferenceData(createdLja).then(() => {
    createdLja = undefined;
  });
});

import { Given, When, Then, After } from '@badeball/cypress-cucumber-preprocessor';
import { ManualCourtDetailsActions } from '../../../e2e/functional/opal/actions/manual-account-creation/court-details.actions';
import { createLjaReferenceData, CreatedLja, deleteLjaReferenceData } from '../../utils/lja-reference-data';

const scenarioLjaAlias = 'scenarioLjaReferenceData';
let createdLja: CreatedLja | undefined;

Given('a new LJA reference data record is created through the backend support endpoint', () => {
  createLjaReferenceData().then((lja) => {
    createdLja = lja;
    cy.wrap(lja).as(scenarioLjaAlias);
  });
});

When('I select the newly created LJA in Court details', () => {
  cy.get<CreatedLja>(`@${scenarioLjaAlias}`).then(({ name }) => {
    new ManualCourtDetailsActions().setFieldValue('lja', name);
  });
});

Then('the newly created LJA is displayed as selected in Court details', () => {
  cy.get<CreatedLja>(`@${scenarioLjaAlias}`).then(({ name }) => {
    new ManualCourtDetailsActions().assertFieldValue('lja', name);
  });
});

After({ tags: '@LjaBackendTestData' }, () => {
  if (!createdLja) return;
  deleteLjaReferenceData(createdLja).then(() => {
    createdLja = undefined;
  });
});

import { Given, Then, When } from '@badeball/cypress-cucumber-preprocessor';
import type { DataTable } from '@badeball/cypress-cucumber-preprocessor';
import { FinesFpuToPublishActions } from '../../e2e/functional/opal/actions/fines-fpu-to-publish.actions';
import { log } from '../utils/log.helper';

const toPublish = (): FinesFpuToPublishActions => new FinesFpuToPublishActions();

When('I monitor the Fixed Penalty To publish draft accounts request', () => {
  toPublish().monitorDraftAccountsRequest();
});

Given('no VPFPO draft accounts are awaiting publication', () => {
  toPublish().stubEmptyDraftAccounts();
});

Given('VPFPO draft accounts are awaiting publication for two business units', () => {
  toPublish().stubPopulatedDraftAccounts();
});

Then('the Fixed Penalty To publish request uses source {string}', (source: string) => {
  log('assert', 'Checking Fixed Penalty To publish request source', { source });
  toPublish().assertDraftAccountsRequest();
});

Then('I see these Fixed Penalty To publish business units:', (dataTable: DataTable) => {
  const expectedRows = dataTable.hashes().map((row) => ({
    name: row['name'],
    tickets: Number(row['tickets']),
  }));
  toPublish().assertBusinessUnitRows(expectedRows);
});

Then('I see the empty Fixed Penalty To publish state', () => {
  toPublish().assertEmptyState();
});

When('I open the Fixed Penalty Uploads tab {string}', (tabLabel: 'Published' | 'Upload errors') => {
  toPublish().openTab(tabLabel);
});

Then('the Fixed Penalty Uploads URL fragment is {string}', (fragment: 'published' | 'upload-errors') => {
  toPublish().assertTabFragment(fragment);
});

When('I select and deselect all Fixed Penalty To publish business units:', (dataTable: DataTable) => {
  const names = dataTable.hashes().map((row) => row['name']);
  toPublish().selectAndDeselectAllBusinessUnits(names);
});

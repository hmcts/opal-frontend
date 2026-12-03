import { Then, When } from '@badeball/cypress-cucumber-preprocessor';
import { suspenseSearchActions } from '../../../e2e/functional/opal/actions/finance/suspense-search.actions';

When('I open the suspense item search page', () => {
  suspenseSearchActions.openSearch();
});

Then('the suspense search displays only business unit {string}', (name: string) => {
  suspenseSearchActions.assertSingleBusinessUnit(name);
});

Then('the suspense search requires a business unit selection', () => {
  suspenseSearchActions.assertMultipleBusinessUnits();
});

When('I submit the suspense search without criteria', () => {
  suspenseSearchActions.submitEmptySearch();
});

Then('the suspense search requires a reference without starting a lookup', () => {
  suspenseSearchActions.assertRequiredReference();
});

Then('the suspense search also shows a required business unit error', () => {
  suspenseSearchActions.assertRequiredBusinessUnit();
});

When('I open the suspense item search while business units are unavailable', () => {
  suspenseSearchActions.openSearchWithUnavailableBusinessUnits();
});

When('the suspense summary service provides controlled search records', () => {
  suspenseSearchActions.prepareControlledSummaries();
});

When('I select suspense search business unit {string}', (name: string) => {
  suspenseSearchActions.selectBusinessUnit(name);
});

When('I search for suspense reference {string}', (reference: string) => {
  suspenseSearchActions.searchForReference(reference);
});

Then(
  'the suspense lookup uses business unit {int} and reference {string}',
  (businessUnitId: number, reference: string) => {
    suspenseSearchActions.assertControlledLookup(businessUnitId, reference);
  },
);

Then('the suspense search retains business unit {string}', (name: string) => {
  suspenseSearchActions.assertRetainedBusinessUnit(name);
});

Then('the suspense search offers all and only business units authorised for suspense', () => {
  suspenseSearchActions.assertAuthorisedBusinessUnitOptions();
});

import { Given, Then, When } from '@badeball/cypress-cucumber-preprocessor';
import { suspenseResultsActions } from '../../../e2e/functional/opal/actions/finance/suspense-results.actions';

Given('the suspense summary service returns controlled not-found results', () => {
  suspenseResultsActions.prepareNotFoundSummaries();
});

When(
  'I search for suspense reference {string} in business unit {string}',
  (reference: string, businessUnit: string) => {
    suspenseResultsActions.startSearch(reference, businessUnit);
  },
);

When('I retry the suspense search with reference {string}', (reference: string) => {
  suspenseResultsActions.retrySearch(reference);
});

Then(
  'the suspense lookup and results use business unit {int} named {string} and reference {string}',
  (businessUnitId: number, businessUnit: string, reference: string) => {
    suspenseResultsActions.assertLookupAndContext(businessUnitId, businessUnit, reference);
  },
);

When('I return from suspense results using Back', () => {
  suspenseResultsActions.backToSearch();
});

Then('the returned suspense search has business unit {string} retained', (businessUnit: string) => {
  suspenseResultsActions.assertReturnedSearch(businessUnit);
});

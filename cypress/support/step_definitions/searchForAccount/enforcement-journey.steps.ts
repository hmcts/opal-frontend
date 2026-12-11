import { After, Before, Given, Then, When, type DataTable } from '@badeball/cypress-cucumber-preprocessor';
import { EnforcementJourneyFlow } from '../../../e2e/functional/opal/flows/enforcement-journey.flow';
import { EnforcementJourneyActions } from '../../../e2e/functional/opal/actions/account-details/details.enforcement-journey.actions';
import { cleanupEnforcementJourneyAccount } from '../../utils/enforcement-journey.setup';

const flow = new EnforcementJourneyFlow();
const actions = new EnforcementJourneyActions();

Before({ tags: '@enforcementJourneyAccount' }, () => {
  Cypress.env('lastDraftAccountId', null);
});

After({ tags: '@enforcementJourneyAccount' }, () => cleanupEnforcementJourneyAccount());

Given('a published defendant account in BU 36 has existing payment terms', () => flow.prepareAccount('eligible'));

Given('a published defendant account in BU 36 uses English and Welsh', () => flow.prepareAccount('bilingual'));

Given('a published defendant account in BU 36 has a NOENF enforcement hold', () => flow.prepareAccount('held'));

When('I add a WDN enforcement action with reason {string}', (reason: string) => flow.addWithdrawal(reason));

When('I propose a collection order for the defendant', () => flow.startCollectionOrder());

When('I prepare a collection order from the permitted actions', () => flow.prepareCollectionOrder());

Then('English and Welsh reserve terms are available for the collection order', () =>
  actions.assertWelshFieldsDisplayed(),
);

When('I propose reserve terms {string} in English and {string} in Welsh', (english: string, welsh: string) =>
  actions.enterBilingualReserveTerms(english, welsh),
);

When('I add the prepared collection order with these details:', (table: DataTable) =>
  flow.addPreparedCollectionOrder(table),
);

When(
  'I add a collection order with weekly instalments of {string} starting in fourteen days and reason {string}',
  (amount: string, reason: string) => flow.addCollectionOrderWithInstalments(amount, reason),
);

When('I propose weekly instalments of {string} starting in fourteen days for the collection order', (amount: string) =>
  flow.proposeWeeklyInstalments(amount),
);

When('I review removal of the enforcement hold', () => flow.reviewHoldRemoval());

When('I remove the enforcement hold for reason {string}', (reason: string) => flow.removeHold(reason));

When('I confirm the proposed hold removal with reason {string}', (reason: string) => flow.confirmHoldRemoval(reason));

Then('the enforcement action is confirmed', () => flow.assertActionConfirmed());

Then('the enforcement hold removal is confirmed', () => flow.assertHoldRemovalConfirmed());

When('I finish without adding another enforcement action', () => flow.finishWithoutAnotherAction());

When('I continue with another enforcement action', () => flow.continueWithAnotherAction());

Then('the enforcement action and its details remain correct after reloading:', (table: DataTable) =>
  flow.assertReloadedAction(table),
);

Then('the account retains weekly instalments of £{int} after reloading', (amount: number) =>
  actions.assertReloadedWeeklyInstalments(amount),
);

Then('the account remains free of enforcement holds after reloading', () => actions.assertReloadedHoldRemoved());

Then('the account retains the removal note {string} after reloading', (reason: string) =>
  actions.assertReloadedRemovalNote(reason),
);

Then('no additional enforcement action has been added', () => actions.assertNoAdditionalAction());

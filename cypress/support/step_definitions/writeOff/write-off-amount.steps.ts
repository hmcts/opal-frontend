import { Given, Then, When } from '@badeball/cypress-cucumber-preprocessor';
import { PartialWriteOffSelectionActions } from '../../../e2e/functional/opal/actions/account-enquiry/partial-write-off-selection.actions';
import { WriteOffAmountActions } from '../../../e2e/functional/opal/actions/account-enquiry/write-off-amount.actions';
import { WRITE_OFF_AMOUNT_ELEMENTS as AMOUNT } from '../../../shared/selectors/account-enquiry/write-off-amount.locators';

const amount = new WriteOffAmountActions();
const selection = new PartialWriteOffSelectionActions();

Given('I watch the account write-off requests', () => amount.watchRequests());
Given('I remember the impositions before write-off', () => amount.rememberImpositions());
When('I continue to full write-off amount from Impositions', () => selection.openFromImpositions('full'));
When('I choose two eligible impositions for write-off', () => amount.chooseTwoRows());
When('I enter the partial write-off amounts', () => amount.enterPartialAmounts());
When('I enter an admin write-off reason and details', () => amount.enterReasonAndDetails());
When('I submit the write-off amount form', () => amount.submit());
Then('the full write-off form shows a read-only balance', () => {
  cy.get(AMOUNT.balance).should('contain.text', '£').find('input').should('not.exist');
  cy.get(AMOUNT.amounts).should('not.exist');
});
Then('the {word} write-off is committed and I return to Impositions', (type: 'full' | 'partial') =>
  amount.confirmCommit(type),
);
Then('only the selected impositions have received their write-off amounts', () => amount.checkPartialReadback());
Then('the full write-off details appear in History and Notes', () => amount.checkDetailsReadback());
When('I follow the first amount validation error by keyboard', () => amount.followFirstAmountError());

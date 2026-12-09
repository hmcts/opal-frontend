import { Then, When } from '@badeball/cypress-cucumber-preprocessor';
import { ManualCashInputCheckPaymentActions } from '../../e2e/functional/opal/actions/manual-cash-input-check-payment.actions';

When(
  'I continue to Check Payment with amount {string}, payer {string} and method {string}',
  (amount: string, payer: string, method: string) => {
    new ManualCashInputCheckPaymentActions().continueToCheckPayment(amount, payer, method);
  },
);

Then('I see the Check Payment overpayment alert', () => {
  new ManualCashInputCheckPaymentActions().assertOverpaymentVisible();
});

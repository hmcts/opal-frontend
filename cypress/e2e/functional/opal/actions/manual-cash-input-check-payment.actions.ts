import { ManualCashInputLocators as Mci } from '../../../../shared/selectors/finance.locators';

/** Interactions for the criminal Check Payment journey. */
export class ManualCashInputCheckPaymentActions {
  /**
   * Completes Payment Details and opens Check Payment with the chosen payment data.
   * @param amount - Payment amount in pounds.
   * @param payer - Selected payer type.
   * @param method - Selected payment method.
   */
  public continueToCheckPayment(amount: string, payer: string, method: string): void {
    cy.get(Mci.criminalPaymentDetails.amount).clear().type(amount);
    cy.get(Mci.criminalPaymentDetails.payerRadio(payer)).check({ force: true });
    if (payer === 'thirdParty') cy.get(Mci.criminalPaymentDetails.thirdPartyName).type('Example Payer');
    cy.get(Mci.criminalPaymentDetails.methodRadio(method)).check({ force: true });
    if (method === 'creditTransfer') cy.get(Mci.criminalPaymentDetails.sourceRadio('allpay')).check({ force: true });
    cy.get(Mci.continueButton).click();
    cy.location('pathname').should('eq', '/fines/manual-cash-input/create/till/check-payment');
    cy.get(Mci.criminalCheckPayment.page).should('be.visible');
    cy.get(Mci.criminalCheckPayment.page).contains('h1', 'Check payment').should('be.visible');
  }

  /** Confirms the overpayment alert is present before scanning that state. */
  public assertOverpaymentVisible(): void {
    cy.get(Mci.criminalCheckPayment.overpayment).should('be.visible').and('contain.text', 'overpayment');
  }
}

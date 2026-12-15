import { FinesMciStore } from 'src/app/flows/fines/fines-mci/stores/fines-mci.store';
import { IFinesMciCriminalPayment } from 'src/app/flows/fines/fines-mci/stores/interfaces/fines-mci.interface';
import { ManualCashInputLocators as Mci } from '../../../shared/selectors/finance.locators';
import { MCI_CONFIRM_COMPANY_MOCK, MCI_CONFIRM_INDIVIDUAL_MOCK } from './mocks/manual-cash-input-confirm-account.mock';
import { MCI_CRIMINAL_URL, openMciAccount } from './setup/SetupMciAccount';

const TAGS = ['@JIRA-STORY:PO-3533', '@JIRA-LABEL:manual-cash-input', '@JIRA-EPIC:PO-2439', '@R1CFinancialMovements'];
const CHECK_URL = '/fines/manual-cash-input/create/till/check-payment';
const TILL_URL = '/fines/manual-cash-input/create/till/details';
const WARNING = 'WARNING: Are you sure you want to leave this page? Any information you entered will be lost.';
const PAGE = '#fines-mci-check-payment';
const ROW = '.govuk-summary-list__row';

const openCheckPayment = (company = false, amount = '25.00', balance?: number): void => {
  const account = structuredClone(company ? MCI_CONFIRM_COMPANY_MOCK : MCI_CONFIRM_INDIVIDUAL_MOCK);
  if (balance !== undefined) account.account_balance = balance;
  openMciAccount(account, { realCriminalCheckPayment: true });
  cy.get(Mci.account.confirm).click();
  cy.get(Mci.criminalPaymentDetails.amount).type(amount);
  cy.get(Mci.criminalPaymentDetails.payerRadio('defendant')).check({ force: true });
  cy.get(Mci.criminalPaymentDetails.methodRadio('notesCoins')).check({ force: true });
  cy.get(Mci.continueButton).click();
  cy.get(PAGE).should('be.visible');
};

const updatePayment = (changes: Partial<IFinesMciCriminalPayment>): void => {
  cy.get('@finesMciStore').then((store) => {
    const mci = store as InstanceType<typeof FinesMciStore>;
    mci.setCriminalPayment({ ...mci.criminalPayment()!, ...changes });
  });
};

const row = (label: string) =>
  cy
    .get(PAGE)
    .contains(`${ROW} dt`, new RegExp(`^${label}$`))
    .parent();
const assertValue = (label: string, value: string): void => {
  row(label).find('.govuk-summary-list__value').should('have.text', value);
};

describe('PO-3533 - Manual Cash Input criminal Check Payment', () => {
  it('(AC1, AC1b) continues from Payment Details and displays the individual payment summary', { tags: TAGS }, () => {
    openCheckPayment();
    cy.get('@financeRouter').its('url').should('eq', CHECK_URL);
    cy.get(PAGE).find('h1').should('have.text', 'Check payment');
    cy.get('@finesMciStore').then((store) => {
      cy.get(PAGE)
        .find('.govuk-caption-l')
        .should('have.text', (store as InstanceType<typeof FinesMciStore>).businessUnit()!.business_unit_name);
    });
    assertValue('Defendant', 'Alex Morgan EXAMPLE (130001BU)');
    assertValue('Amount', '£25.00');
    assertValue('Payment received from', 'Defendant');
    assertValue('Method of payment', 'Notes and coins');
    assertValue('Payment reference', '—');
    cy.get(PAGE).contains(`${ROW} dt`, 'Source').should('not.exist');
    cy.get(PAGE)
      .contains(`${ROW} dt`, /^Name$/)
      .should('not.exist');
    cy.get('#save-review-till').should('be.visible').and('be.enabled');
    cy.get('#save-add-payment').should('be.visible').and('be.enabled');
    cy.get('#cancel-criminal-payment').should('be.visible');
  });

  it('(AC1b) displays the organisation and third-party payer', { tags: TAGS }, () => {
    openCheckPayment(true);
    updatePayment({ payerType: 'thirdParty', thirdPartyName: 'Example Payer' });
    assertValue('Defendant', 'Example Trading Ltd (130001BU)');
    assertValue('Payment received from', 'Third party');
    assertValue('Name', 'Example Payer');
  });

  (
    [
      ['notesCoins', 'Notes and coins', '—'],
      ['postalOrder', 'Postal order', 'POSTAL-123'],
      ['cheque', 'Cheque', 'CHEQUE-123'],
      ['creditTransfer', 'Credit transfer', 'TRANSFER-123'],
    ] as const
  ).forEach(([method, label, reference]) => {
    it(`(AC1b) displays ${label} and its relevant reference`, { tags: TAGS }, () => {
      openCheckPayment();
      updatePayment({
        methodOfPayment: method,
        paymentReferencePostalOrder: 'POSTAL-123',
        paymentReferenceCheque: 'CHEQUE-123',
        paymentReferenceCreditTransfer: 'TRANSFER-123',
        source: 'allpay',
      });
      assertValue('Method of payment', label);
      assertValue('Payment reference', reference);
      if (method === 'creditTransfer') assertValue('Source', 'allpay');
      else cy.get(PAGE).contains(`${ROW} dt`, 'Source').should('not.exist');
    });
  });

  it('(AC1b) displays an em dash for a missing optional reference', { tags: TAGS }, () => {
    openCheckPayment();
    updatePayment({ methodOfPayment: 'cheque', paymentReferenceCheque: '' });
    assertValue('Payment reference', '—');
  });

  ['Amount', 'Payment received from', 'Method of payment', 'Payment reference', 'Name', 'Source'].forEach((label) => {
    it(`(AC1c) changes ${label} while retaining payment details`, { tags: TAGS }, () => {
      openCheckPayment();
      updatePayment({
        payerType: 'thirdParty',
        thirdPartyName: 'Example Payer',
        methodOfPayment: 'creditTransfer',
        source: 'allpay',
        paymentReferenceCreditTransfer: 'REF-123',
      });
      cy.window().then((win) => cy.wrap(cy.stub(win, 'confirm')).as('warning'));
      row(label).contains('a', 'Change').click();
      cy.get('@financeRouter').its('url').should('eq', `${MCI_CRIMINAL_URL}/payment-details/1`);
      cy.get(Mci.criminalPaymentDetails.amount).should('have.value', '25.00');
      cy.get(Mci.criminalPaymentDetails.thirdPartyName).should('have.value', 'Example Payer');
      cy.get(Mci.criminalPaymentDetails.creditTransferReference).should('have.value', 'REF-123');
      cy.get('@warning').should('not.have.been.called');
    });
  });

  [false, true].forEach((accept) => {
    ['Defendant', 'Cancel'].forEach((action) => {
      it(
        `(AC1c) ${accept ? 'discards' : 'retains'} the draft when ${action} warning is ${accept ? 'accepted' : 'declined'}`,
        { tags: TAGS },
        () => {
          openCheckPayment();
          cy.window().then((win) => cy.wrap(cy.stub(win, 'confirm').returns(accept)).as('warning'));
          if (action === 'Defendant') row('Defendant').contains('a', 'Change').click();
          else cy.get('#cancel-criminal-payment').click();
          cy.get('@warning').should('have.been.calledOnceWithExactly', WARNING);
          cy.get('@financeRouter')
            .its('url')
            .should(
              'eq',
              accept ? (action === 'Defendant' ? `${MCI_CRIMINAL_URL}/search#individuals` : TILL_URL) : CHECK_URL,
            );
          cy.get('@finesMciStore').then((store) => {
            const mci = store as InstanceType<typeof FinesMciStore>;
            if (accept) {
              expect(mci.criminalPayment()).to.be.null;
              expect(mci.selectedCriminalAccount()).to.be.null;
            } else {
              expect(mci.criminalPayment()?.amount).to.equal('25.00');
              expect(mci.selectedCriminalAccount()?.defendant_account_id).to.equal(1);
            }
          });
        },
      );
    });
  });

  (
    [
      ['#save-review-till', TILL_URL],
      ['#save-add-payment', '/fines/manual-cash-input/create/till/payment-category'],
    ] as const
  ).forEach(([button, destination]) => {
    it(`(AC1c) saves the payment and opens ${destination}`, { tags: TAGS }, () => {
      openCheckPayment();
      cy.get('@finesMciStore').then((store) => {
        const mci = store as InstanceType<typeof FinesMciStore>;
        mci.addPayment(mci.ensureTill(), 'suspense');
        const existing = structuredClone(mci.tills()[0].payments[0]);
        cy.window().then((win) => cy.wrap(cy.stub(win, 'confirm')).as('warning'));
        cy.get(button).click();
        cy.get('@financeRouter').its('url').should('eq', destination);
        cy.get('@warning').should('not.have.been.called');
        cy.then(() => {
          const payments = mci.tills()[0].payments;
          expect(payments).to.have.length(2);
          expect(payments[0]).to.deep.equal(existing);
          expect(payments[1].journey).to.equal('criminal');
          expect(payments[1].criminalPayment?.amount).to.equal('25.00');
          expect(payments[1].criminalAccount?.defendant_account_id).to.equal(1);
          expect(mci.criminalPayment()).to.be.null;
          expect(mci.selectedCriminalAccount()).to.be.null;
        });
      });
    });
  });
  (
    [
      ['100.00', null],
      ['100.01', null],
      ['100.02', '£0.01'],
      ['115.45', '£15.44'],
    ] as const
  ).forEach(([amount, overpayment]) => {
    it(
      `(AC2, AC2a) ${overpayment ? `shows ${overpayment} overpayment` : 'does not show an overpayment'} for £${amount} against £100.01 outstanding`,
      { tags: TAGS },
      () => {
        openCheckPayment(false, amount, -100.01);
        assertValue('Amount', `£${amount}`);
        if (overpayment) {
          cy.get(PAGE)
            .find('[opal-lib-moj-alert]')
            .should('be.visible')
            .and('contain.text', `This amount contains a ${overpayment} overpayment.`);
        } else {
          cy.get(PAGE).find('[opal-lib-moj-alert]').should('not.exist');
        }
      },
    );
  });

  it(
    '(AC3 RGAC1) warns on a route change, retaining or discarding the draft according to the response',
    { tags: TAGS },
    () => {
      openCheckPayment();
      cy.get('@finesMciStore').then((store) => {
        const mci = store as InstanceType<typeof FinesMciStore>;
        mci.addPayment(mci.ensureTill(), 'suspense');
        const savedTills = structuredClone(mci.tills());
        const draft = structuredClone(mci.criminalPayment());
        cy.window().then((window) => {
          const confirm = cy.stub(window, 'confirm');
          confirm.onFirstCall().returns(false);
          confirm.onSecondCall().returns(true);
          cy.wrap(confirm).as('routeChangeConfirm');
        });
        cy.get('@financeRouter')
          .then((router) => (router as { navigateByUrl: (url: string) => Promise<boolean> }).navigateByUrl(TILL_URL))
          .should('be.false');
        cy.get('@routeChangeConfirm').should('have.been.calledOnceWithExactly', WARNING);
        cy.get('@financeRouter').its('url').should('eq', CHECK_URL);
        cy.get(PAGE).should('be.visible');
        cy.then(() => {
          expect(mci.criminalPayment()).to.deep.equal(draft);
          expect(mci.tills()).to.deep.equal(savedTills);
        });
        cy.get('@financeRouter')
          .then((router) => (router as { navigateByUrl: (url: string) => Promise<boolean> }).navigateByUrl(TILL_URL))
          .should('be.true');
        cy.get('@routeChangeConfirm')
          .should('have.been.calledTwice')
          .and('always.have.been.calledWithExactly', WARNING);
        cy.get('@financeRouter').its('url').should('eq', TILL_URL);
        cy.then(() => {
          expect(mci.criminalPayment()).to.be.null;
          expect(mci.draftJourney()).to.be.null;
          expect(mci.tills()).to.deep.equal(savedTills);
        });
      });
    },
  );

  ['browser exit', 'refresh'].forEach((action) => {
    it(
      `(AC3 ${action === 'browser exit' ? 'RGAC2' : 'RGAC3'}) warns before ${action} and retains the draft`,
      { tags: TAGS },
      () => {
        openCheckPayment();
        cy.window().then((window) => {
          const event = new Event('beforeunload', { cancelable: true });
          expect(window.dispatchEvent(event), `${action} warning`).to.be.false;
          expect(event.defaultPrevented, `${action} is prevented`).to.be.true;
        });
        cy.get('@financeRouter').its('url').should('eq', CHECK_URL);
        assertValue('Amount', '£25.00');
        cy.get('@finesMciStore').then((store) => {
          const mci = store as InstanceType<typeof FinesMciStore>;
          expect(mci.criminalPayment()?.amount).to.equal('25.00');
          expect(mci.selectedCriminalAccount()?.defendant_account_id).to.equal(1);
        });
      },
    );
  });
});

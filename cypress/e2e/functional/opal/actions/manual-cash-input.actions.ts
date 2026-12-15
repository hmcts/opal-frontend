import { FinanceLocators, ManualCashInputLocators } from '../../../../shared/selectors/finance.locators';
import { createScopedLogger } from '../../../../support/utils/log.helper';

const log = createScopedLogger('ManualCashInputActions');
const TILLS_ENDPOINT = '/opal-fines-service/tills';
const BUSINESS_UNITS_ENDPOINT = '/opal-fines-service/business-units';
const COURT_FEES_ENDPOINT = '/opal-fines-service/court-fees';
const COURT_FEE_OPTION = 'CF001 - Application (£12.50)';
const FIRST_TILL_ID = 1001;
const UNSAVED_CHANGES_WARNING =
  'WARNING: Are you sure you want to leave this page? Any information you entered will be lost.';
const MANUAL_CASH_INPUT_TILLS_RESPONSE = {
  tills: [
    {
      till_id: 1001,
      till_number: 9002,
      payments_count: 3,
      amount: 125.5,
      business_unit_name: 'Camden and Islington',
      processed_by: 'Alex Smith',
      date_processed: '2026-01-10T13:30:00.000Z',
    },
    {
      till_id: 1002,
      till_number: 9001,
      payments_count: 1,
      amount: 10,
      business_unit_name: 'Westminster - North',
      processed_by: 'Sam Jones',
      date_processed: '2026-01-09T09:05:00.000Z',
    },
  ],
};

const MANUAL_CASH_INPUT_BUSINESS_UNITS_RESPONSE = {
  count: 3,
  refData: [
    { business_unit_id: 3, business_unit_name: 'Westminster - North' },
    { business_unit_id: 1, business_unit_name: 'Alpha Court' },
    { business_unit_id: 2, business_unit_name: 'Camden and Islington' },
  ],
};

type BusinessUnitsResponse = typeof MANUAL_CASH_INPUT_BUSINESS_UNITS_RESPONSE;

const assertTrimmedText = (selector: string, expectedText: string): void => {
  cy.get(selector)
    .invoke('text')
    .then((text) => expect(text.trim()).to.equal(expectedText));
};

/** Cypress actions for the Manual Cash Input create-till journey. */
export class ManualCashInputActions {
  /** Completes the required payer fields and opens the court fee review.
   * @param companyName - Synthetic company payer used for this payment.
   */
  public completeCourtFeePayer(companyName: string): void {
    const payer = ManualCashInputLocators.courtFeePayer;
    cy.get(payer.radio('paymentReceivedFrom', 'applicant')).check();
    cy.get(payer.radio('paymentMethod', 'NC')).check();
    cy.get(payer.radio('payerType', 'company')).check();
    cy.get(payer.companyName).clear().type(companyName);
    cy.get(ManualCashInputLocators.continueButton).click();
    this.assertCourtFeeCheck();
  }

  /** Checks cleared payment selections and reveals the company field to verify its value was discarded. */
  public assertCourtFeePayerFormIsBlank(): void {
    this.assertCourtFeePaymentDetailsIsDisplayed();
    const payer = ManualCashInputLocators.courtFeePayer;
    ['paymentReceivedFrom', 'paymentMethod', 'payerType'].forEach((name) => {
      cy.get(payer.radioGroup(name)).should('not.be.checked');
    });
    cy.get(payer.radio('payerType', 'company')).check();
    cy.get(payer.companyName).should('have.value', '');
  }

  /** Verifies that the real review screen and summary have loaded. */
  public assertCourtFeeCheck(): void {
    cy.location('pathname').should('eq', '/fines/manual-cash-input/create/till/check-court-fee');
    cy.get(ManualCashInputLocators.courtFeeCheck.page).contains('h1', 'Check payment').should('be.visible');
    cy.get(ManualCashInputLocators.courtFeeCheck.row('court-fee')).should('contain.text', 'CF001');
  }

  /**
   * Verifies the overpayment amount on the review screen.
   * @param amount - Expected formatted overpayment amount.
   */
  public assertCourtFeeReviewOverpayment(amount: string): void {
    cy.get(ManualCashInputLocators.courtFeeCheck.page)
      .find(ManualCashInputLocators.checkCourtFeeOverpaymentBanner)
      .should('be.visible')
      .and('contain.text', `This amount contains a ${amount} overpayment.`);
  }

  /** Verifies a value in the review summary.
   * @param row - Summary field identifier.
   * @param value - Expected displayed value.
   */
  public assertCourtFeeReviewValue(row: string, value: string): void {
    cy.get(ManualCashInputLocators.courtFeeCheck.row(row)).should('contain.text', value);
  }

  /** Enters the required suspense note.
   * @param note - Synthetic suspense note.
   */
  public enterCourtFeeNote(note: string): void {
    cy.get(ManualCashInputLocators.courtFeeCheck.note).clear().type(note);
  }

  /** Saves the payment to the requested destination.
   * @param destination - Whether to review the till or add another payment.
   */
  public saveCourtFee(destination: 'review' | 'add'): void {
    const check = ManualCashInputLocators.courtFeeCheck;
    cy.get(destination === 'review' ? check.saveReview : check.saveAdd).click();
  }

  /** Checks required-note validation on the review screen. */
  public assertCourtFeeNoteValidation(): void {
    this.assertCourtFeeCheck();
    cy.get(ManualCashInputLocators.errorSummary).should('contain.text', 'Enter a suspense note');
    cy.get(ManualCashInputLocators.courtFeeCheck.noteError).should('contain.text', 'Enter a suspense note');
  }

  /** Verifies the saved payment count and amount, guarding against duplicate updates.
   * @param count - Expected number of saved payments.
   * @param amount - Expected amount in the saved payment list.
   */
  public assertCourtFeeOnTill(count: number, amount: string): void {
    cy.location('pathname').should('eq', '/fines/manual-cash-input/create/till/details');
    cy.get(ManualCashInputLocators.courtFeeCheck.payments)
      .should('have.length', count)
      .and('contain.text', 'CF001')
      .and('contain.text', amount);
  }

  /** Opens the only saved court fee using its Change link. */
  public changeSavedCourtFee(): void {
    cy.get(ManualCashInputLocators.courtFeeCheck.payments).should('have.length', 1).contains('a', 'Change').click();
    this.assertCourtFeeCheck();
  }

  /** Opens a review field for amendment.
   * @param row - Summary field identifier.
   */
  public changeCourtFeeReviewField(row: string): void {
    cy.get(ManualCashInputLocators.courtFeeCheck.row(row)).contains('a', 'Change').click();
  }

  /** Answers the cancellation dialog and proves it appeared.
   * @param accept - Whether to discard the payment draft.
   */
  public cancelCourtFeeReview(accept: boolean): void {
    cy.window().then((window) => {
      const confirm = cy.stub(window, 'confirm').returns(accept);
      cy.get(ManualCashInputLocators.courtFeeCheck.page).find(ManualCashInputLocators.cancelLink).click();
      cy.wrap(confirm).should('have.been.calledOnceWithExactly', UNSAVED_CHANGES_WARNING);
      cy.location('pathname').should(
        'eq',
        `/fines/manual-cash-input/create/till/${accept ? 'details' : 'check-court-fee'}`,
      );
      cy.then(() => {
        confirm.restore();
      });
    });
  }

  /** Checks that declining cancellation retains the suspense note.
   * @param note - Expected note text.
   */
  public assertCourtFeeNote(note: string): void {
    cy.get(ManualCashInputLocators.courtFeeCheck.note).should('have.value', note);
  }

  /** Opens Manual Cash Input with a deterministic empty till list. */
  public openCreateAndAllocate(): void {
    log('action', 'Opening Manual Cash Input create and allocate');
    cy.intercept({ method: 'GET', pathname: TILLS_ENDPOINT }, { tills: [] }).as('manualCashInputTills');
    cy.get(FinanceLocators.manualCashInputLink).should('be.visible').click();
    cy.wait('@manualCashInputTills').its('response.statusCode').should('eq', 200);
    cy.contains('h1', 'Manual cash input').should('be.visible');
  }

  /** Opens Manual Cash Input with deterministic outstanding tills for table and route-guard coverage. */
  public openCreateAndAllocateWithOutstandingTills(): void {
    log('action', 'Opening Manual Cash Input with outstanding tills');
    cy.intercept({ method: 'GET', pathname: TILLS_ENDPOINT }, MANUAL_CASH_INPUT_TILLS_RESPONSE).as(
      'manualCashInputTills',
    );
    cy.get(FinanceLocators.manualCashInputLink).should('be.visible').click();
    cy.wait('@manualCashInputTills').its('response.statusCode').should('eq', 200);
    cy.contains('h1', 'Manual cash input').should('be.visible');
  }

  /** Selects a till and declines the native unsaved-changes warning raised by Back. */
  public selectTillAndDeclineBackNavigation(): void {
    this.respondToBackNavigation(false);
  }

  /** Selects a till and accepts the native unsaved-changes warning raised by Back. */
  public selectTillAndAcceptBackNavigation(): void {
    this.respondToBackNavigation(true);
  }

  /** Confirms that declining the warning preserves the till selection. */
  public assertSelectionIsRetained(): void {
    cy.contains('h1', 'Manual cash input').should('be.visible');
    cy.get(ManualCashInputLocators.tillCheckbox(FIRST_TILL_ID)).should('be.checked');
    cy.get(ManualCashInputLocators.selectedCount)
      .invoke('text')
      .then((text) => expect(text.replace(/\s+/g, ' ').trim()).to.equal('1 of 2 selected'));
  }

  /** Confirms that accepting the warning returns the user to the Finance landing page. */
  public assertFinanceLandingPageIsDisplayed(): void {
    cy.contains('h1', 'Finance').should('be.visible');
  }

  /** Sorts the table and reloads the browser page. */
  public sortTillsAndRefresh(): void {
    log('action', 'Sorting Manual Cash Input tills then refreshing the page');

    // Default date ordering is 9002 then 9001; sorting Till number must reverse the rendered row order.
    cy.get(ManualCashInputLocators.tillNumberCells).then(($cells) =>
      expect([...$cells].map((cell) => cell.textContent?.trim())).to.deep.equal(['9002', '9001']),
    );
    cy.contains(ManualCashInputLocators.tableHeadings, 'Till number').find('button').click();
    cy.contains(ManualCashInputLocators.tableHeadings, 'Till number').should('have.attr', 'aria-sort', 'ascending');
    cy.get(ManualCashInputLocators.tillNumberCells).then(($cells) =>
      expect([...$cells].map((cell) => cell.textContent?.trim())).to.deep.equal(['9001', '9002']),
    );

    cy.reload();
    cy.wait('@manualCashInputTills').its('response.statusCode').should('eq', 200);
    cy.contains('h1', 'Manual cash input').should('be.visible');
  }

  /** Confirms that no table column remains sorted after a browser refresh. */
  public assertTillSortingIsReset(): void {
    cy.contains(ManualCashInputLocators.tableHeadings, 'Till number').should('have.attr', 'aria-sort', 'none');
  }

  /**
   * Starts the Create Till journey with a deterministic permission-scoped business-unit response.
   * @param businessUnits - Permission-scoped business units returned by the resolver endpoint.
   */
  public startCreateTill(businessUnits: BusinessUnitsResponse = MANUAL_CASH_INPUT_BUSINESS_UNITS_RESPONSE): void {
    log('action', 'Starting Manual Cash Input Create Till');
    cy.intercept(
      {
        method: 'GET',
        pathname: BUSINESS_UNITS_ENDPOINT,
        query: { permission: 'PROCESS_AND_ALLOCATE_PAYMENTS' },
      },
      businessUnits,
    ).as('manualCashInputBusinessUnits');
    cy.get(ManualCashInputLocators.createTillButton).should('be.visible').click();
    cy.wait('@manualCashInputBusinessUnits').its('response.statusCode').should('eq', 200);
    cy.location('pathname').should('eq', '/fines/manual-cash-input/create/till/select-bu');
    cy.contains('h1', 'Create till').should('be.visible');
  }

  /** Starts the Create Till journey for a user with exactly one permitted business unit. */
  public startCreateTillWithOneBusinessUnit(): void {
    this.startCreateTill({ count: 1, refData: [MANUAL_CASH_INPUT_BUSINESS_UNITS_RESPONSE.refData[1]] });
  }

  /** Verifies that the autocomplete lists permitted business units alphabetically. */
  public assertBusinessUnitsAreAlphabetical(): void {
    cy.get(ManualCashInputLocators.businessUnitInput).should('be.visible').click();
    cy.get(ManualCashInputLocators.businessUnitAutocomplete)
      .find('li')
      .then(($items) =>
        expect([...$items].map((item) => item.textContent?.trim())).to.deep.equal([
          'Alpha Court',
          'Camden and Islington',
          'Westminster - North',
        ]),
      );
  }

  /**
   * Selects a business unit from the autocomplete.
   * @param businessUnit - Name of the business unit to select.
   */
  public selectBusinessUnit(businessUnit: string): void {
    cy.get(ManualCashInputLocators.businessUnitInput).click();
    cy.get(ManualCashInputLocators.businessUnitAutocomplete).contains('li', businessUnit).click();
  }

  /** Continues with the previously selected business unit. */
  public continueWithSelectedBusinessUnit(): void {
    cy.get(ManualCashInputLocators.continueButton).click();
    cy.location('pathname').should('eq', '/fines/manual-cash-input/create/till/details');
  }

  /** Verifies that Continue reports the required business-unit error without navigating. */
  public continueWithoutBusinessUnit(): void {
    cy.get(ManualCashInputLocators.continueButton).click();
    cy.get(ManualCashInputLocators.errorSummary).should('contain.text', 'Select business unit');
    cy.get(ManualCashInputLocators.businessUnitError).should('contain.text', 'Select business unit');
    cy.location('pathname').should('eq', '/fines/manual-cash-input/create/till/select-bu');
  }

  /** Verifies that one permitted business unit is read-only and automatically used on Continue. */
  public continueWithReadOnlyBusinessUnit(): void {
    cy.get(ManualCashInputLocators.businessUnitInput).should('not.exist');
    cy.get(ManualCashInputLocators.singleBusinessUnitSummary).should('contain.text', 'Alpha Court');
    cy.get(ManualCashInputLocators.continueButton).click();
    cy.location('pathname').should('eq', '/fines/manual-cash-input/create/till/details');
    cy.get(ManualCashInputLocators.tillDetails).should('contain.text', 'Alpha Court');
  }

  /**
   * Verifies the selected business unit and empty-till guidance on Till Details.
   * @param businessUnit - Name of the selected business unit.
   */
  public assertEmptyTillDetails(businessUnit: string): void {
    cy.get(ManualCashInputLocators.tillDetails)
      .find('h1')
      .invoke('text')
      .then((text) => expect(text.trim()).to.equal('Till details'));
    assertTrimmedText(ManualCashInputLocators.tillDetailsBusinessUnitKey, 'Business unit');
    assertTrimmedText(ManualCashInputLocators.tillDetailsBusinessUnitValue, businessUnit);
    cy.get(ManualCashInputLocators.tillDetails)
      .contains('h2', 'Payments')
      .should('have.text', 'Payments')
      .next('p')
      .invoke('text')
      .then((text) => expect(text.trim()).to.equal('There are no payments'));
    cy.get(ManualCashInputLocators.tillDetails)
      .contains('h2', 'Create till')
      .should('have.text', 'Create till')
      .next('p')
      .invoke('text')
      .then((text) => expect(text.trim()).to.equal('You must add at least 1 payment to the till.'));
  }

  /** Opens Payment Category from Till Details. */
  public addPayment(): void {
    cy.get(ManualCashInputLocators.addPaymentButton).should('contain.text', 'Add payment').click();
    cy.location('pathname').should('eq', '/fines/manual-cash-input/create/till/payment-category');
  }

  /** Selects a payment category and continues from Payment Category.
   * @param category - Payment category value to select.
   */
  public continueWithPaymentCategory(category: 'criminal' | 'courtFee' | 'suspense'): void {
    if (category === 'courtFee') {
      cy.intercept(
        { method: 'GET', pathname: COURT_FEES_ENDPOINT, query: { business_unit_id: '2' } },
        {
          court_fees: [
            { court_fee_id: 101, court_fee_code: 'CF001', description: 'Application', amount: 12.5 },
            { court_fee_id: 102, court_fee_code: 'CF002', description: 'Issue', amount: 0.1 },
          ],
        },
      ).as('manualCashInputCourtFees');
    }
    cy.get(`input[name="paymentCategory"][value="${category}"]`).check({ force: true });
    cy.get(ManualCashInputLocators.continueButton).click();
    if (category === 'courtFee') {
      cy.wait('@manualCashInputCourtFees').its('response.statusCode').should('eq', 200);
    }
  }

  /** Confirms the Criminal journey opens Search for an Account. */
  public assertSearchForAccountIsDisplayed(): void {
    cy.location('pathname').should('eq', '/fines/manual-cash-input/create/till/payment/category/criminal/search');
    cy.get(ManualCashInputLocators.searchAccount.heading).should('have.text', 'Search for an account');
  }

  /** Confirms the selected business unit is displayed on Search for an Account. */
  public assertSearchForAccountBusinessUnitIsDisplayed(): void {
    cy.get(ManualCashInputLocators.searchAccount.businessUnit).should('have.text', 'Camden and Islington');
  }

  /** Confirms the quick and advanced search fields on Search for an Account. */
  public assertSearchForAccountFieldsAreDisplayed(): void {
    const search = ManualCashInputLocators.searchAccount;
    cy.contains('h2', 'Quick search').should('be.visible');
    cy.contains('h2', 'Advanced search').should('be.visible');
    cy.get(search.accountNumber).should('be.visible');
    cy.get(search.individualsTab).should('be.visible').and('have.attr', 'aria-selected', 'true');
    cy.get(search.companiesTab).should('be.visible').and('have.attr', 'aria-selected', 'false');
    cy.get(search.lastName).should('be.visible');
    cy.get(search.lastNameExactMatchLabel).should('be.visible');
    cy.get(search.lastNameExactMatch).should('not.be.checked');
    cy.get(search.firstNames).should('be.visible');
    cy.get(search.firstNamesExactMatchLabel).should('be.visible');
    cy.get(search.firstNamesExactMatch).should('not.be.checked');
    cy.get(search.individualAliasesLabel).should('be.visible');
    cy.get(search.individualAliases).should('not.be.checked');
    cy.get(search.searchButton).should('be.visible').and('contain.text', 'Search');
    cy.get(search.cancelLink).should('be.visible').and('contain.text', 'Cancel');

    cy.get(search.companiesTab).click();
    cy.get(search.companyName).should('be.visible');
    cy.get(search.companyNameExactMatchLabel).should('be.visible');
    cy.get(search.companyNameExactMatch).should('not.be.checked');
    cy.get(search.companyAliasesLabel).should('be.visible');
    cy.get(search.companyAliases).should('not.be.checked');
    cy.get(search.lastName).should('not.exist');
    cy.get(search.firstNames).should('not.exist');
    cy.get(search.individualAliases).should('not.exist');
  }

  /** Confirms that the selected category opens its details destination.
   * @param category - Payment category whose details destination should be displayed.
   */
  public assertPaymentCategoryDetailsAreDisplayed(category: 'courtFee' | 'suspense'): void {
    const destinations = {
      courtFee: { pathname: '/fines/manual-cash-input/create/till/court-fee-details', heading: 'Court fee' },
      suspense: { pathname: '/fines/manual-cash-input/create/till/suspense-details', heading: 'Suspense details' },
    } as const;
    const destination = destinations[category];

    cy.location('pathname').should('eq', destination.pathname);
    cy.contains('h1', destination.heading).should('be.visible');
  }

  /** Completes Suspense Details for an unidentified credit-transfer payment. */
  public submitUnidentifiedCreditTransferSuspensePayment(): void {
    cy.get(ManualCashInputLocators.suspenseAmount).type('123.45');
    cy.get(ManualCashInputLocators.suspenseRadio('payerType', 'thirdParty')).check();
    cy.get(ManualCashInputLocators.suspenseRadio('methodOfPayment', 'creditTransfer')).check();
    cy.get(ManualCashInputLocators.suspenseRadio('source', 'allpay')).check();
    cy.get(ManualCashInputLocators.suspenseReference('CreditTransfer')).type('REF-123');
    cy.get(ManualCashInputLocators.suspenseRadio('reason', 'unidentified')).check();
    cy.get(ManualCashInputLocators.suspenseRelevantDetails).type('Unallocated payment');
    cy.get(ManualCashInputLocators.continueButton).click();
    cy.location('pathname').should('eq', '/fines/manual-cash-input/create/till/check-suspense-payment');
  }

  /** Verifies the conditional summary for an unidentified credit-transfer payment. */
  public assertCheckSuspensePaymentIsDisplayed(): void {
    cy.get(ManualCashInputLocators.checkSuspensePaymentPage)
      .should('be.visible')
      .within(() => {
        cy.contains('h1', 'Check suspense payment').should('be.visible');
        [
          '£123.45',
          '3rd party',
          'Credit transfer',
          'allpay',
          'REF-123',
          'Unidentified amount (UN)',
          'Unallocated payment',
        ].forEach((value) => cy.contains(value).should('be.visible'));
        ['Payer type', 'Payer name', 'Address'].forEach((label) => cy.contains('dt', label).should('not.exist'));
        cy.get(ManualCashInputLocators.suspenseNote).should('have.attr', 'maxlength', '1000');
        cy.get(ManualCashInputLocators.saveAndReviewTillButton).should('be.visible');
        cy.get(ManualCashInputLocators.saveAndAddPaymentButton).should('be.visible');
        cy.get(ManualCashInputLocators.cancelSuspensePaymentLink).should('be.visible');
      });
  }

  /**
   * Verifies that a suspense note is required before either save action can complete.
   * @param action - Save destination selected by the user.
   */
  public assertSuspenseNoteIsRequired(action: 'reviewTill' | 'addAnother'): void {
    const saveButton =
      action === 'reviewTill'
        ? ManualCashInputLocators.saveAndReviewTillButton
        : ManualCashInputLocators.saveAndAddPaymentButton;
    cy.get(saveButton).click();
    cy.get(ManualCashInputLocators.errorSummary).should('contain.text', 'Add a suspense note');
    cy.location('pathname').should('eq', '/fines/manual-cash-input/create/till/check-suspense-payment');
  }

  /** Verifies whitespace cannot satisfy the required suspense note rule. */
  public assertWhitespaceSuspenseNoteIsRejected(): void {
    cy.get(ManualCashInputLocators.suspenseNote).type('   ');
    cy.get(ManualCashInputLocators.saveAndReviewTillButton).click();
    cy.get(ManualCashInputLocators.errorSummary).should('contain.text', 'Add a suspense note');
    cy.location('pathname').should('eq', '/fines/manual-cash-input/create/till/check-suspense-payment');
  }

  /** Saves the suspense payment and returns to Till Details. */
  public saveSuspensePaymentAndReviewTill(): void {
    cy.get(ManualCashInputLocators.suspenseNote).type('Investigate payment');
    cy.get(ManualCashInputLocators.saveAndReviewTillButton).click();
    cy.location('pathname').should('eq', '/fines/manual-cash-input/create/till/details');
    cy.get(ManualCashInputLocators.tillDetails).should('contain.text', '£123.45');
  }

  /** Saves the suspense payment, opens Payment Category, then proves the payment remains on the till. */
  public saveSuspensePaymentAndAddAnotherPayment(): void {
    cy.get(ManualCashInputLocators.suspenseNote).type('Investigate payment');
    cy.get(ManualCashInputLocators.saveAndAddPaymentButton).click();
    cy.location('pathname').should('eq', '/fines/manual-cash-input/create/till/payment-category');
    cy.contains('h1', 'Payment category').should('be.visible');
    cy.get(ManualCashInputLocators.cancelLink).click();
    cy.location('pathname').should('eq', '/fines/manual-cash-input/create/till/details');
    cy.get(ManualCashInputLocators.tillDetails).should('contain.text', '£123.45');
  }

  /** Opens the saved suspense payment from Till Details for amendment. */
  public changeSavedSuspensePayment(): void {
    cy.get(ManualCashInputLocators.tillPaymentChangeLink).click();
    cy.location('pathname').should('eq', '/fines/manual-cash-input/create/till/check-suspense-payment');
    cy.get(ManualCashInputLocators.suspenseNote).should('have.value', 'Investigate payment');
  }

  /** Updates the saved suspense note and returns to Till Details without creating a second payment. */
  public updateSavedSuspensePayment(): void {
    cy.get(ManualCashInputLocators.suspenseNote).clear().type('Updated investigation note');
    cy.get(ManualCashInputLocators.saveAndReviewTillButton).click();
    cy.location('pathname').should('eq', '/fines/manual-cash-input/create/till/details');
    cy.get(ManualCashInputLocators.tillDetails).should('contain.text', '£123.45');
    cy.get(ManualCashInputLocators.tillPaymentChangeLink).should('have.length', 1);
    cy.get(ManualCashInputLocators.tillPaymentChangeLink).click();
    cy.location('pathname').should('eq', '/fines/manual-cash-input/create/till/check-suspense-payment');
    cy.get(ManualCashInputLocators.suspenseNote).should('have.value', 'Updated investigation note');
    cy.get(ManualCashInputLocators.saveAndReviewTillButton).click();
    cy.location('pathname').should('eq', '/fines/manual-cash-input/create/till/details');
  }

  /** Opens the payment details form from the summary Change link. */
  public changeSuspensePaymentDetails(): void {
    cy.get(ManualCashInputLocators.checkSuspensePaymentPage).contains('a', 'Change amount').click();
    cy.location('pathname').should('eq', '/fines/manual-cash-input/create/till/suspense-details');
  }

  /**
   * Follows an individual payment-detail Change link and verifies its common Suspense Details destination.
   * @param changeLabel - Visually-hidden detail name included in the Change link.
   */
  public openPaymentDetailChangeLink(changeLabel: string): void {
    cy.get(ManualCashInputLocators.checkSuspensePaymentPage).contains('a', `Change ${changeLabel}`).click();
    cy.location('pathname').should('eq', '/fines/manual-cash-input/create/till/suspense-details');
    cy.contains('h1', 'Suspense details').should('be.visible');
  }

  /**
   * Changes the selected credit-transfer source and verifies its displayed value.
   * @param source - Credit-transfer source selected by the user.
   */
  public changeCreditTransferSource(source: string): void {
    cy.get(ManualCashInputLocators.checkSuspensePaymentPage).contains('a', 'Change source').click();
    cy.location('pathname').should('eq', '/fines/manual-cash-input/create/till/suspense-details');
    cy.get(ManualCashInputLocators.suspenseRadio('source', source)).check();
    cy.get(ManualCashInputLocators.continueButton).click();
    cy.location('pathname').should('eq', '/fines/manual-cash-input/create/till/check-suspense-payment');
    cy.contains(ManualCashInputLocators.checkSuspensePaymentPage, source).should('be.visible');
  }

  /**
   * Changes the payment method and verifies the summary renders only the applicable data.
   * @param method - Payment-method radio value.
   * @param methodLabel - User-facing payment method displayed in the summary.
   * @param reference - Optional reference required by postal-order and cheque payments.
   */
  public changeSuspensePaymentMethod(method: string, methodLabel: string, reference = ''): void {
    const referenceSuffix: Record<string, string> = {
      postalOrder: 'PostalOrder',
      cheque: 'Cheque',
    };
    cy.get(ManualCashInputLocators.checkSuspensePaymentPage).contains('a', 'Change method of payment').click();
    cy.location('pathname').should('eq', '/fines/manual-cash-input/create/till/suspense-details');
    cy.get(ManualCashInputLocators.suspenseRadio('methodOfPayment', method)).check();
    if (reference) cy.get(ManualCashInputLocators.suspenseReference(referenceSuffix[method])).type(reference);
    cy.get(ManualCashInputLocators.continueButton).click();
    cy.location('pathname').should('eq', '/fines/manual-cash-input/create/till/check-suspense-payment');
    cy.get(ManualCashInputLocators.checkSuspensePaymentPage).within(() => {
      cy.contains('dt', 'Method of payment').parent().should('contain.text', methodLabel);
      cy.contains('dt', 'Payment reference')
        .parent()
        .should('contain.text', reference || '—');
      cy.contains('dt', 'Source').should('not.exist');
    });
  }

  /** Changes an unidentified payment to an identified payer and completes the payer-details step. */
  public amendSuspensePaymentWithPayerDetails(): void {
    cy.get(ManualCashInputLocators.checkSuspensePaymentPage).contains('a', 'Change suspense reason').click();
    cy.location('pathname').should('eq', '/fines/manual-cash-input/create/till/suspense-details');
    cy.get(ManualCashInputLocators.suspenseRadio('reason', 'overpayment')).check();
    cy.get(ManualCashInputLocators.continueButton).click();
    cy.location('pathname').should('eq', '/fines/manual-cash-input/create/till/payer-details');
    cy.get(ManualCashInputLocators.payerTypeRadio('individual')).check();
    cy.get(ManualCashInputLocators.payerLastName).type('Smith');
    cy.get(ManualCashInputLocators.continueButton).click();
    cy.location('pathname').should('eq', '/fines/manual-cash-input/create/till/check-suspense-payment');
    cy.get(ManualCashInputLocators.checkSuspensePaymentPage).within(() => {
      ['Fines overpayment (OF)', 'Individual', 'Smith'].forEach((value) => cy.contains(value).should('be.visible'));
      cy.contains('dt', 'Relevant details').should('not.exist');
      ['Payer type', 'Payer name', 'Address'].forEach((label) => cy.contains('dt', label).should('be.visible'));
    });
  }

  /**
   * Changes to an identified suspense reason, completes payer details, and verifies the summary value.
   * @param reason - Suspense-reason radio value.
   * @param reasonLabel - User-facing reason displayed in the summary.
   */
  public amendSuspensePaymentWithReason(reason: string, reasonLabel: string): void {
    cy.get(ManualCashInputLocators.checkSuspensePaymentPage).contains('a', 'Change suspense reason').click();
    cy.location('pathname').should('eq', '/fines/manual-cash-input/create/till/suspense-details');
    cy.get(ManualCashInputLocators.suspenseRadio('reason', reason)).check();
    cy.get(ManualCashInputLocators.continueButton).click();
    cy.location('pathname').should('eq', '/fines/manual-cash-input/create/till/payer-details');
    cy.get(ManualCashInputLocators.payerTypeRadio('individual')).check();
    cy.get(ManualCashInputLocators.payerLastName).type('Smith');
    cy.get(ManualCashInputLocators.continueButton).click();
    cy.location('pathname').should('eq', '/fines/manual-cash-input/create/till/check-suspense-payment');
    cy.contains(ManualCashInputLocators.checkSuspensePaymentPage, reasonLabel).should('be.visible');
  }

  /** Opens the payer details form from the summary Change link. */
  public changeSuspensePayerDetails(): void {
    cy.get(ManualCashInputLocators.checkSuspensePaymentPage).contains('a', 'Change payer type').click();
    cy.location('pathname').should('eq', '/fines/manual-cash-input/create/till/payer-details');
  }

  /**
   * Follows an individual payer-detail Change link and verifies its common Payer Details destination.
   * @param changeLabel - Visually-hidden detail name included in the Change link.
   */
  public openPayerDetailChangeLink(changeLabel: string): void {
    cy.get(ManualCashInputLocators.checkSuspensePaymentPage).contains('a', `Change ${changeLabel}`).click();
    cy.location('pathname').should('eq', '/fines/manual-cash-input/create/till/payer-details');
    cy.contains('h1', 'Payer details').should('be.visible');
  }

  /**
   * Cancels a draft payment and responds to the route guard.
   * @param acceptLeave - Whether to discard the draft and leave the page.
   */
  public cancelSuspensePayment(acceptLeave: boolean): void {
    cy.get(ManualCashInputLocators.suspenseNote).type('Draft note');
    cy.once('window:confirm', (message) => {
      expect(String(message).replace(/\s+/g, ' ').trim()).to.equal(UNSAVED_CHANGES_WARNING);
      return acceptLeave;
    });
    cy.get(ManualCashInputLocators.cancelSuspensePaymentLink).click();
    if (acceptLeave) {
      cy.location('pathname').should('eq', '/fines/manual-cash-input/create/till/details');
      cy.get(ManualCashInputLocators.tillDetails).should('contain.text', 'There are no payments');
      return;
    }
    cy.location('pathname').should('eq', '/fines/manual-cash-input/create/till/check-suspense-payment');
    cy.get(ManualCashInputLocators.suspenseNote).should('have.value', 'Draft note');
  }

  /** Verifies the 1,000-character permitted note boundary saves normally. */
  public saveMaximumLengthSuspenseNote(): void {
    const note = 'x'.repeat(1000);
    cy.get(ManualCashInputLocators.suspenseNote).type(note, { delay: 0 }).should('have.value', note);
    cy.get(ManualCashInputLocators.saveAndReviewTillButton).click();
    cy.location('pathname').should('eq', '/fines/manual-cash-input/create/till/details');
    cy.get(ManualCashInputLocators.tillDetails).should('contain.text', '£123.45');
  }

  /**
   * Submits a Court Fee payment with the specified amount and item count.
   * @param amount - Amount paid for the court fee.
   * @param numberOfItems - Number of court fee items paid for.
   */
  public submitCourtFeePayment(amount: string, numberOfItems: string): void {
    cy.get(ManualCashInputLocators.courtFeeCodeInput).type('CF001');
    cy.get(ManualCashInputLocators.courtFeeCodeSuggestions).contains('li', COURT_FEE_OPTION).click();
    cy.get(ManualCashInputLocators.courtFeeAmountInput).type(amount);
    cy.get(ManualCashInputLocators.courtFeeNumberOfItemsInput).type(numberOfItems);
    cy.get(ManualCashInputLocators.courtFeeDetailsPage).find(ManualCashInputLocators.continueButton).click();
  }

  /** Confirms an exact payment opens the temporary Court Fee Payment Details screen. */
  public assertCourtFeePaymentDetailsIsDisplayed(): void {
    cy.location('pathname').should('eq', '/fines/manual-cash-input/create/till/court-fee-payment-details');
    cy.contains('h1', 'Payment details').should('be.visible');
  }

  /** Confirms the selected business unit is displayed on Court Fee Payment Details.
   * @param businessUnit - Name of the selected business unit.
   */
  public assertCourtFeePaymentDetailsBusinessUnitIsDisplayed(businessUnit: string): void {
    cy.get(ManualCashInputLocators.courtFeePaymentDetailsBusinessUnit).should('have.text', businessUnit);
  }

  /** Confirms an overpayment or underpayment opens its confirmation screen. */
  public assertCourtFeeOverUnderpaymentIsDisplayed(): void {
    cy.location('pathname').should('eq', '/fines/manual-cash-input/create/till/over-underpayment-confirmation');
  }

  /** Confirms the screen identifies the payment as the expected type.
   * @param type - Whether the payment is an overpayment or underpayment.
   */
  public assertCourtFeePaymentTypeIsDisplayed(type: 'overpayment' | 'underpayment'): void {
    const heading = type === 'overpayment' ? 'Confirm overpayment' : 'You cannot add an underpayment';
    cy.contains('h1', heading).should('be.visible');
  }

  /** Confirms the warning or information banner shows the expected payment difference.
   * @param banner - Alert style expected for the payment difference.
   * @param amount - Difference amount displayed in pounds.
   * @param type - Whether the payment is an overpayment or underpayment.
   */
  public assertCourtFeeDifferenceBannerIsDisplayed(
    banner: 'information' | 'warning',
    amount: string,
    type: 'overpayment' | 'underpayment',
  ): void {
    const selector =
      banner === 'information'
        ? ManualCashInputLocators.courtFeeOverpaymentBanner
        : ManualCashInputLocators.courtFeeUnderpaymentBanner;
    cy.get(selector).should('be.visible').and('contain.text', `This amount contains a £${amount} ${type}.`);
  }

  /** Confirms the summary displays the court fee, entered amount, and item count.
   * @param courtFee - Selected court fee code, description, and value.
   * @param amount - Entered payment amount.
   * @param numberOfItems - Entered number of items.
   */
  public assertCourtFeePaymentSummaryIsDisplayed(courtFee: string, amount: string, numberOfItems: string): void {
    cy.get(ManualCashInputLocators.courtFeeConfirmationCourtFeeRow)
      .should('be.visible')
      .and('contain.text', 'Court fee')
      .and('contain.text', courtFee);
    cy.get(ManualCashInputLocators.courtFeeConfirmationAmountRow)
      .should('be.visible')
      .and('contain.text', 'Amount')
      .and('contain.text', amount);
    cy.get(ManualCashInputLocators.courtFeeConfirmationNumberOfItemsRow)
      .should('be.visible')
      .and('contain.text', 'Number of items')
      .and('contain.text', numberOfItems);
  }

  /** Confirms the overpayment screen displays the Confirm button and Cancel link. */
  public assertOverpaymentConfirmationActionsAreDisplayed(): void {
    cy.get(ManualCashInputLocators.courtFeeConfirmOverpaymentButton)
      .should('be.visible')
      .and('contain.text', 'Confirm');
    cy.get(ManualCashInputLocators.courtFeeCancelOverpaymentLink).should('be.visible').and('contain.text', 'Cancel');
  }

  /** Selects Confirm for an overpayment. */
  public confirmOverpayment(): void {
    cy.get(ManualCashInputLocators.courtFeeConfirmOverpaymentButton).should('be.visible').click();
  }

  /** Selects Cancel for an overpayment. */
  public cancelOverpayment(): void {
    cy.get(ManualCashInputLocators.courtFeeCancelOverpaymentLink).should('be.visible').click();
  }

  /** Confirms an underpayment has no route to Payment Details. */
  public assertUnderpaymentCannotContinueToPaymentDetails(): void {
    cy.location('pathname').should('eq', '/fines/manual-cash-input/create/till/over-underpayment-confirmation');
    cy.get(ManualCashInputLocators.courtFeeConfirmOverpaymentButton).should('not.exist');
  }

  /** Confirms the underpayment screen displays Cancel and return to till and Go back. */
  public assertUnderpaymentConfirmationActionsAreDisplayed(): void {
    cy.get(ManualCashInputLocators.courtFeeReturnToTillLink)
      .should('be.visible')
      .and('contain.text', 'Cancel and return to till');
    cy.get(ManualCashInputLocators.backLink).should('be.visible');
  }

  /** Selects Cancel and return to till for an underpayment. */
  public cancelUnderpaymentAndReturnToTill(): void {
    cy.get(ManualCashInputLocators.courtFeeReturnToTillLink)
      .should('be.visible')
      .and('contain.text', 'Cancel and return to till')
      .click();
    cy.location('pathname').should('eq', '/fines/manual-cash-input/create/till/details');
  }

  /** Confirms a new Court Fee Details form is blank after the underpayment is discarded. */
  public assertCourtFeeDetailsFormIsBlank(): void {
    cy.get(ManualCashInputLocators.courtFeeCodeInput).should('have.value', '');
    cy.get(ManualCashInputLocators.courtFeeAmountInput).should('have.value', '');
    cy.get(ManualCashInputLocators.courtFeeNumberOfItemsInput).should('have.value', '');
  }

  /** Selects Back from the overpayment or underpayment confirmation. */
  public goBackFromCourtFeeConfirmation(): void {
    cy.get(ManualCashInputLocators.backLink).should('be.visible').click();
  }

  /** Confirms an out-of-scope payment category leaves the user on Payment Category. */
  public assertPaymentCategoryIsDisplayed(): void {
    cy.location('pathname').should('eq', '/fines/manual-cash-input/create/till/payment-category');
    cy.contains('h1', 'Payment category').should('be.visible');
  }

  /** Submits Payment Category without choosing an option. */
  public continueWithoutPaymentCategory(): void {
    cy.get(ManualCashInputLocators.continueButton).click();
    cy.location('pathname').should('eq', '/fines/manual-cash-input/create/till/payment-category');
  }

  /** Verifies the required payment-category messages and their summary link focus. */
  public assertPaymentCategoryValidation(): void {
    cy.get(ManualCashInputLocators.errorSummary).should('contain.text', 'Select payment category');
    cy.get(ManualCashInputLocators.errorSummary)
      .find('.govuk-error-summary__title')
      .should('have.text', 'There is a problem');
    cy.get(ManualCashInputLocators.errorMessage).should('contain.text', 'Select payment category');
    cy.get(ManualCashInputLocators.errorSummary).find('.govuk-error-summary__list a').click();
    cy.focused().should('have.id', 'paymentCategory');
  }

  /** Cancels Payment Category and returns to Till Details. */
  public cancelPaymentCategory(): void {
    cy.get(ManualCashInputLocators.cancelLink).should('contain.text', 'Cancel').click();
    cy.location('pathname').should('eq', '/fines/manual-cash-input/create/till/details');
  }

  /** Opens Delete Till from Till Details. */
  public deleteTill(): void {
    cy.get(ManualCashInputLocators.deleteTillLink).should('contain.text', 'Delete till').click();
    cy.location('pathname').should('eq', '/fines/manual-cash-input/create/till/cancel');
  }

  /** Cancels the business-unit screen without a selection or a leave-page warning. */
  public cancelWithoutBusinessUnit(): void {
    cy.get(ManualCashInputLocators.cancelLink).click();
    cy.location('pathname').should('eq', '/fines/manual-cash-input/create-allocate');
  }

  /** Declines the leave-page warning after selecting a business unit and verifies that it is retained. */
  public selectBusinessUnitAndDeclineCancel(): void {
    cy.get(ManualCashInputLocators.businessUnitInput).click();
    cy.get(ManualCashInputLocators.businessUnitAutocomplete).contains('li', 'Camden and Islington').click();
    cy.once('window:confirm', (message) => {
      expect(String(message).replace(/\s+/g, ' ').trim()).to.equal(UNSAVED_CHANGES_WARNING);
      return false;
    });
    cy.get(ManualCashInputLocators.cancelLink).click();
    cy.get(ManualCashInputLocators.businessUnitInput).should('have.value', 'Camden and Islington');
  }

  /** Accepts the leave-page warning after selecting a business unit and returns to Manual Cash Input. */
  public acceptCancelAfterBusinessUnitSelection(): void {
    cy.once('window:confirm', (message) => {
      expect(String(message).replace(/\s+/g, ' ').trim()).to.equal(UNSAVED_CHANGES_WARNING);
      return true;
    });
    cy.get(ManualCashInputLocators.cancelLink).click();
    cy.location('pathname').should('eq', '/fines/manual-cash-input/create-allocate');
  }

  /**
   * Drives the Back link through the browser-native confirmation dialog.
   * @param acceptLeave Whether to accept the warning and leave the screen.
   */
  private respondToBackNavigation(acceptLeave: boolean): void {
    let confirmationWasRaised = false;

    log('action', 'Responding to Manual Cash Input unsaved-changes warning', { acceptLeave });
    cy.once('window:confirm', (message) => {
      confirmationWasRaised = true;
      expect(String(message).replace(/\s+/g, ' ').trim()).to.equal(UNSAVED_CHANGES_WARNING);
      return acceptLeave;
    });

    cy.get(ManualCashInputLocators.tillCheckbox(FIRST_TILL_ID)).check({ force: true });
    cy.get(ManualCashInputLocators.backLink).should('be.visible').click();
    cy.then(() => expect(confirmationWasRaised, 'native unsaved-changes warning').to.be.true);
  }
}

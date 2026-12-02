import { ComponentFixture, TestBed } from '@angular/core/testing';
import { patchState } from '@ngrx/signals';
import { unprotected } from '@ngrx/signals/testing';
import { By } from '@angular/platform-browser';
import { Router, provideRouter } from '@angular/router';
import { OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-business-unit-ref-data.mock';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FinesMciStore } from '../../stores/fines-mci.store';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { of, Subject, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-defendant-account-response-individual.mock';
import { OPAL_FINES_ACCOUNT_DEFENDANT_AT_A_GLANCE_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-account-defendant-at-a-glance.mock';
import { FinesMciCreateTillDetailsComponent } from './fines-mci-create-till-details.component';

describe('FinesMciCreateTillDetailsComponent', () => {
  let fixture: ComponentFixture<FinesMciCreateTillDetailsComponent>;
  let router: Router;
  const createTill = vi.fn(() => of(void 0));

  beforeEach(async () => {
    createTill.mockReset();
    createTill.mockReturnValue(of(void 0));
    await TestBed.configureTestingModule({
      imports: [FinesMciCreateTillDetailsComponent],
      providers: [provideRouter([]), FinesMciStore, { provide: OpalFines, useValue: { createTill } }],
    }).compileComponents();

    TestBed.inject(FinesMciStore).setBusinessUnit(OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK.refData[0]);
    fixture = TestBed.createComponent(FinesMciCreateTillDetailsComponent);
    router = TestBed.inject(Router);
  });

  it('should display the selected business unit and empty till content', () => {
    fixture.detectChanges();
    const nativeElement = fixture.nativeElement as HTMLElement;

    expect(nativeElement.textContent).toContain('Till details');
    expect(nativeElement.textContent).toContain('Business unit');
    expect(nativeElement.textContent).toContain('Historical Debt');
    expect(nativeElement.textContent).toContain('Payments');
    expect(nativeElement.textContent).toContain('There are no payments');
    expect(nativeElement.textContent).toContain('Create till');
    expect(nativeElement.textContent).toContain('You must add at least 1 payment to the till.');
    expect(nativeElement.querySelector('#fines-mci-add-payment')?.classList).toContain('govuk-button--secondary');
    const deleteTillLink = nativeElement.querySelector('#fines-mci-delete-till');
    expect(deleteTillLink?.tagName).toBe('A');
    expect(deleteTillLink?.classList).toContain('govuk-error-colour');
    expect(deleteTillLink?.textContent?.trim()).toBe('Delete till');
  });

  it('should block navigation away from the till details page', () => {
    expect(fixture.componentInstance.canDeactivate()).toBe(false);
  });

  it('should block browser refresh, reload, and exit', () => {
    const beforeUnloadEvent = new Event('beforeunload', { cancelable: true });

    expect(window.dispatchEvent(beforeUnloadEvent)).toBe(false);
    expect(beforeUnloadEvent.defaultPrevented).toBe(true);
  });

  it('should navigate back to select business unit and preserve the selected business unit', () => {
    fixture.detectChanges();
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const store = TestBed.inject(FinesMciStore);
    const selectedBusinessUnit = store.businessUnit();

    (fixture.nativeElement as HTMLElement).querySelector<HTMLAnchorElement>('.govuk-back-link')!.click();

    expect(store.businessUnit()).toEqual(selectedBusinessUnit);
    expect(navigateSpy).toHaveBeenCalledWith(['/', 'fines', 'manual-cash-input', 'create', 'till', 'select-bu'], {
      state: { preserveBusinessUnit: true },
    });
  });

  it('should navigate to payment category when Add payment is selected', () => {
    fixture.detectChanges();
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    fixture.debugElement.query(By.css('opal-lib-govuk-button')).triggerEventHandler('buttonClickEvent');

    expect(navigateSpy).toHaveBeenCalledWith(
      ['/', 'fines', 'manual-cash-input', 'create', 'till', 'payment-category'],
      undefined,
    );
  });

  it('should navigate to cancel till creation when Delete till is selected', () => {
    fixture.detectChanges();
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    fixture.debugElement.query(By.css('#fines-mci-delete-till')).triggerEventHandler('click', new Event('click'));

    expect(navigateSpy).toHaveBeenCalledWith(
      ['/', 'fines', 'manual-cash-input', 'create', 'till', 'cancel'],
      undefined,
    );
  });

  it('shows a saved criminal payment, overpayment and summary, and submits the till once', async () => {
    const store = TestBed.inject(FinesMciStore);
    const businessUnitId = store.businessUnit()!.business_unit_id;
    store.setSelectedCriminalAccount({
      ...OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK.defendant_accounts[0],
      account_balance: -714,
    });
    store.setCriminalPayment({
      amount: '800.00',
      payerType: 'thirdParty',
      thirdPartyName: 'Payer',
      methodOfPayment: 'cheque',
      paymentReferencePostalOrder: '',
      paymentReferenceCheque: 'REF',
      paymentReferenceCreditTransfer: '',
      source: null,
    });
    store.saveCriminalPayment();
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    expect(page.textContent).toContain('Criminal');
    expect(page.textContent).toContain('£800.00');
    expect(page.textContent).toContain('£86.00 overpayment');
    expect(page.textContent).toContain('Total amount');
    expect(page.querySelector('h2.govuk-heading-m')?.textContent).toContain('Payments');
    expect([...page.querySelectorAll('h2.govuk-heading-m')].some((heading) => heading.textContent === 'Summary')).toBe(
      true,
    );
    expect(page.querySelector('table.govuk-table')?.closest('.govuk-grid-column-full')).toBeTruthy();
    expect(page.querySelector('dl.govuk-summary-list')?.closest('.govuk-grid-column-two-thirds')).toBeTruthy();
    const overpayment = page.querySelector('.fines-mci-overpayment');
    expect(overpayment).toBeTruthy();
    expect(overpayment?.querySelector('opal-lib-moj-alert-icon')).toBeTruthy();
    expect(page.querySelector('[opal-lib-moj-alert]')).toBeNull();
    expect(page.querySelector('table.govuk-table')?.contains(overpayment)).toBe(true);
    expect(page.querySelector('tbody tr')?.nextElementSibling?.classList).toContain('fines-mci-overpayment-row');
    expect(page.querySelector('tbody tr')?.classList).toContain('fines-mci-payment-row--overpaid');
    expect(page.querySelectorAll('.govuk-section-break--visible')).toHaveLength(0);
    const print = vi.spyOn(window, 'print').mockImplementation(() => {});
    [...page.querySelectorAll<HTMLButtonElement>('button')]
      .find((button) => button.textContent?.trim() === 'Save or print')!
      .click();
    expect(print).toHaveBeenCalledOnce();
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    page.querySelector<HTMLButtonElement>('button.govuk-button:not(.govuk-button--secondary)')!.click();
    await fixture.whenStable();
    expect(createTill).toHaveBeenCalledOnce();
    expect(createTill).toHaveBeenCalledWith({
      business_unit_id: businessUnitId,
      payments_in: [
        {
          defendant_account_id: Number(
            OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK.defendant_accounts[0].defendant_account_id,
          ),
          payment_details: {
            amount: '800.00',
            method: 'Cheque',
            destination_type: 'Fines',
            allocation_type: 'FULL',
            additional_information: 'Third Party',
            third_party_payer_name: 'Payer',
          },
        },
      ],
    });
    expect(router.navigate).toHaveBeenCalledWith(['/', 'fines', 'manual-cash-input', 'create-allocate'], {
      state: { tillCreatedIn: 'Historical Debt' },
    });
    expect(store.tills()).toEqual([]);
  });

  it('shows an exact large total and submits the saved decimal amounts unchanged', async () => {
    const store = TestBed.inject(FinesMciStore);
    const account = OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK.defendant_accounts[0];
    store.setSelectedCriminalAccount(account);
    const payment = {
      amount: '90071992547409.91',
      payerType: 'defendant' as const,
      thirdPartyName: '',
      methodOfPayment: 'notesCoins' as const,
      paymentReferencePostalOrder: '',
      paymentReferenceCheque: '',
      paymentReferenceCreditTransfer: '',
      source: null,
    };
    store.setCriminalPayment(payment);
    store.saveCriminalPayment();
    store.setSelectedCriminalAccount(account);
    store.setCriminalPayment({ ...payment, amount: '0.09' });
    store.saveCriminalPayment();
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    expect(page.textContent).toContain('£90,071,992,547,409.91');
    expect(page.textContent).toContain('£90,071,992,547,410.00');
    vi.spyOn(router, 'navigate').mockResolvedValue(false);
    await fixture.componentInstance.createTill();

    expect(createTill).toHaveBeenCalledWith(
      expect.objectContaining({
        payments_in: [
          expect.objectContaining({ payment_details: expect.objectContaining({ amount: '90071992547409.91' }) }),
          expect.objectContaining({ payment_details: expect.objectContaining({ amount: '0.09' }) }),
        ],
      }),
    );
  });

  it('keeps the draft editable after an explicit request rejection', async () => {
    const store = TestBed.inject(FinesMciStore);
    store.setSelectedCriminalAccount(OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK.defendant_accounts[0]);
    store.setCriminalPayment({
      amount: '10.00',
      payerType: 'defendant',
      thirdPartyName: '',
      methodOfPayment: 'notesCoins',
      paymentReferencePostalOrder: '',
      paymentReferenceCheque: '',
      paymentReferenceCreditTransfer: '',
      source: null,
    });
    store.saveCriminalPayment();
    createTill.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 400 })));
    fixture.detectChanges();
    await fixture.componentInstance.createTill();
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('.govuk-error-message')).toBeNull();
    expect((fixture.nativeElement as HTMLElement).querySelector('button.govuk-button')).toBeTruthy();
    expect(store.tills()[0].payments).toHaveLength(1);
    expect(store.pendingTillId()).toBeNull();
    expect(store.unconfirmedTillId()).toBeNull();
    expect(store.createdTillId()).toBeNull();
    expect(createTill).toHaveBeenCalledOnce();

    createTill.mockReturnValue(of(void 0));
    vi.spyOn(router, 'navigate').mockResolvedValue(false);
    await fixture.componentInstance.createTill();
    expect(createTill).toHaveBeenCalledTimes(2);
    expect(store.createdTillId()).toBe(store.tills()[0].tillId);
  });

  it.each([0, 408, 500])(
    'locks an unconfirmed submission after HTTP %i and does not send a second POST',
    async (status) => {
      const store = TestBed.inject(FinesMciStore);
      store.setSelectedCriminalAccount(OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK.defendant_accounts[0]);
      store.setCriminalPayment({
        amount: '10.00',
        payerType: 'defendant',
        thirdPartyName: '',
        methodOfPayment: 'notesCoins',
        paymentReferencePostalOrder: '',
        paymentReferenceCheque: '',
        paymentReferenceCreditTransfer: '',
        source: null,
      });
      store.saveCriminalPayment();
      const tillId = store.tills()[0].tillId;
      createTill.mockReturnValue(throwError(() => new HttpErrorResponse({ status })));
      fixture.detectChanges();

      await fixture.componentInstance.createTill();
      fixture.detectChanges();

      expect(store.pendingTillId()).toBe(tillId);
      expect(store.unconfirmedTillId()).toBe(tillId);
      expect((fixture.nativeElement as HTMLElement).textContent).toContain(
        'We could not confirm whether this till was created',
      );
      expect(
        (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('button.govuk-button')?.disabled,
      ).toBe(true);
      expect(fixture.componentInstance.canDeactivate()).toBe(false);
      await fixture.componentInstance.createTill();
      expect(createTill).toHaveBeenCalledOnce();

      fixture.destroy();
      fixture = TestBed.createComponent(FinesMciCreateTillDetailsComponent);
      fixture.detectChanges();
      await fixture.componentInstance.createTill();
      expect(createTill).toHaveBeenCalledOnce();
      expect((fixture.nativeElement as HTMLElement).textContent).toContain('Do not create it again');
    },
  );

  it('shows an overpayment notice only for the payment that exceeds its account balance', () => {
    const store = TestBed.inject(FinesMciStore);
    store.setSelectedCriminalAccount({
      ...OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK.defendant_accounts[0],
      account_balance: -714,
    });
    const details = {
      amount: '800.00',
      payerType: 'defendant' as const,
      thirdPartyName: '',
      methodOfPayment: 'cheque' as const,
      paymentReferencePostalOrder: '',
      paymentReferenceCheque: '',
      paymentReferenceCreditTransfer: '',
      source: null,
    };
    store.setCriminalPayment(details);
    store.saveCriminalPayment();
    store.setCriminalPayment({ ...details, amount: '10.00' });
    store.saveCriminalPayment();
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    expect(page.querySelectorAll('tbody .govuk-table__row:not(.fines-mci-overpayment-row)')).toHaveLength(2);
    expect(page.querySelectorAll('.fines-mci-overpayment')).toHaveLength(1);
    expect(page.querySelector('tbody tr')?.nextElementSibling?.classList).toContain('fines-mci-overpayment-row');
    expect(page.querySelector('tbody tr:last-child')?.classList).not.toContain('fines-mci-overpayment-row');
    expect(page.querySelector('tbody tr:last-child')?.classList).not.toContain('fines-mci-payment-row--overpaid');
    expect(page.textContent).toContain('This amount contains a £86.00 overpayment.');
    expect([...page.querySelectorAll('dl.govuk-summary-list')].at(-1)?.textContent).toContain('£810.00');
  });

  it('shows each criminal payment overpayment without combining the amounts', () => {
    const store = TestBed.inject(FinesMciStore);
    store.setSelectedCriminalAccount({
      ...OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK.defendant_accounts[0],
      account_balance: -714,
    });
    const details = {
      amount: '800.00',
      payerType: 'defendant' as const,
      thirdPartyName: '',
      methodOfPayment: 'notesCoins' as const,
      paymentReferencePostalOrder: '',
      paymentReferenceCheque: '',
      paymentReferenceCreditTransfer: '',
      source: null,
    };
    store.setCriminalPayment(details);
    store.saveCriminalPayment();
    store.setCriminalPayment({ ...details, amount: '750.00' });
    store.saveCriminalPayment();
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    expect(page.querySelectorAll('.fines-mci-overpayment')).toHaveLength(2);
    expect(
      [...page.querySelectorAll('tbody tr:not(.fines-mci-overpayment-row)')].every((row) =>
        row.nextElementSibling?.classList.contains('fines-mci-overpayment-row'),
      ),
    ).toBe(true);
    expect(page.textContent).toContain('This amount contains a £86.00 overpayment.');
    expect(page.textContent).toContain('This amount contains a £36.00 overpayment.');
    expect(page.textContent).not.toContain('£122.00 overpayment');
    expect([...page.querySelectorAll('dl.govuk-summary-list')].at(-1)?.textContent).toContain('£1,550.00');
  });

  it('does not show an overpayment when the payment is less than the signed outstanding balance', () => {
    const store = TestBed.inject(FinesMciStore);
    store.setSelectedCriminalAccount({
      ...OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK.defendant_accounts[0],
      account_balance: -80,
    });
    store.setCriminalPayment({
      amount: '40.00',
      payerType: 'defendant',
      thirdPartyName: '',
      methodOfPayment: 'notesCoins',
      paymentReferencePostalOrder: '',
      paymentReferenceCheque: '',
      paymentReferenceCreditTransfer: '',
      source: null,
    });
    store.saveCriminalPayment();
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    expect(page.textContent).toContain('£40.00');
    expect(page.querySelector('.fines-mci-overpayment')).toBeNull();
  });

  it('shows an unavailable amount and refuses to submit an invalid saved payment', async () => {
    const store = TestBed.inject(FinesMciStore);
    store.setSelectedCriminalAccount(OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK.defendant_accounts[0]);
    store.setCriminalPayment({
      amount: '10.001',
      payerType: 'defendant',
      thirdPartyName: '',
      methodOfPayment: 'notesCoins',
      paymentReferencePostalOrder: '',
      paymentReferenceCheque: '',
      paymentReferenceCreditTransfer: '',
      source: null,
    });
    store.saveCriminalPayment();
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    expect(page.querySelector('tbody .govuk-table__cell:nth-child(3)')?.textContent?.trim()).toBe('—');
    expect([...page.querySelectorAll('.govuk-summary-list__value')].at(-1)?.textContent?.trim()).toBe('—');
    expect(page.querySelector('.fines-mci-overpayment')).toBeNull();
    await fixture.componentInstance.createTill();
    expect(createTill).not.toHaveBeenCalled();
  });

  it('opens a saved payment for amendment and ignores an unknown payment', () => {
    const store = TestBed.inject(FinesMciStore);
    store.setSelectedCriminalAccount(OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK.defendant_accounts[0]);
    const accountAtAGlance = { ...OPAL_FINES_ACCOUNT_DEFENDANT_AT_A_GLANCE_MOCK, account_balance: -80 };
    store.setSelectedCriminalAccountAtAGlance(accountAtAGlance);
    store.setCriminalPayment({
      amount: '10.00',
      payerType: 'defendant',
      thirdPartyName: '',
      methodOfPayment: 'notesCoins',
      paymentReferencePostalOrder: '',
      paymentReferenceCheque: '',
      paymentReferenceCreditTransfer: '',
      source: null,
    });
    const paymentId = store.saveCriminalPayment()!;
    store.resetCriminalSearch();
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    fixture.componentInstance.changePayment('missing');
    expect(navigate).not.toHaveBeenCalled();
    fixture.componentInstance.changePayment(paymentId);
    expect(store.editingPaymentId()).toBe(paymentId);
    expect(store.selectedCriminalAccountAtAGlance()).toEqual(accountAtAGlance);
    expect(navigate).toHaveBeenCalledWith(
      ['/', 'fines', 'manual-cash-input', 'create', 'till', 'check-payment'],
      undefined,
    );

    fixture.componentInstance.removePayment(paymentId);
    expect(navigate).toHaveBeenCalledWith(['/', 'fines', 'manual-cash-input', 'create', 'till', 'remove-payment'], {
      queryParams: { paymentId },
    });
  });

  it.each(['cancelled', 'rejected'] as const)(
    'restores the previous draft when Change navigation is %s',
    async (outcome) => {
      const store = TestBed.inject(FinesMciStore);
      store.setSelectedCriminalAccount(OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK.defendant_accounts[0]);
      store.setCriminalPayment({
        amount: '50.00',
        payerType: 'defendant',
        thirdPartyName: '',
        methodOfPayment: 'notesCoins',
        paymentReferencePostalOrder: '',
        paymentReferenceCheque: '',
        paymentReferenceCreditTransfer: '',
        source: null,
      });
      const paymentId = store.saveCriminalPayment()!;
      store.setCriminalPayment({ ...store.tills()[0].payments[0].criminalPayment!, amount: '25.00' });
      store.setDraftJourney('criminal');
      const previousDraft = store.captureCriminalEditDraft();
      const navigate = vi.spyOn(router, 'navigate');
      if (outcome === 'cancelled') navigate.mockResolvedValue(false);
      else navigate.mockRejectedValue(new Error('Navigation rejected'));

      await fixture.componentInstance.changePayment(paymentId);

      expect(store.captureCriminalEditDraft()).toEqual(previousDraft);
      expect(store.tills()[0].payments[0].criminalPayment?.amount).toBe('50.00');
      expect(fixture.componentInstance.canDeactivate()).toBe(false);
    },
  );

  it('adds a new payment when Add supersedes a pending Change navigation', async () => {
    const store = TestBed.inject(FinesMciStore);
    const account = OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK.defendant_accounts[0];
    store.setSelectedCriminalAccount(account);
    store.setCriminalPayment({
      amount: '50.00',
      payerType: 'defendant',
      thirdPartyName: '',
      methodOfPayment: 'notesCoins',
      paymentReferencePostalOrder: '',
      paymentReferenceCheque: '',
      paymentReferenceCreditTransfer: '',
      source: null,
    });
    const originalId = store.saveCriminalPayment()!;
    let finishChange!: (navigated: boolean) => void;
    const navigate = vi.spyOn(router, 'navigate');
    navigate
      .mockImplementationOnce(
        () =>
          new Promise<boolean>((resolve) => {
            finishChange = resolve;
          }),
      )
      .mockResolvedValueOnce(true);

    const pendingChange = fixture.componentInstance.changePayment(originalId);
    expect(store.editingPaymentId()).toBe(originalId);
    fixture.componentInstance.addPayment();
    expect(store.editingPaymentId()).toBeNull();
    expect(store.criminalPayment()).toBeNull();
    finishChange(false);
    await pendingChange;
    expect(store.editingPaymentId()).toBeNull();

    store.setSelectedCriminalAccount(account);
    store.setCriminalPayment({ ...store.tills()[0].payments[0].criminalPayment!, amount: '30.00' });
    const addedId = store.saveCriminalPayment();

    expect(addedId).not.toBe(originalId);
    expect(store.tills()[0].payments.map((payment) => payment.criminalPayment?.amount)).toEqual(['50.00', '30.00']);
    expect(navigate).toHaveBeenCalledTimes(2);
  });

  it('records creation before navigation and retries from a new component without another POST', async () => {
    const store = TestBed.inject(FinesMciStore);
    store.setSelectedCriminalAccount(OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK.defendant_accounts[0]);
    store.setCriminalPayment({
      amount: '10.00',
      payerType: 'defendant',
      thirdPartyName: '',
      methodOfPayment: 'postalOrder',
      paymentReferencePostalOrder: 'PO1',
      paymentReferenceCheque: '',
      paymentReferenceCreditTransfer: '',
      source: null,
    });
    store.saveCriminalPayment();
    const tillId = store.tills()[0].tillId;
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValueOnce(false).mockResolvedValueOnce(true);

    await fixture.componentInstance.createTill();

    expect(createTill).toHaveBeenCalledOnce();
    expect(createTill).toHaveBeenCalledWith(
      expect.objectContaining({
        payments_in: [
          expect.objectContaining({ payment_details: expect.objectContaining({ method: 'Postal Order' }) }),
        ],
      }),
    );
    expect(store.tills()[0].payments).toHaveLength(1);
    expect(store.createdTillId()).toBe(tillId);
    expect(fixture.componentInstance.canDeactivate()).toBe(true);
    expect(fixture.componentInstance.handleBeforeUnload()).toBe(true);
    fixture.componentInstance.addPayment();
    fixture.componentInstance.changePayment(store.tills()[0].payments[0].paymentId);
    fixture.componentInstance.removePayment(store.tills()[0].payments[0].paymentId);
    const cancelEvent = new Event('click', { cancelable: true });
    fixture.componentInstance.cancel(cancelEvent);
    expect(cancelEvent.defaultPrevented).toBe(true);
    expect(navigate).toHaveBeenCalledOnce();
    expect(store.editingPaymentId()).toBeNull();
    fixture.destroy();
    fixture = TestBed.createComponent(FinesMciCreateTillDetailsComponent);
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    expect(page.textContent).toContain('Till created');
    expect(page.querySelector('#fines-mci-add-payment')).toBeNull();
    expect(page.querySelector('#fines-mci-delete-till')).toBeNull();
    expect(page.querySelector('tbody a')).toBeNull();
    expect(page.querySelector('.govuk-error-message')).toBeNull();
    await fixture.componentInstance.createTill();
    expect(createTill).toHaveBeenCalledOnce();
    page.querySelector<HTMLButtonElement>('button.govuk-button')!.click();
    await fixture.whenStable();
    expect(navigate).toHaveBeenCalledTimes(2);
    expect(createTill).toHaveBeenCalledOnce();
    expect(store.tills()).toEqual([]);
    expect(store.createdTillId()).toBeNull();
  });

  it('does not submit when another view has already claimed the draft', async () => {
    const store = TestBed.inject(FinesMciStore);
    store.setSelectedCriminalAccount(OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK.defendant_accounts[0]);
    store.setCriminalPayment({
      amount: '10.00',
      payerType: 'defendant',
      thirdPartyName: '',
      methodOfPayment: 'notesCoins',
      paymentReferencePostalOrder: '',
      paymentReferenceCheque: '',
      paymentReferenceCreditTransfer: '',
      source: null,
    });
    store.saveCriminalPayment();
    vi.spyOn(store, 'beginTillCreation').mockReturnValue(false);

    await fixture.componentInstance.createTill();

    expect(store.beginTillCreation).toHaveBeenCalledWith(store.tills()[0].tillId);
    expect(createTill).not.toHaveBeenCalled();
    expect(store.tills()[0].payments).toHaveLength(1);
  });

  it('keeps one POST pending across component destruction and blocks edits and navigation', async () => {
    const store = TestBed.inject(FinesMciStore);
    store.setSelectedCriminalAccount(OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK.defendant_accounts[0]);
    store.setCriminalPayment({
      amount: '10.00',
      payerType: 'defendant',
      thirdPartyName: '',
      methodOfPayment: 'notesCoins',
      paymentReferencePostalOrder: '',
      paymentReferenceCheque: '',
      paymentReferenceCreditTransfer: '',
      source: null,
    });
    const paymentId = store.saveCriminalPayment()!;
    const tillId = store.tills()[0].tillId;
    const pendingRequest = new Subject<undefined>();
    createTill.mockReturnValue(pendingRequest);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture.detectChanges();

    const originalSubmission = fixture.componentInstance.createTill();
    fixture.detectChanges();
    expect(store.pendingTillId()).toBe(tillId);
    expect(
      (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('button.govuk-button')?.disabled,
    ).toBe(true);
    expect((fixture.nativeElement as HTMLElement).querySelector('#fines-mci-add-payment')).toBeNull();
    expect((fixture.nativeElement as HTMLElement).querySelector('#fines-mci-delete-till')).toBeNull();
    expect((fixture.nativeElement as HTMLElement).querySelector('tbody a')).toBeNull();
    expect(fixture.componentInstance.canDeactivate()).toBe(false);
    fixture.componentInstance.navigateBack();
    fixture.componentInstance.addPayment();
    fixture.componentInstance.changePayment(paymentId);
    fixture.componentInstance.removePayment(paymentId);
    fixture.componentInstance.cancel(new Event('click', { cancelable: true }));
    expect(navigate).not.toHaveBeenCalled();
    expect(store.tills()[0].payments).toHaveLength(1);

    fixture.destroy();
    fixture = TestBed.createComponent(FinesMciCreateTillDetailsComponent);
    fixture.detectChanges();
    await fixture.componentInstance.createTill();
    expect(createTill).toHaveBeenCalledOnce();
    expect(store.pendingTillId()).toBe(tillId);

    pendingRequest.next(undefined);
    pendingRequest.complete();
    await originalSubmission;
    expect(store.pendingTillId()).toBeNull();
    expect(store.createdTillId()).toBe(tillId);
    expect(navigate).not.toHaveBeenCalled();
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Till created');
    await fixture.componentInstance.createTill();
    expect(createTill).toHaveBeenCalledOnce();
  });

  it('unlocks the draft for a new component when an in-flight request is rejected after destruction', async () => {
    const store = TestBed.inject(FinesMciStore);
    store.setSelectedCriminalAccount(OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK.defendant_accounts[0]);
    store.setCriminalPayment({
      amount: '10.00',
      payerType: 'defendant',
      thirdPartyName: '',
      methodOfPayment: 'notesCoins',
      paymentReferencePostalOrder: '',
      paymentReferenceCheque: '',
      paymentReferenceCreditTransfer: '',
      source: null,
    });
    store.saveCriminalPayment();
    const tillId = store.tills()[0].tillId;
    const pendingRequest = new Subject<undefined>();
    createTill.mockReturnValue(pendingRequest);
    const originalSubmission = fixture.componentInstance.createTill();
    fixture.destroy();
    fixture = TestBed.createComponent(FinesMciCreateTillDetailsComponent);
    fixture.detectChanges();

    pendingRequest.error(new HttpErrorResponse({ status: 400 }));
    await originalSubmission;
    expect(store.pendingTillId()).toBeNull();
    expect(store.createdTillId()).toBeNull();

    createTill.mockReturnValue(of(void 0));
    vi.spyOn(router, 'navigate').mockResolvedValue(false);
    await fixture.componentInstance.createTill();
    expect(createTill).toHaveBeenCalledTimes(2);
    expect(store.createdTillId()).toBe(tillId);
  });

  it('does not navigate to the till list before a till has been created', async () => {
    const navigate = vi.spyOn(router, 'navigate');

    await fixture.componentInstance.returnToTillList();

    expect(navigate).not.toHaveBeenCalled();
  });

  it('keeps the created status when navigation rejects so it can be retried', async () => {
    const store = TestBed.inject(FinesMciStore);
    store.setSelectedCriminalAccount(OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK.defendant_accounts[0]);
    store.setCriminalPayment({
      amount: '10.00',
      payerType: 'defendant',
      thirdPartyName: '',
      methodOfPayment: 'notesCoins',
      paymentReferencePostalOrder: '',
      paymentReferenceCheque: '',
      paymentReferenceCreditTransfer: '',
      source: null,
    });
    store.saveCriminalPayment();
    const navigate = vi
      .spyOn(router, 'navigate')
      .mockRejectedValueOnce(new Error('Navigation failed'))
      .mockResolvedValueOnce(true);

    await fixture.componentInstance.createTill();
    fixture.detectChanges();

    expect(store.createdTillId()).toBe(store.tills()[0].tillId);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Continue to Manual cash input');
    expect(createTill).toHaveBeenCalledOnce();
    await fixture.componentInstance.returnToTillList();
    expect(navigate).toHaveBeenCalledTimes(2);
    expect(createTill).toHaveBeenCalledOnce();
    expect(store.createdTillId()).toBeNull();
  });

  it('does not submit an empty or incomplete till', async () => {
    const store = TestBed.inject(FinesMciStore);
    await fixture.componentInstance.createTill();
    const tillId = store.ensureTill();
    store.addPayment(tillId, 'criminal');
    await fixture.componentInstance.createTill();
    expect(createTill).not.toHaveBeenCalled();

    store.setSelectedCriminalAccount({
      ...OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK.defendant_accounts[0],
      defendant_account_id: null,
    });
    store.setCriminalPayment({
      amount: '10.00',
      payerType: 'defendant',
      thirdPartyName: '',
      methodOfPayment: 'cheque',
      paymentReferencePostalOrder: '',
      paymentReferenceCheque: 'REF',
      paymentReferenceCreditTransfer: '',
      source: null,
    });
    store.saveCriminalPayment();
    await fixture.componentInstance.createTill();
    expect(createTill).not.toHaveBeenCalled();
  });

  it('shows an organisation without an account number and no overpayment when the balance is unavailable', () => {
    const store = TestBed.inject(FinesMciStore);
    store.setSelectedCriminalAccount({
      ...OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK.defendant_accounts[0],
      organisation_flag: true,
      organisation_name: 'Example Organisation',
      account_number: '',
      account_balance: null,
    });
    store.setCriminalPayment({
      amount: '10.00',
      payerType: 'defendant',
      thirdPartyName: '',
      methodOfPayment: 'creditTransfer',
      paymentReferencePostalOrder: '',
      paymentReferenceCheque: '',
      paymentReferenceCreditTransfer: 'CT1',
      source: null,
    });
    store.saveCriminalPayment();
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    expect(page.textContent).toContain('Example Organisation');
    expect(page.textContent).toContain('Credit transfer');
    expect(page.querySelector('.fines-mci-overpayment')).toBeNull();
  });

  it('uses a fallback label when a saved account has no name', () => {
    const store = TestBed.inject(FinesMciStore);
    store.setSelectedCriminalAccount({
      ...OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK.defendant_accounts[0],
      defendant_firstnames: '',
      defendant_surname: '',
      account_number: '',
    });
    store.setCriminalPayment({
      amount: '10.00',
      payerType: 'defendant',
      thirdPartyName: '',
      methodOfPayment: 'notesCoins',
      paymentReferencePostalOrder: '',
      paymentReferenceCheque: '',
      paymentReferenceCreditTransfer: '',
      source: null,
    });
    store.saveCriminalPayment();
    patchState(unprotected(store), {
      tills: store.tills().map((till) => ({
        ...till,
        payments: till.payments.map((payment) => ({
          ...payment,
          accountBalance: null,
          criminalAccount: {
            ...payment.criminalAccount!,
            account_balance: null,
          },
        })),
      })),
    });
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('tbody')?.textContent).toContain('—');
    expect((fixture.nativeElement as HTMLElement).querySelector('.fines-mci-overpayment')).toBeNull();
  });
});

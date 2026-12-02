import { TestBed } from '@angular/core/testing';
import { patchState } from '@ngrx/signals';
import { unprotected } from '@ngrx/signals/testing';
import { ActivatedRoute, provideRouter, Router } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-business-unit-ref-data.mock';
import { OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-defendant-account-response-individual.mock';
import { FinesMciStore } from '../../stores/fines-mci.store';
import { FinesMciCreateTillRemovePaymentComponent } from './fines-mci-create-till-remove-payment.component';

describe('FinesMciCreateTillRemovePaymentComponent', () => {
  let paymentId: string;

  function addCriminalPayment(amount: string): string {
    const store = TestBed.inject(FinesMciStore);
    store.setBusinessUnit(OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK.refData[0]);
    store.setSelectedCriminalAccount(OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK.defendant_accounts[0]);
    store.setCriminalPayment({
      amount,
      payerType: 'defendant',
      thirdPartyName: '',
      methodOfPayment: 'cheque',
      paymentReferencePostalOrder: '',
      paymentReferenceCheque: 'AB123456C',
      paymentReferenceCreditTransfer: '',
      source: null,
    });
    return store.saveCriminalPayment()!;
  }

  beforeEach(async () => {
    paymentId = '';
    await TestBed.configureTestingModule({
      imports: [FinesMciCreateTillRemovePaymentComponent],
      providers: [
        provideRouter([]),
        FinesMciStore,
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: { get: () => paymentId } } } },
      ],
    }).compileComponents();
  });

  it('removes only the selected payment after confirmation', async () => {
    const store = TestBed.inject(FinesMciStore);
    paymentId = addCriminalPayment('50.00');
    const retainedPaymentId = addCriminalPayment('20.00');
    const router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(FinesMciCreateTillRemovePaymentComponent);
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    expect(page.querySelector('h1')?.textContent).toBe('Are you sure you want to remove this payment?');
    expect(page.querySelectorAll('.govuk-summary-list__row')).toHaveLength(6);
    expect(page.textContent).toContain('John Michael_1 SMITH_1 (130001BU)');
    expect(page.textContent).toContain('£50.00');
    expect(page.textContent).toContain('Defendant');
    expect(page.textContent).toContain('Cheque');
    expect(page.textContent).toContain('AB123456C');
    expect(page.querySelector('button')?.textContent).toBe('Yes – remove');
    page.querySelector<HTMLButtonElement>('button')!.click();
    await fixture.whenStable();
    expect(store.tills()[0].payments.map((payment) => payment.paymentId)).toEqual([retainedPaymentId]);
    expect(router.navigate).toHaveBeenCalledWith(['/', 'fines', 'manual-cash-input', 'create', 'till', 'details']);
  });

  it('returns to the till without removing the payment when cancelled', async () => {
    const store = TestBed.inject(FinesMciStore);
    paymentId = addCriminalPayment('50.00');
    const router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(FinesMciCreateTillRemovePaymentComponent);
    fixture.detectChanges();

    const cancel = [...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLAnchorElement>('a')].find(
      (link) => link.textContent === 'No – cancel',
    );
    cancel!.click();
    await fixture.whenStable();
    expect(store.tills()[0].payments.map((payment) => payment.paymentId)).toEqual([paymentId]);
    expect(router.navigate).toHaveBeenCalledWith(['/', 'fines', 'manual-cash-input', 'create', 'till', 'details']);
  });

  it('warns before unload and guards unintended departure while a draft till exists', () => {
    paymentId = addCriminalPayment('50.00');
    const fixture = TestBed.createComponent(FinesMciCreateTillRemovePaymentComponent);
    fixture.detectChanges();
    const beforeUnload = new Event('beforeunload', { cancelable: true });

    expect(fixture.componentInstance.canDeactivate()).toBe(false);
    expect(window.dispatchEvent(beforeUnload)).toBe(false);
    expect(beforeUnload.defaultPrevented).toBe(true);
  });

  it('retains the payment and leave warning when confirmation navigation fails', async () => {
    const store = TestBed.inject(FinesMciStore);
    paymentId = addCriminalPayment('50.00');
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(false);
    const fixture = TestBed.createComponent(FinesMciCreateTillRemovePaymentComponent);
    fixture.detectChanges();

    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('button')!.click();
    await fixture.whenStable();

    expect(store.tills()[0].payments.map((payment) => payment.paymentId)).toEqual([paymentId]);
    expect(fixture.componentInstance.canDeactivate()).toBe(false);
  });

  it('handles a second Remove click while navigation is pending only once', async () => {
    const store = TestBed.inject(FinesMciStore);
    paymentId = addCriminalPayment('50.00');
    let finishNavigation!: (navigated: boolean) => void;
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockReturnValue(
      new Promise<boolean>((resolve) => {
        finishNavigation = resolve;
      }),
    );
    const fixture = TestBed.createComponent(FinesMciCreateTillRemovePaymentComponent);
    fixture.detectChanges();
    const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('button')!;

    button.click();
    button.click();
    expect(navigate).toHaveBeenCalledOnce();
    expect(store.tills()[0].payments).toHaveLength(1);

    finishNavigation(true);
    await vi.waitFor(() => expect(store.tills()[0].payments).toHaveLength(0));
  });

  it('shows the exact amount for a large saved payment', () => {
    paymentId = addCriminalPayment('90071992547409.91');
    const fixture = TestBed.createComponent(FinesMciCreateTillRemovePaymentComponent);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('£90,071,992,547,409.91');
  });

  it('shows an unavailable amount for an invalid saved payment', () => {
    paymentId = addCriminalPayment('10.001');
    const fixture = TestBed.createComponent(FinesMciCreateTillRemovePaymentComponent);
    fixture.detectChanges();

    expect(
      (fixture.nativeElement as HTMLElement).querySelectorAll('.govuk-summary-list__value')[2].textContent?.trim(),
    ).toBe('—');
  });

  it('does not offer removal for a payment missing from the till', () => {
    paymentId = 'missing-payment';
    const fixture = TestBed.createComponent(FinesMciCreateTillRemovePaymentComponent);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('This payment is no longer in the till.');
    expect((fixture.nativeElement as HTMLElement).querySelector('button')).toBeNull();
  });

  it.each([
    ['notesCoins', '', 'Notes and coins', '—'],
    ['postalOrder', 'PO123', 'Postal order', 'PO123'],
    ['creditTransfer', 'CT123', 'Credit transfer', 'CT123'],
  ] as const)('shows %s payment details and reference', (method, reference, label, shownReference) => {
    const store = TestBed.inject(FinesMciStore);
    paymentId = addCriminalPayment('25.00');
    const saved = store.tills()[0].payments[0];
    patchState(unprotected(store), {
      tills: [
        {
          ...store.tills()[0],
          payments: [
            {
              ...saved,
              criminalPayment: {
                ...saved.criminalPayment!,
                payerType: 'thirdParty' as const,
                methodOfPayment: method,
                paymentReferenceCheque: '',
                paymentReferencePostalOrder: method === 'postalOrder' ? reference : '',
                paymentReferenceCreditTransfer: method === 'creditTransfer' ? reference : '',
              },
            },
          ],
        },
      ],
    });
    const fixture = TestBed.createComponent(FinesMciCreateTillRemovePaymentComponent);
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;

    expect(page.textContent).toContain('Third party');
    expect(page.textContent).toContain(label);
    expect(page.querySelectorAll('.govuk-summary-list__value')[5]?.textContent?.trim()).toBe(shownReference);
  });

  it('shows a fallback name and method for incomplete saved payment details', () => {
    const store = TestBed.inject(FinesMciStore);
    paymentId = addCriminalPayment('25.00');
    const saved = store.tills()[0].payments[0];
    patchState(unprotected(store), {
      tills: [
        {
          ...store.tills()[0],
          payments: [
            {
              ...saved,
              criminalAccount: {
                ...saved.criminalAccount!,
                defendant_firstnames: '',
                defendant_surname: '',
                account_number: '',
              },
              criminalPayment: { ...saved.criminalPayment!, methodOfPayment: null, payerType: null },
            },
          ],
        },
      ],
    });
    const fixture = TestBed.createComponent(FinesMciCreateTillRemovePaymentComponent);
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;

    expect(page.querySelectorAll('.govuk-summary-list__value')[1]?.textContent?.trim()).toBe('—');
    expect(page.querySelectorAll('.govuk-summary-list__value')[4]?.textContent?.trim()).toBe('—');
    expect(page.querySelectorAll('.govuk-summary-list__value')[5]?.textContent?.trim()).toBe('—');
  });

  it('shows an organisation name when the saved account belongs to an organisation', () => {
    const store = TestBed.inject(FinesMciStore);
    paymentId = addCriminalPayment('25.00');
    const saved = store.tills()[0].payments[0];
    patchState(unprotected(store), {
      tills: [
        {
          ...store.tills()[0],
          payments: [
            {
              ...saved,
              criminalAccount: {
                ...saved.criminalAccount!,
                organisation_flag: true,
                organisation_name: 'Example Organisation',
              },
            },
          ],
        },
      ],
    });
    const fixture = TestBed.createComponent(FinesMciCreateTillRemovePaymentComponent);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Example Organisation');
  });

  it('does not remove an incomplete criminal payment', () => {
    const store = TestBed.inject(FinesMciStore);
    paymentId = addCriminalPayment('25.00');
    const saved = store.tills()[0].payments[0];
    patchState(unprotected(store), {
      tills: [{ ...store.tills()[0], payments: [{ ...saved, criminalAccount: undefined }] }],
    });
    const fixture = TestBed.createComponent(FinesMciCreateTillRemovePaymentComponent);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('button')).toBeNull();
    expect(store.tills()[0].payments).toHaveLength(1);
  });

  it('keeps the till unchanged when removal is requested after a payment disappears', async () => {
    const store = TestBed.inject(FinesMciStore);
    paymentId = addCriminalPayment('25.00');
    const fixture = TestBed.createComponent(FinesMciCreateTillRemovePaymentComponent);
    fixture.detectChanges();
    store.removePayment(paymentId);

    await (fixture.componentInstance as unknown as { remove: () => Promise<void> }).remove();

    expect(store.tills()[0].payments).toEqual([]);
  });
});

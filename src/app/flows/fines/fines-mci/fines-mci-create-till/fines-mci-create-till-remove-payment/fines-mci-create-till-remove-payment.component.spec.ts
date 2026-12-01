import { TestBed } from '@angular/core/testing';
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

  it('removes only the selected payment after confirmation', () => {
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
    expect(store.tills()[0].payments.map((payment) => payment.paymentId)).toEqual([retainedPaymentId]);
    expect(router.navigate).toHaveBeenCalledWith(['/', 'fines', 'manual-cash-input', 'create', 'till', 'details']);
  });

  it('returns to the till without removing the payment when cancelled', () => {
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
    expect(store.tills()[0].payments.map((payment) => payment.paymentId)).toEqual([paymentId]);
    expect(router.navigate).toHaveBeenCalledWith(['/', 'fines', 'manual-cash-input', 'create', 'till', 'details']);
  });

  it('does not offer removal for a payment missing from the till', () => {
    paymentId = 'missing-payment';
    const fixture = TestBed.createComponent(FinesMciCreateTillRemovePaymentComponent);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('This payment is no longer in the till.');
    expect((fixture.nativeElement as HTMLElement).querySelector('button')).toBeNull();
  });
});

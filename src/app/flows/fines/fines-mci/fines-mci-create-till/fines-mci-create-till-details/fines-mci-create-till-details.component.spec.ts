import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Router, provideRouter } from '@angular/router';
import { OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-business-unit-ref-data.mock';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FinesMciStore } from '../../stores/fines-mci.store';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { of, throwError } from 'rxjs';
import { OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-defendant-account-response-individual.mock';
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
    store.setSelectedCriminalAccount(OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK.defendant_accounts[0]);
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
            amount: 800,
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

  it('keeps the draft when till creation fails', async () => {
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
    createTill.mockReturnValue(throwError(() => new Error('API unavailable')));
    fixture.detectChanges();
    await fixture.componentInstance.createTill();
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('The till could not be created');
    expect(store.tills()[0].payments).toHaveLength(1);
  });

  it('shows an overpayment notice only for the payment that exceeds its account balance', () => {
    const store = TestBed.inject(FinesMciStore);
    store.setSelectedCriminalAccount(OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK.defendant_accounts[0]);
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
    store.setSelectedCriminalAccount(OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK.defendant_accounts[0]);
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
});

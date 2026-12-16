import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FinesMacPaymentTermsComponent } from './fines-mac-payment-terms.component';
import { IFinesMacPaymentTermsForm } from './interfaces/fines-mac-payment-terms-form.interface';
import { FINES_MAC_STATE_MOCK } from '../mocks/fines-mac-state.mock';
import { FINES_MAC_PAYMENT_TERMS_FORM_MOCK } from './mocks/fines-mac-payment-terms-form.mock';
import { ActivatedRoute, Router } from '@angular/router';
import { of } from 'rxjs';
import { FINES_MAC_ROUTING_PATHS } from '../routing/constants/fines-mac-routing-paths.constant';
import { FinesMacStoreType } from '../stores/types/fines-mac-store.type';
import { FinesMacStore } from '../stores/fines-mac.store';
import { beforeEach, describe, expect, it, vi } from 'vitest';

describe('FinesMacPaymentTermsComponent', () => {
  let component: FinesMacPaymentTermsComponent;
  let fixture: ComponentFixture<FinesMacPaymentTermsComponent>;
  let formSubmit: IFinesMacPaymentTermsForm;
  let finesMacStore: FinesMacStoreType;

  beforeEach(async () => {
    formSubmit = structuredClone(FINES_MAC_PAYMENT_TERMS_FORM_MOCK);

    await TestBed.configureTestingModule({
      imports: [FinesMacPaymentTermsComponent],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: {
            parent: of('manual-account-creation'),
          },
        },
      ],
    }).compileComponents();

    finesMacStore = TestBed.inject(FinesMacStore);
    finesMacStore.setFinesMacStore(FINES_MAC_STATE_MOCK);

    fixture = TestBed.createComponent(FinesMacPaymentTermsComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    fixture.detectChanges();
    expect(component).toBeTruthy();
  });

  it.each([
    { scenario: 'keeping a saved zero', savedDays: 0 },
    { scenario: 'typing zero', savedDays: 1 },
  ])('should save zero days in default when $scenario', ({ savedDays }) => {
    const imposedDate = '15/11/2026';
    formSubmit.formData.fm_payment_terms_has_days_in_default = true;
    formSubmit.formData.fm_payment_terms_suspended_committal_date = imposedDate;
    formSubmit.formData.fm_payment_terms_default_days_in_jail = savedDays;
    finesMacStore.setPaymentTerms(formSubmit);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    fixture.detectChanges();

    const page: HTMLElement = fixture.nativeElement;
    const daysInput = page.querySelector<HTMLInputElement>('#fm_payment_terms_default_days_in_jail')!;
    expect(daysInput.value).toBe(String(savedDays));
    if (savedDays !== 0) {
      daysInput.value = '0';
      daysInput.dispatchEvent(new Event('input', { bubbles: true }));
    }
    page.querySelector('form')!.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true }));

    expect(navigate).toHaveBeenCalledWith([FINES_MAC_ROUTING_PATHS.children.accountDetails], expect.anything());
    expect(finesMacStore.paymentTerms().formData).toMatchObject({
      fm_payment_terms_has_days_in_default: true,
      fm_payment_terms_suspended_committal_date: imposedDate,
      fm_payment_terms_default_days_in_jail: 0,
    });
  });

  it('should handle form submission and navigate to account details', () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const routerSpy = vi.spyOn<any, any>(component['router'], 'navigate');

    formSubmit.nestedFlow = false;

    component.handlePaymentTermsSubmit(formSubmit);

    expect(finesMacStore.paymentTerms()).toEqual(formSubmit);
    expect(routerSpy).toHaveBeenCalledWith([FINES_MAC_ROUTING_PATHS.children.accountDetails], {
      relativeTo: component['activatedRoute'].parent,
    });
  });

  it('should handle form submission and navigate to next route', () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const routerSpy = vi.spyOn<any, any>(component['router'], 'navigate');

    formSubmit.nestedFlow = true;

    component.handlePaymentTermsSubmit(formSubmit);

    expect(finesMacStore.paymentTerms()).toEqual(formSubmit);
    expect(routerSpy).toHaveBeenCalledWith([FINES_MAC_ROUTING_PATHS.children.accountCommentsNotes], {
      relativeTo: component['activatedRoute'].parent,
    });
  });

  it('should handle nested form submission and navigate to next route with number data', () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const routerSpy = vi.spyOn<any, any>(component['router'], 'navigate');

    formSubmit.nestedFlow = true;
    formSubmit.formData.fm_payment_terms_default_days_in_jail = 1;
    formSubmit.formData.fm_payment_terms_lump_sum_amount = 1;
    formSubmit.formData.fm_payment_terms_instalment_amount = 1;

    component.handlePaymentTermsSubmit(formSubmit);

    expect(finesMacStore.paymentTerms()).toEqual(formSubmit);
    expect(routerSpy).toHaveBeenCalledWith([FINES_MAC_ROUTING_PATHS.children.accountCommentsNotes], {
      relativeTo: component['activatedRoute'].parent,
    });
  });

  it('should handle nested form submission and navigate to next route with null number data', () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const routerSpy = vi.spyOn<any, any>(component['router'], 'navigate');

    formSubmit.nestedFlow = true;
    formSubmit.formData.fm_payment_terms_default_days_in_jail = null;
    formSubmit.formData.fm_payment_terms_lump_sum_amount = null;
    formSubmit.formData.fm_payment_terms_instalment_amount = null;

    component.handlePaymentTermsSubmit(formSubmit);

    expect(finesMacStore.paymentTerms()).toEqual(formSubmit);
    expect(finesMacStore.paymentTerms().formData.fm_payment_terms_default_days_in_jail).toBeNull();
    expect(routerSpy).toHaveBeenCalledWith([FINES_MAC_ROUTING_PATHS.children.accountCommentsNotes], {
      relativeTo: component['activatedRoute'].parent,
    });
  });

  it('should test handleUnsavedChanges', () => {
    component.handleUnsavedChanges(true);
    expect(finesMacStore.unsavedChanges()).toBeTruthy();
    expect(component.stateUnsavedChanges).toBeTruthy();

    component.handleUnsavedChanges(false);
    expect(finesMacStore.unsavedChanges()).toBeFalsy();
    expect(component.stateUnsavedChanges).toBeFalsy();
  });

  it('should return null if no collection order date is provided', () => {
    const result = component['systemGenerateNote'](null, true);
    expect(result).toBeNull();
  });

  it('should return note for previously made collection order', () => {
    const result = component['systemGenerateNote']('01/01/2024', true);
    expect(result).toBe('A collection order was previously made on 01/01/2024 prior to this account creation');
  });

  it('should return note for new collection order made by user', () => {
    const result = component['systemGenerateNote']('01/01/2024', false);
    expect(result).toBe(
      `A collection order has been made by ${component['userState'].name} using Authorised Functions`,
    );
  });

  it('should add a system generated note to the finesMacStore', () => {
    const collectionOrderDate = '01/01/2024';
    const collectionOrderMade = true;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const setSpy = vi.spyOn<any, any>(finesMacStore, 'setAccountCommentsNotes');
    const expectedNote = `A collection order was previously made on ${collectionOrderDate} prior to this account creation`;

    component['addSystemGeneratedNote'](collectionOrderDate, collectionOrderMade);

    expect(setSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        formData: expect.objectContaining({
          fm_account_comments_notes_system_notes: expectedNote,
        }),
      }),
    );
  });
});

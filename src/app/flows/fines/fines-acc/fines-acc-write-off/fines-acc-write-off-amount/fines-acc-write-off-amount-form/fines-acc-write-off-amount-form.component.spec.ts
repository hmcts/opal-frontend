import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FinesAccWriteOffAmountFormComponent } from './fines-acc-write-off-amount-form.component';
import { FINES_ACC_WRITE_OFF_ENTRY_MOCK } from '../../mocks/fines-acc-write-off-entry.mock';
import { OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-account-defendant-details-impositions.mock';

describe('FinesAccWriteOffAmountFormComponent', () => {
  const row = OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK.impositions[0];
  const rows = [
    { ...row, imposition_id: 71, imposed_amount: 20, balance: 10 },
    { ...row, imposition_id: 72, imposed_amount: 20, balance: 10 },
  ];
  const context = {
    accountId: 77,
    type: 'partial',
    heading: FINES_ACC_WRITE_OFF_ENTRY_MOCK.accountHeading,
    version: '"7"',
    rows,
  } as const;

  function mount() {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(FinesAccWriteOffAmountFormComponent);
    fixture.componentRef.setInput('context', context);
    fixture.componentRef.setInput('caption', 'Test account');
    fixture.componentRef.setInput('codes', [
      { category: 'ADMIN', write_off_code_id: 'JCAM-A', reason_description: 'Admin reason' },
      { category: 'JUDICIAL', write_off_code_id: 'J1', reason_description: 'Judicial reason' },
      { category: 'SYSTEM', write_off_code_id: 'S1', reason_description: 'System reason' },
    ]);
    fixture.componentRef.setInput('submitUnavailable', false);
    fixture.detectChanges();
    return fixture;
  }

  afterEach(() => vi.restoreAllMocks());

  it.each(['1.00', '0.005'])('blocks fractional pennies when the other row contains %s', (other) => {
    const fixture = mount();
    const form = fixture.componentInstance;
    const emit = vi.spyOn(form['formSubmit'], 'emit');
    form.form.get('facc_write_off_amount_71')!.setValue(other);
    form.form.get('facc_write_off_amount_72')!.setValue('0.005');
    form.handleFormSubmit(new SubmitEvent('submit'));
    fixture.detectChanges();
    const summary = fixture.nativeElement.querySelector('.govuk-error-summary');
    const error = 'Enter an amount with up to 2 decimal places - 72';
    expect(summary.textContent).toContain(error);
    expect(form.formErrorSummaryMessage).toContainEqual({ fieldId: 'facc_write_off_amount_72', message: error });
    expect(form.formErrorSummaryMessage.some(({ fieldId }) => fieldId === 'facc_write_off_amount_71')).toBe(
      other === '0.005',
    );
    expect(emit).not.toHaveBeenCalled();
  });

  it('keeps values by row, sums whole pence, and clears an incompatible category', () => {
    const fixture = mount();
    const form = fixture.componentInstance.form;
    form.get('facc_write_off_amount_71')!.setValue('0.10');
    form.get('facc_write_off_amount_72')!.setValue('0.20');
    form.get('facc_write_off_reason')!.setValue('ADMIN');
    form.get('facc_write_off_category')!.setValue('JCAM-A');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('£0.30');
    expect(fixture.nativeElement.querySelector('select').textContent).toContain('Admin reason');
    expect(fixture.nativeElement.querySelector('select').textContent).not.toContain('System reason');
    form.get('facc_write_off_reason')!.setValue('JUDICIAL');
    fixture.componentRef.setInput('context', { ...context, rows: [...rows].reverse() });
    fixture.detectChanges();
    expect(form.get('facc_write_off_category')!.value).toBe('');
    expect(form.get('facc_write_off_amount_71')!.value).toBe('0.10');
    expect(fixture.nativeElement.querySelector('select').textContent).toContain('Judicial reason');
  });

  it('keeps submission disabled without a category error when the selected reason has no options', () => {
    const fixture = mount();
    fixture.componentRef.setInput('codes', [
      { category: 'ADMIN', write_off_code_id: 'JCAM-A', reason_description: 'Admin reason' },
    ]);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    component.handleFormSubmit(new SubmitEvent('submit'));
    component.form.controls.facc_write_off_reason.setValue('JUDICIAL');
    fixture.detectChanges();

    expect(component.formErrorSummaryMessage).not.toContainEqual({
      fieldId: 'facc_write_off_category',
      message: 'Select a judicial category',
    });
    expect(fixture.nativeElement.querySelector('select')).toBeNull();
    expect(fixture.nativeElement.querySelector('button[type="submit"]').disabled).toBe(true);
  });

  it('counts supplementary characters once and validates the same limit', () => {
    const fixture = mount();
    const details = fixture.componentInstance.form.get('facc_write_off_details')!;
    details.setValue('x'.repeat(99) + '😀');
    fixture.detectChanges();
    expect(details.valid).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('You have 0 characters remaining');
    details.setValue(details.value + 'x');
    expect(details.hasError('length')).toBe(true);
  });
});

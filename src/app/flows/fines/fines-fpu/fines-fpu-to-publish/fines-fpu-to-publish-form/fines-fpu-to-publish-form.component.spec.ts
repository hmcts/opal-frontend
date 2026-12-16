import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { UtilsService } from '@hmcts/opal-frontend-common/services/utils-service';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FINES_FPU_BUSINESS_UNIT_SELECTION } from '../constants/fines-fpu-to-publish-business-unit-selection.constant';
import { IFinesFpuBusinessUnit } from '../../interfaces/fines-fpu-business-unit.interface';
import { FinesFpuToPublishFormComponent } from './fines-fpu-to-publish-form.component';

describe('FinesFpuToPublishFormComponent', () => {
  const { fieldId } = FINES_FPU_BUSINESS_UNIT_SELECTION;
  const businessUnits: readonly IFinesFpuBusinessUnit[] = [
    { business_unit_id: 12, business_unit_name: 'North', ticket_count: 3 },
    { business_unit_id: 34, business_unit_name: 'Central', ticket_count: 8 },
  ];
  let fixture: ComponentFixture<FinesFpuToPublishFormComponent>;
  let component: FinesFpuToPublishFormComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FinesFpuToPublishFormComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(FinesFpuToPublishFormComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('businessUnits', businessUnits);
  });

  it('copies restored selections into the form without mutating inputs or emitting user changes', () => {
    const selectedIds = Object.freeze([34]);
    const selectionChanged = vi.spyOn(component.selectionChanged, 'emit');
    const unsavedChanges = vi.spyOn(component['unsavedChanges'], 'emit');
    fixture.componentRef.setInput('selectedBusinessUnitIds', selectedIds);
    fixture.detectChanges();

    const control = component.form.controls[fieldId];
    const element = fixture.nativeElement as HTMLElement;

    expect(control.value).toEqual([34]);
    expect(control.value).not.toBe(selectedIds);
    expect(control.pristine).toBe(true);
    expect(element.querySelector<HTMLInputElement>('#fines-fpu-business-unit-34')?.checked).toBe(true);
    expect(selectionChanged).not.toHaveBeenCalled();
    expect(unsavedChanges).not.toHaveBeenCalled();
    expect(selectedIds).toEqual([34]);
  });

  it('marks the selection dirty and emits the value held by the form after checkbox interaction', () => {
    const selectionChanged = vi.spyOn(component.selectionChanged, 'emit');
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    element.querySelector<HTMLInputElement>('#fines-fpu-business-unit-12')!.click();
    fixture.detectChanges();

    expect(component.form.getRawValue()).toEqual({ [fieldId]: [12] });
    expect(component.form.dirty).toBe(true);
    expect(selectionChanged).toHaveBeenCalledExactlyOnceWith([12]);
    expect(element.querySelector<HTMLInputElement>('#fines-fpu-business-unit-12')?.checked).toBe(true);
  });

  it('requires a business unit before emitting the native form submission', () => {
    vi.spyOn(TestBed.inject(UtilsService), 'scrollToTop').mockImplementation(() => {});
    const formSubmit = vi.spyOn(component['formSubmit'], 'emit');
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    const submit = element.querySelector<HTMLButtonElement>('#fines-fpu-register-and-publish')!;

    expect(component.form.controls[fieldId].hasError('required')).toBe(true);
    submit.click();
    expect(formSubmit).not.toHaveBeenCalled();

    element.querySelector<HTMLInputElement>('#fines-fpu-business-unit-12')!.click();
    fixture.detectChanges();
    submit.click();

    expect(component.form.valid).toBe(true);
    expect(formSubmit).toHaveBeenCalledExactlyOnceWith({ formData: { [fieldId]: [12] }, nestedFlow: false });
  });

  it.each([{ selectedIds: [12] }, { selectedIds: [] }])(
    'ignores clicks while publishing with selected business units $selectedIds',
    ({ selectedIds }) => {
      const formSubmit = vi.spyOn(component['formSubmit'], 'emit');
      const summaryErrors = vi.spyOn(component.summaryErrorsChange, 'emit');
      fixture.componentRef.setInput('selectedBusinessUnitIds', selectedIds);
      fixture.componentRef.setInput('publishing', true);
      fixture.detectChanges();
      const element = fixture.nativeElement as HTMLElement;
      const button = element.querySelector<HTMLButtonElement>('#fines-fpu-register-and-publish')!;

      expect(button.disabled).toBe(false);
      button.click();
      fixture.componentRef.setInput('publishing', false);
      fixture.detectChanges();

      expect(formSubmit).not.toHaveBeenCalled();
      expect(summaryErrors).not.toHaveBeenCalled();
    },
  );

  it('announces submission outside the busy form only while publishing', async () => {
    fixture.autoDetectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const form = element.querySelector('form')!;
    expect(form.getAttribute('aria-busy')).toBe('false');
    expect(element.querySelector('[role="status"]')).toBeNull();

    fixture.componentRef.setInput('publishing', true);
    fixture.detectChanges();

    const status = element.querySelector('[role="status"]')!;
    expect(form.getAttribute('aria-busy')).toBe('true');
    expect(form.contains(status)).toBe(false);
    await vi.waitFor(() => expect(status.textContent?.trim()).toBe('Submitting Fixed Penalty tickets for publishing.'));

    fixture.componentRef.setInput('publishing', false);
    fixture.detectChanges();

    expect(form.getAttribute('aria-busy')).toBe('false');
    expect(element.querySelector('[role="status"]')).toBeNull();
  });

  it('stops the inherited form subscription when the component is destroyed', () => {
    const unsavedChanges = vi.spyOn(component['unsavedChanges'], 'emit');
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    element.querySelector<HTMLInputElement>('#fines-fpu-business-unit-12')!.click();
    fixture.detectChanges();

    expect(unsavedChanges).toHaveBeenCalledExactlyOnceWith(true);

    fixture.destroy();
    component.form.controls[fieldId].setValue([34]);

    expect(unsavedChanges).toHaveBeenCalledTimes(1);
  });
});

import { OPAL_FINES_SUSPENSE_ITEM_SUMMARY_EMPTY_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-suspense-item-summary-empty.mock';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-suspense-item-summary.mock';
import { of, Subject, throwError } from 'rxjs';
import { IOpalFinesSuspenseItemSummary } from '@services/fines/opal-fines-service/interfaces/opal-fines-suspense-item-summary.interface';
import { OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-business-unit-ref-data.mock';
import { IOpalFinesBusinessUnitRefData } from '@services/fines/opal-fines-service/interfaces/opal-fines-business-unit-ref-data.interface';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, provideRouter, Router } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FINES_SUSPENSE_ITEM_SEARCH_BUSINESS_UNITS_MOCK } from './mocks/fines-suspense-item-search-business-units.mock';
import { FinesSuspenseItemSearchFormComponent } from './fines-suspense-item-search-form/fines-suspense-item-search-form.component';
import { FinesSuspenseItemStore } from '../stores/fines-suspense-item.store';
import { FinesSuspenseItemSearchComponent } from './fines-suspense-item-search.component';

describe('FinesSuspenseItemSearchComponent', () => {
  let fixture: ComponentFixture<FinesSuspenseItemSearchComponent>;
  let component: FinesSuspenseItemSearchComponent;
  const getSuspenseItemSummary = vi.fn();
  const clearCache = vi.fn();
  let businessUnits: IOpalFinesBusinessUnitRefData;

  beforeEach(async () => {
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    getSuspenseItemSummary.mockReset().mockReturnValue(of(OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK));
    clearCache.mockReset();
    businessUnits = {
      count: 2,
      refData: FINES_SUSPENSE_ITEM_SEARCH_BUSINESS_UNITS_MOCK.map((item) => ({
        ...OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK.refData[0],
        business_unit_id: Number(item.value),
        business_unit_name: item.name,
      })),
    };
    await TestBed.configureTestingModule({
      imports: [FinesSuspenseItemSearchComponent],
      providers: [
        { provide: OpalFines, useValue: { getSuspenseItemSummary, clearCache } },
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { data: { businessUnits } } } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(FinesSuspenseItemSearchComponent);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('supplies the available BUs and initial selection to the form', () => {
    TestBed.inject(FinesSuspenseItemStore).setSelectedBusinessUnitId(22);
    fixture.detectChanges();
    const form: FinesSuspenseItemSearchFormComponent = fixture.debugElement.query(
      By.directive(FinesSuspenseItemSearchFormComponent),
    ).componentInstance;

    expect(form.autoCompleteItems).toEqual(FINES_SUSPENSE_ITEM_SEARCH_BUSINESS_UNITS_MOCK);
    expect(form.initialBusinessUnitId).toBe(22);
    expect(form.form.get('fsis_business_unit_id')?.value).toBe(22);
  });

  it('shows no fabricated choices when the resolved list is empty', () => {
    businessUnits.refData = [];
    businessUnits.count = 0;
    fixture.detectChanges();
    const form: FinesSuspenseItemSearchFormComponent = fixture.debugElement.query(
      By.directive(FinesSuspenseItemSearchFormComponent),
    ).componentInstance;

    expect(form.autoCompleteItems).toEqual([]);
    expect(form.form.get('fsis_business_unit_id')?.value).toBeNull();
  });

  it('returns to Finance when the child Cancel link is clicked', () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;

    page.querySelector<HTMLAnchorElement>('opal-lib-govuk-cancel-link a')!.click();

    expect(navigate).toHaveBeenCalledExactlyOnceWith(['/', 'fines', 'dashboard', 'finance']);
  });
  it('retains a changed BU across page recreation, with a blank reference', () => {
    fixture.detectChanges();
    const child = fixture.debugElement.query(By.directive(FinesSuspenseItemSearchFormComponent)).componentInstance;
    child.form.get('fsis_business_unit_id').setValue(22);
    child.form.get('fsis_suspense_reference_number').setValue('001234');
    fixture.destroy();

    const returnedPage = TestBed.createComponent(FinesSuspenseItemSearchComponent);
    returnedPage.detectChanges();
    const returnedForm = returnedPage.debugElement.query(
      By.directive(FinesSuspenseItemSearchFormComponent),
    ).componentInstance;
    expect(returnedForm.form.get('fsis_business_unit_id').value).toBe(22);
    expect(returnedForm.form.get('fsis_suspense_reference_number').value).toBe('');
    returnedPage.destroy();
  });

  it('automatically selects the sole available BU when there is no saved selection', () => {
    const store = TestBed.inject(FinesSuspenseItemStore);
    businessUnits.refData = [businessUnits.refData[0]];
    businessUnits.count = 1;
    fixture.detectChanges();
    expect(component.initialBusinessUnitId).toBe(11);
    expect(store.selectedBusinessUnitId()).toBe(11);
  });

  it('requests a summary using the criteria submitted by the child', () => {
    fixture.detectChanges();
    const child: FinesSuspenseItemSearchFormComponent = fixture.debugElement.query(
      By.directive(FinesSuspenseItemSearchFormComponent),
    ).componentInstance;
    child.form.setValue({ fsis_business_unit_id: 22, fsis_suspense_reference_number: '001234' });
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(getSuspenseItemSummary).toHaveBeenCalledExactlyOnceWith(22, '1234');
  });
  it('does not call the service when submitted criteria have no BU', () => {
    fixture.detectChanges();
    component.handleFormSubmit({
      formData: { fsis_business_unit_id: null, fsis_suspense_reference_number: '001234' },
      nestedFlow: false,
    });
    expect(getSuspenseItemSummary).not.toHaveBeenCalled();
    expect(clearCache).not.toHaveBeenCalled();
  });

  it('does not request a summary for an invalid form', () => {
    fixture.detectChanges();
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(getSuspenseItemSummary).not.toHaveBeenCalled();
  });

  it.each(['001234', '000999999999999999999'])('passes the normalised child reference %s to the API', (entered) => {
    fixture.detectChanges();
    const child: FinesSuspenseItemSearchFormComponent = fixture.debugElement.query(
      By.directive(FinesSuspenseItemSearchFormComponent),
    ).componentInstance;
    child.form.setValue({ fsis_business_unit_id: 22, fsis_suspense_reference_number: entered });
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(getSuspenseItemSummary).toHaveBeenCalledExactlyOnceWith(22, entered.replace(/^0+/, ''));
  });

  it('does not request a summary for an all-zero reference', () => {
    fixture.detectChanges();
    const child: FinesSuspenseItemSearchFormComponent = fixture.debugElement.query(
      By.directive(FinesSuspenseItemSearchFormComponent),
    ).componentInstance;
    child.form.setValue({ fsis_business_unit_id: 22, fsis_suspense_reference_number: '0000' });
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(getSuspenseItemSummary).not.toHaveBeenCalled();
    expect(clearCache).not.toHaveBeenCalled();
  });

  it('requires confirmation after editing but allows navigation after a valid submission', () => {
    fixture.detectChanges();
    const store = TestBed.inject(FinesSuspenseItemStore);
    expect(store.unsavedChanges()).toBe(false);
    expect(component['canDeactivate']()).toBe(true);
    const child = fixture.debugElement.query(By.directive(FinesSuspenseItemSearchFormComponent)).componentInstance;
    child.form.markAsDirty();
    child.form.setValue({ fsis_business_unit_id: 22, fsis_suspense_reference_number: '1234' });
    expect(component['canDeactivate']()).toBe(false);
    expect(store.unsavedChanges()).toBe(true);
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(component['canDeactivate']()).toBe(true);
    expect(store.unsavedChanges()).toBe(false);
  });

  it.each([
    ['fsis_business_unit_id', 11],
    ['fsis_suspense_reference_number', '5678'],
  ])('restores the leave warning after changing %s following a search', (field, value) => {
    fixture.detectChanges();
    const child: FinesSuspenseItemSearchFormComponent = fixture.debugElement.query(
      By.directive(FinesSuspenseItemSearchFormComponent),
    ).componentInstance;
    child.form.markAsDirty();
    child.form.setValue({ fsis_business_unit_id: 22, fsis_suspense_reference_number: '1234' });
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(component['canDeactivate']()).toBe(true);

    child.form.get(field)!.setValue(value);

    expect(component['canDeactivate']()).toBe(false);
    expect(TestBed.inject(FinesSuspenseItemStore).unsavedChanges()).toBe(true);
  });

  it('restores the leave warning when a lookup fails without further edits', () => {
    const response = new Subject<IOpalFinesSuspenseItemSummary>();
    getSuspenseItemSummary.mockReturnValueOnce(response);
    fixture.detectChanges();
    const child: FinesSuspenseItemSearchFormComponent = fixture.debugElement.query(
      By.directive(FinesSuspenseItemSearchFormComponent),
    ).componentInstance;
    child.form.markAsDirty();
    child.form.setValue({ fsis_business_unit_id: 22, fsis_suspense_reference_number: '1234' });
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(component['canDeactivate']()).toBe(true);

    response.error(new Error('Request failed'));

    expect(component['canDeactivate']()).toBe(false);
    expect(TestBed.inject(FinesSuspenseItemStore).unsavedChanges()).toBe(true);
    expect(component.isSearching()).toBe(false);

    fixture.detectChanges();
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(getSuspenseItemSummary).toHaveBeenCalledTimes(2);
    expect(component.isSearching()).toBe(false);
    expect(component['canDeactivate']()).toBe(true);
  });

  it('keeps the warning while the dirty page remains and clears it on destruction', () => {
    fixture.detectChanges();
    const store = TestBed.inject(FinesSuspenseItemStore);
    component.handleUnsavedChanges(true);
    expect(component['canDeactivate']()).toBe(false);
    expect(store.unsavedChanges()).toBe(true);

    fixture.destroy();
    expect(store.unsavedChanges()).toBe(false);
  });

  it('logs the response and clears the summary cache before each lookup', () => {
    fixture.detectChanges();
    const form = {
      formData: { fsis_business_unit_id: 22, fsis_suspense_reference_number: '001234' },
      nestedFlow: false,
    };
    component.handleFormSubmit(form);
    expect(clearCache).toHaveBeenCalledWith('suspenseItemSummaryCache$');
    expect(console.log).toHaveBeenCalledWith('Suspense item summary:', OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK);
    component.handleFormSubmit(form);
    expect(getSuspenseItemSummary).toHaveBeenCalledTimes(2);
    expect(clearCache).toHaveBeenCalledTimes(2);
  });

  it('ignores repeated parent submissions until the current lookup completes, then allows another', () => {
    const response = new Subject<IOpalFinesSuspenseItemSummary>();
    getSuspenseItemSummary.mockReturnValueOnce(response);
    fixture.detectChanges();
    const form = {
      formData: { fsis_business_unit_id: 22, fsis_suspense_reference_number: '1234' },
      nestedFlow: false,
    };
    component.handleFormSubmit(form);
    component.handleFormSubmit(form);
    expect(getSuspenseItemSummary).toHaveBeenCalledExactlyOnceWith(22, '1234');
    expect(clearCache).toHaveBeenCalledOnce();
    expect(component.isSearching()).toBe(true);

    response.next(OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK);
    response.complete();
    expect(component.isSearching()).toBe(false);
    component.handleFormSubmit(form);
    expect(getSuspenseItemSummary).toHaveBeenCalledTimes(2);
    expect(clearCache).toHaveBeenCalledTimes(2);
    expect(component.isSearching()).toBe(false);
  });

  it('keeps edits and their warning when a repeat submit is ignored, then searches the amended criteria', () => {
    const response = new Subject<IOpalFinesSuspenseItemSummary>();
    getSuspenseItemSummary.mockReturnValueOnce(response);
    fixture.detectChanges();
    const child: FinesSuspenseItemSearchFormComponent = fixture.debugElement.query(
      By.directive(FinesSuspenseItemSearchFormComponent),
    ).componentInstance;
    const page: HTMLElement = fixture.nativeElement;
    const input = page.querySelector<HTMLInputElement>('#fsis_suspense_reference_number')!;
    const submit = () =>
      page.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    child.form.controls['fsis_business_unit_id'].setValue(22);
    input.value = '001234';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    submit();
    fixture.detectChanges();
    expect(child.pending()).toBe(true);
    expect(getSuspenseItemSummary).toHaveBeenCalledExactlyOnceWith(22, '1234');

    child.form.controls['fsis_business_unit_id'].setValue(11);
    input.value = '0005678';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    submit();
    expect(getSuspenseItemSummary).toHaveBeenCalledOnce();
    expect(input.value).toBe('0005678');
    expect(input.matches(':disabled')).toBe(false);
    expect(page.querySelector<HTMLButtonElement>('button[type="submit"]')!.disabled).toBe(false);
    expect(TestBed.inject(FinesSuspenseItemStore).unsavedChanges()).toBe(true);

    response.next(OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK);
    response.complete();
    fixture.detectChanges();
    expect(child.pending()).toBe(false);
    expect(input.value).toBe('0005678');
    expect(TestBed.inject(FinesSuspenseItemStore).selectedBusinessUnitId()).toBe(11);
    expect(component['canDeactivate']()).toBe(false);

    submit();
    expect(getSuspenseItemSummary).toHaveBeenCalledTimes(2);
    expect(getSuspenseItemSummary).toHaveBeenLastCalledWith(11, '5678');
    expect(input.value).toBe('5678');
    expect(component['canDeactivate']()).toBe(true);
  });

  it('accepts an empty HTTP 200 summary as success and allows another lookup', () => {
    getSuspenseItemSummary.mockReturnValueOnce(of(OPAL_FINES_SUSPENSE_ITEM_SUMMARY_EMPTY_MOCK));
    fixture.detectChanges();
    const child: FinesSuspenseItemSearchFormComponent = fixture.debugElement.query(
      By.directive(FinesSuspenseItemSearchFormComponent),
    ).componentInstance;
    child.form.markAsDirty();
    child.form.setValue({ fsis_business_unit_id: 22, fsis_suspense_reference_number: '976399' });
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(console.log).toHaveBeenCalledWith('Suspense item summary:', OPAL_FINES_SUSPENSE_ITEM_SUMMARY_EMPTY_MOCK);
    expect(component.isSearching()).toBe(false);
    expect(component['canDeactivate']()).toBe(true);
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(getSuspenseItemSummary).toHaveBeenCalledTimes(2);
  });

  it('handles request failures without logging an error or a successful result', () => {
    const error = new Error('Request failed');
    getSuspenseItemSummary.mockReturnValue(throwError(() => error));
    fixture.detectChanges();
    component.handleFormSubmit({
      formData: { fsis_business_unit_id: 22, fsis_suspense_reference_number: '001234' },
      nestedFlow: false,
    });
    expect(console.error).not.toHaveBeenCalled();
    expect(console.log).not.toHaveBeenCalled();
  });

  it('unsubscribes from an unfinished lookup when the search component is destroyed', () => {
    const response = new Subject<IOpalFinesSuspenseItemSummary>();
    getSuspenseItemSummary.mockReturnValue(response);
    fixture.detectChanges();
    component.handleFormSubmit({
      formData: { fsis_business_unit_id: 22, fsis_suspense_reference_number: '001234' },
      nestedFlow: false,
    });
    expect(component.isSearching()).toBe(true);
    fixture.destroy();
    expect(component.isSearching()).toBe(false);
    response.next(OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK);
    expect(console.log).not.toHaveBeenCalled();
  });
});

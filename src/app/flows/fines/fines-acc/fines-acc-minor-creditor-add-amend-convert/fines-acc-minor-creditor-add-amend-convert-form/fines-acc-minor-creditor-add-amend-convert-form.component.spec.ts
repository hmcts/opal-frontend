import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { GovukRadioComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-radio';
import { UtilsService } from '@hmcts/opal-frontend-common/services/utils-service';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { FinesAccMinorCreditorAddAmendConvertFormComponent } from './fines-acc-minor-creditor-add-amend-convert-form.component';
import { IFinesAccMinorCreditorAddAmendConvertForm } from '../interfaces/fines-acc-minor-creditor-add-amend-convert-form.interface';
import { FinesAccountStore } from '../../stores/fines-acc.store';
import { MOCK_FINES_ACC_MINOR_CREDITOR_ADD_AMEND_CONVERT_COMPANY_FORM } from '../mocks/fines-acc-minor-creditor-add-amend-convert-company-form.mock';
import { MOCK_FINES_ACC_MINOR_CREDITOR_ADD_AMEND_CONVERT_INDIVIDUAL_FORM } from '../mocks/fines-acc-minor-creditor-add-amend-convert-individual-form.mock';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { RELEASE_1A_1_2_FEATURE_FLAG } from '../../../constants/release-feature-flags.constant';
import { FINES_ACC_MINOR_CREDITOR_ADD_AMEND_CONVERT_BACS_CONTROL_NAMES } from '../constants/fines-acc-minor-creditor-add-amend-convert-control-names-bacs.constant';

describe('FinesAccMinorCreditorAddAmendConvertFormComponent', () => {
  let component: FinesAccMinorCreditorAddAmendConvertFormComponent;
  let fixture: ComponentFixture<FinesAccMinorCreditorAddAmendConvertFormComponent>;
  let originalInitOuterRadios: () => void;

  const companyFormData = MOCK_FINES_ACC_MINOR_CREDITOR_ADD_AMEND_CONVERT_COMPANY_FORM;
  const individualFormData = MOCK_FINES_ACC_MINOR_CREDITOR_ADD_AMEND_CONVERT_INDIVIDUAL_FORM;

  beforeAll(() => {
    originalInitOuterRadios = GovukRadioComponent.prototype['initOuterRadios'];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn<any, any>(GovukRadioComponent.prototype, 'initOuterRadios').mockImplementation(() => {});
  });

  afterAll(() => {
    GovukRadioComponent.prototype['initOuterRadios'] = originalInitOuterRadios;
  });

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FinesAccMinorCreditorAddAmendConvertFormComponent],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: {
            parent: {},
            snapshot: {},
          },
        },
        { provide: Router, useValue: { navigate: vi.fn() } },
        {
          provide: UtilsService,
          useValue: { scrollToTop: vi.fn(), upperCaseAllLetters: (value: string) => value.toUpperCase() },
        },
        {
          provide: FinesAccountStore,
          useValue: {
            getAccountNumber: vi.fn().mockReturnValue('ACC123'),
            party_name: vi.fn().mockReturnValue('Test Creditor'),
          },
        },
      ],
    }).compileComponents();

    TestBed.inject(GlobalStore).setFeatureFlags({ [RELEASE_1A_1_2_FEATURE_FLAG]: true });
  });

  const createComponent = (initialFormData: IFinesAccMinorCreditorAddAmendConvertForm = companyFormData): void => {
    fixture = TestBed.createComponent(FinesAccMinorCreditorAddAmendConvertFormComponent);
    component = fixture.componentInstance;
    component.initialFormData = initialFormData;
    fixture.detectChanges();
  };

  const getControl = (controlName: string) => component.form.get(controlName)!;

  it.each([
    [true, '12345', 'Account number must be between 6 and 8 numbers'],
    [true, '123456789', 'Account number must be between 6 and 8 numbers'],
    [true, '12345A', 'Account number must be between 6 and 8 numbers'],
    [true, '', 'Enter account number'],
    [false, '123456789', 'Account number must be between 6 and 8 digits long'],
    [false, '12345A', 'Enter a valid account number like 00733445'],
    [false, '', 'Enter account number'],
    [false, '12345', 'Account number must be between 6 and 8 digits long'],
  ])('should show account-number error with release flag %s for %s', (enabled, value, message) => {
    TestBed.inject(GlobalStore).setFeatureFlags({ [RELEASE_1A_1_2_FEATURE_FLAG]: enabled });
    createComponent();
    component.form.controls['facc_minor_creditor_bank_account_number'].setValue(value);

    component['handleErrorMessages']();

    expect(component.formControlErrorMessages['facc_minor_creditor_bank_account_number']).toBe(message);
  });

  it('should create', () => {
    createComponent();

    expect(component).toBeTruthy();
  });

  it('should initialise the form controls from company initial form data', () => {
    createComponent();

    expect(component.form.get(component.controls.creditorType)?.value).toBe('company');
    expect(component.form.get(component.controls.companyName)?.value).toBe('Test Organisation');
    expect(component.form.get(component.controls.addressLine1)?.value).toBe('123 Main Street');
    expect(component.form.get(component.controls.payByBacs)?.value).toBe(true);
    expect(component.form.get(component.controls.bankAccountNumber)?.value).toBe('12345678');
  });

  it('should keep saved bank values hidden when the initial BACS selection is null', () => {
    createComponent({
      formData: {
        ...companyFormData.formData,
        facc_minor_creditor_pay_by_bacs: null,
      },
      nestedFlow: false,
    });

    expect(getControl(component.controls.payByBacs).value).toBeNull();
    for (const name of FINES_ACC_MINOR_CREDITOR_ADD_AMEND_CONVERT_BACS_CONTROL_NAMES) {
      expect(getControl(name).value).toBe(companyFormData.formData[name]);
    }
    expect(fixture.nativeElement.querySelector(`input[name="${component.controls.bankAccountName}"]`)).toBeNull();
  });

  it('should render the header and BACS controls when BACS details are provided', () => {
    createComponent();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.textContent).toContain('ACC123 - Test Creditor');
    expect(element.textContent).toContain('Minor creditor details');
    expect(element.textContent).toContain('Company name');
    expect(element.textContent).toContain('Name on account');
  });

  it('should render individual controls and hide BACS controls when BACS details are not provided', () => {
    createComponent(individualFormData);
    const element = fixture.nativeElement as HTMLElement;

    expect(element.textContent).toContain('Title');
    expect(element.textContent).toContain('First names');
    expect(element.textContent).toContain('Last name');
    expect(element.textContent).not.toContain('Name on account');
  });

  it('should keep both creditor conditional containers in the DOM for GOV.UK radio initialisation', () => {
    createComponent();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector(`#${component.individualConditionalId}`)).toBeTruthy();
    expect(element.querySelector(`#${component.companyConditionalId}`)).toBeTruthy();
  });

  it('should emit form data when a valid save is submitted', () => {
    createComponent();
    const emitSpy = vi.spyOn(component['formSubmit'], 'emit');

    component.handleFormSubmit({ submitter: null } as SubmitEvent);

    expect(emitSpy).toHaveBeenCalledWith({
      formData: expect.objectContaining({
        facc_minor_creditor_creditor_type: 'company',
        facc_minor_creditor_company_name: 'Test Organisation',
        facc_minor_creditor_pay_by_bacs: true,
        facc_minor_creditor_bank_account_number: '12345678',
      }),
      nestedFlow: false,
    });
  });

  it('should emit cancel when requested', () => {
    createComponent();
    const emitSpy = vi.spyOn(component.cancelRequested, 'emit');
    const unsavedChangesSpy = vi.spyOn(component['unsavedChanges'], 'emit');

    getControl(component.controls.addressLine1).markAsDirty();

    component.handleCancel();

    expect(unsavedChangesSpy).toHaveBeenCalledWith(true);
    expect(emitSpy).toHaveBeenCalled();
  });

  it('should initialise company controls as active and individual controls as inactive', () => {
    createComponent();

    expect(getControl(component.controls.companyName).enabled).toBe(true);
    expect(component.form.get(component.controls.title)).toBeNull();
    expect(component.form.get(component.controls.forenames)).toBeNull();
    expect(component.form.get(component.controls.surname)).toBeNull();

    getControl(component.controls.companyName).setValue('');

    expect(getControl(component.controls.companyName).hasError('required')).toBe(true);
  });

  it('should switch to individual controls and clear the company name', () => {
    createComponent();

    getControl(component.controls.creditorType).setValue('individual');
    fixture.detectChanges();

    expect(component.form.get(component.controls.companyName)).toBeNull();
    expect(getControl(component.controls.title).enabled).toBe(true);
    expect(getControl(component.controls.forenames).enabled).toBe(true);
    expect(getControl(component.controls.surname).enabled).toBe(true);
    expect(getControl(component.controls.forenames).hasError('required')).toBe(true);
    expect(getControl(component.controls.surname).hasError('required')).toBe(true);
  });

  it('should switch to company controls and clear individual details', () => {
    createComponent(individualFormData);

    getControl(component.controls.creditorType).setValue('company');
    fixture.detectChanges();

    expect(component.form.get(component.controls.title)).toBeNull();
    expect(component.form.get(component.controls.forenames)).toBeNull();
    expect(component.form.get(component.controls.surname)).toBeNull();
    expect(getControl(component.controls.companyName).enabled).toBe(true);

    getControl(component.controls.companyName).setValue('');

    expect(getControl(component.controls.companyName).hasError('required')).toBe(true);
  });

  it('should remove all creditor name controls when creditor type is cleared', () => {
    createComponent(individualFormData);
    getControl(component.controls.forenames).setValue('Name to clear');

    getControl(component.controls.creditorType).setValue(null);
    fixture.detectChanges();

    expect(component.form.get(component.controls.title)).toBeNull();
    expect(component.form.get(component.controls.forenames)).toBeNull();
    expect(component.form.get(component.controls.surname)).toBeNull();
    expect(component.form.get(component.controls.companyName)).toBeNull();
    expect(getControl(component.controls.creditorType).hasError('required')).toBe(true);
  });

  it('should only add active creditor detail controls during initial form setup', () => {
    createComponent({
      formData: {
        ...companyFormData.formData,
        facc_minor_creditor_title: 'Ms',
        facc_minor_creditor_forenames: 'Inactive',
        facc_minor_creditor_surname: 'PERSON',
      },
      nestedFlow: false,
    });

    expect(getControl(component.controls.companyName).enabled).toBe(true);
    expect(component.form.get(component.controls.title)).toBeNull();
    expect(component.form.get(component.controls.forenames)).toBeNull();
    expect(component.form.get(component.controls.surname)).toBeNull();
  });

  it.each([true, false])('should restore saved bank details when unticked after valid edits: %s', (validEdits) => {
    createComponent();
    const emitSpy = vi.spyOn(component['formSubmit'], 'emit');
    getControl(component.controls.bankAccountName).setValue(validEdits ? 'Edited Account' : '');
    getControl(component.controls.bankSortCode).setValue(validEdits ? '309430' : 'invalid');
    getControl(component.controls.bankAccountNumber).setValue(validEdits ? '98765432' : 'invalid');
    getControl(component.controls.bankAccountReference).setValue(validEdits ? 'EDITED-REF' : '');
    getControl(component.controls.addressLine1).setValue('Changed Road');
    getControl(component.controls.addressLine1).markAsDirty();
    expect(component.form.valid).toBe(validEdits);
    component['handleErrorMessages']();

    getControl(component.controls.payByBacs).setValue(false);
    fixture.detectChanges();

    for (const name of FINES_ACC_MINOR_CREDITOR_ADD_AMEND_CONVERT_BACS_CONTROL_NAMES) {
      expect(getControl(name).value).toBe(companyFormData.formData[name]);
      expect(getControl(name).pristine).toBe(true);
      expect(getControl(name).untouched).toBe(true);
      expect(getControl(name).errors).toBeNull();
      expect(component.formControlErrorMessages[name]).toBeFalsy();
    }
    expect(getControl(component.controls.addressLine1).value).toBe('Changed Road');
    expect(getControl(component.controls.addressLine1).dirty).toBe(true);
    expect(fixture.nativeElement.querySelector(`input[name="${component.controls.bankAccountName}"]`)).toBeNull();
    expect(component.form.valid).toBe(true);

    component.handleFormSubmit({ submitter: null } as SubmitEvent);

    expect(emitSpy).toHaveBeenCalledWith({
      formData: expect.objectContaining({
        facc_minor_creditor_pay_by_bacs: false,
        facc_minor_creditor_bank_account_name: companyFormData.formData.facc_minor_creditor_bank_account_name,
        facc_minor_creditor_bank_sort_code: companyFormData.formData.facc_minor_creditor_bank_sort_code,
        facc_minor_creditor_bank_account_number: companyFormData.formData.facc_minor_creditor_bank_account_number,
        facc_minor_creditor_bank_account_reference: companyFormData.formData.facc_minor_creditor_bank_account_reference,
      }),
      nestedFlow: false,
    });
  });

  it('should reveal the original saved values when BACS is checked again', () => {
    createComponent({
      formData: { ...companyFormData.formData, facc_minor_creditor_pay_by_bacs: false },
      nestedFlow: false,
    });
    expect(fixture.nativeElement.querySelector(`input[name="${component.controls.bankAccountName}"]`)).toBeNull();
    const checkbox = fixture.nativeElement.querySelector(
      `input[name="${component.controls.payByBacs}"]`,
    ) as HTMLInputElement;

    checkbox.click();
    fixture.detectChanges();
    getControl(component.controls.bankAccountName).setValue('Unsaved name');
    checkbox.click();
    fixture.detectChanges();
    checkbox.click();
    fixture.detectChanges();

    for (const name of FINES_ACC_MINOR_CREDITOR_ADD_AMEND_CONVERT_BACS_CONTROL_NAMES) {
      const input = fixture.nativeElement.querySelector(`input[name="${name}"]`) as HTMLInputElement;
      expect(input.value).toBe(companyFormData.formData[name]);
      expect(component.initialFormData.formData[name]).toBe(companyFormData.formData[name]);
    }
  });

  it('should restore empty bank values when an account had no saved bank details', () => {
    createComponent(individualFormData);
    getControl(component.controls.payByBacs).setValue(true);
    getControl(component.controls.bankAccountName).setValue('Unsaved name');
    getControl(component.controls.payByBacs).setValue(false);
    fixture.detectChanges();

    for (const name of FINES_ACC_MINOR_CREDITOR_ADD_AMEND_CONVERT_BACS_CONTROL_NAMES) {
      expect(getControl(name).value).toBeNull();
      expect(getControl(name).errors).toBeNull();
    }
    expect(component.form.valid).toBe(true);
  });

  it('should apply BACS required, length and numeric validators when payment details are ticked', () => {
    createComponent(individualFormData);

    getControl(component.controls.payByBacs).setValue(true);
    fixture.detectChanges();

    expect(getControl(component.controls.bankAccountName).enabled).toBe(true);
    expect(getControl(component.controls.bankAccountName).hasError('required')).toBe(true);

    getControl(component.controls.bankSortCode).setValue('12345');
    expect(getControl(component.controls.bankSortCode).hasError('invalidSortCode')).toBe(true);

    getControl(component.controls.bankSortCode).setValue('1234567');
    expect(getControl(component.controls.bankSortCode).hasError('invalidSortCode')).toBe(true);

    getControl(component.controls.bankSortCode).setValue('12345A');
    expect(getControl(component.controls.bankSortCode).hasError('invalidSortCode')).toBe(true);

    getControl(component.controls.bankSortCode).setValue('12-34-56');
    expect(getControl(component.controls.bankSortCode).valid).toBe(true);

    getControl(component.controls.bankAccountNumber).setValue('12345');
    expect(getControl(component.controls.bankAccountNumber).hasError('minlength')).toBe(true);

    getControl(component.controls.bankAccountNumber).setValue('123456789');
    expect(getControl(component.controls.bankAccountNumber).hasError('maxlength')).toBe(true);

    getControl(component.controls.bankAccountNumber).setValue('ABC12345');
    expect(getControl(component.controls.bankAccountNumber).hasError('numericalTextPattern')).toBe(true);
  });

  it('should show the add minor creditor details error until the selected type has details', () => {
    createComponent({
      formData: {
        ...individualFormData.formData,
        facc_minor_creditor_title: null,
        facc_minor_creditor_forenames: null,
        facc_minor_creditor_surname: null,
      },
      nestedFlow: false,
    });

    expect(getControl(component.controls.creditorType).hasError('minorCreditorDetailsMissing')).toBe(true);

    getControl(component.controls.forenames).setValue('Ada');

    expect(getControl(component.controls.creditorType).hasError('minorCreditorDetailsMissing')).toBe(false);
  });

  it('should surface validation errors in the form error summary on submit', () => {
    createComponent({
      formData: {
        ...individualFormData.formData,
        facc_minor_creditor_title: null,
        facc_minor_creditor_forenames: null,
        facc_minor_creditor_surname: null,
      },
      nestedFlow: false,
    });
    const emitSpy = vi.spyOn(component['formSubmit'], 'emit');

    component.handleFormSubmit({ submitter: null } as SubmitEvent);

    expect(emitSpy).not.toHaveBeenCalled();
    expect(component.formControlErrorMessages[component.controls.creditorType]).toBe('Add minor creditor details');
    expect(component.formErrorSummaryMessage).toContainEqual({
      fieldId: component.controls.creditorType,
      message: 'Add minor creditor details',
    });
  });

  it('should apply optional address validators', () => {
    createComponent();

    getControl(component.controls.addressLine1).setValue('A'.repeat(31));
    expect(getControl(component.controls.addressLine1).hasError('maxlength')).toBe(true);

    getControl(component.controls.postCode).setValue('AB12 3CD');
    expect(getControl(component.controls.postCode).hasError('alphanumericTextPattern')).toBe(false);

    getControl(component.controls.postCode).setValue('');
    expect(getControl(component.controls.postCode).hasError('alphanumericTextPattern')).toBe(false);

    getControl(component.controls.postCode).setValue('AB12-3CD');
    expect(getControl(component.controls.postCode).hasError('alphanumericTextPattern')).toBe(true);

    const postcodeInput = fixture.nativeElement.querySelector(
      `input[name="${component.controls.postCode}"]`,
    ) as HTMLInputElement | null;
    if (!postcodeInput) throw new Error('Postcode input not found');

    getControl(component.controls.postCode).setValue('  AB1  3CD ');
    postcodeInput.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    fixture.detectChanges();
    expect(getControl(component.controls.postCode).value).toBe('AB1  3CD');
    expect(getControl(component.controls.postCode).hasError('maxlength')).toBe(false);

    getControl(component.controls.postCode).setValue('AB12 3CDA');
    expect(getControl(component.controls.postCode).hasError('maxlength')).toBe(true);
  });
});

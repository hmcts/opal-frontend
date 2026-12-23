import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FinesAccEnfActionAddFormComponent } from './fines-acc-enf-action-add-form.component';
import { FINES_ACC_ENF_ACTION_ADD_API_DATA_KEYS } from '../constants/fines-acc-enf-action-add-api-data-keys.constant';
import { FINES_ACC_ENF_ACTION_ADD_FIELD_TYPES } from '../constants/fines-acc-enf-action-add-field-types.constant';
import { FINES_ACC_ENF_ACTION_ADD_FORM_CONTROL_NAMES } from '../constants/fines-acc-enf-action-add-control-names.constant';
import { FINES_ACC_ENF_ACTION_ADD_PAYMENT_TERM_KEYS } from '../constants/fines-acc-enf-action-add-payment-term-keys.constant';
import { IFinesAccEnfActionAddFormField } from '../interfaces/fines-acc-enf-action-add-form-field.interface';
import { FINES_ACC_ENF_ACTION_ADD_COLLECTION_TYPE_FORM_FIELD_MOCK } from '../mocks/fines-acc-enf-action-add-collection-type-form-field.mock';
import { FINES_ACC_ENF_ACTION_ADD_FORM_FIELDS_MOCK } from '../mocks/fines-acc-enf-action-add-form-fields.mock';
import { FinesAccEnfActionAddService } from '../services/fines-acc-enf-action-add.service';
import { FINES_ACC_ENF_ACTION_ADD_TEXTAREA_VALIDATION_FORM_FIELDS_MOCK } from '../mocks/fines-acc-enf-action-add-textarea-validation-form-fields.mock';

describe('FinesAccEnfActionAddFormComponent', () => {
  let component: FinesAccEnfActionAddFormComponent;
  let fixture: ComponentFixture<FinesAccEnfActionAddFormComponent>;

  const controlNames = FINES_ACC_ENF_ACTION_ADD_FORM_CONTROL_NAMES;

  const createComponent = (
    showPaymentTerms = true,
    fields: IFinesAccEnfActionAddFormField[] = FINES_ACC_ENF_ACTION_ADD_FORM_FIELDS_MOCK,
  ) => {
    fixture = TestBed.createComponent(FinesAccEnfActionAddFormComponent);
    component = fixture.componentInstance;
    component.accountNumber = '177A';
    component.actionTitle = 'Reminder of Unpaid Fine (REM)';
    component.fields = structuredClone(fields);
    component.partyName = 'Ms Anna GRAHAM';
    component.showPaymentTerms = showPaymentTerms;
    fixture.detectChanges();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FinesAccEnfActionAddFormComponent],
      providers: [{ provide: ActivatedRoute, useValue: { snapshot: { params: {}, data: {} } } }],
    }).compileComponents();
  });

  it('should create dynamic controls and payment term controls', () => {
    createComponent();

    expect(component).toBeTruthy();
    expect(component.form.get('fines-acc-enf-action-add_reason')).toBeTruthy();
    expect(component.form.get('fines-acc-enf-action-add_cy_reason')).toBeTruthy();
    expect(component.form.get('fines-acc-enf-action-add_hearing_date')).toBeTruthy();
    expect(component.form.get('fines-acc-enf-action-add_amount')).toBeTruthy();
    expect(component.form.get(controlNames.addPaymentTerms)).toBeTruthy();
    expect(component.form.get(controlNames.paymentTerms)).toBeTruthy();
    expect(component.form.get(controlNames.payByDate)).toBeTruthy();
  });

  it('should render input ids and names with the enforcement action prefix', () => {
    createComponent();
    const element = fixture.nativeElement as HTMLElement;

    expect(component.inputName('fines-acc-enf-action-add_reason')).toBe('fines-acc-enf-action-add_reason');
    expect(element.querySelector('#fines-acc-enf-action-add_reason')).toBeTruthy();
    expect(element.querySelector('[name="fines-acc-enf-action-add_reason"]')).toBeTruthy();
    expect(element.querySelector('#fines-acc-enf-action-add_add_payment_terms-yes')).toBeTruthy();
    expect(element.querySelector('[name="fines-acc-enf-action-add_add_payment_terms"]')).toBeTruthy();
  });

  it('should show payment terms fields below the add payment terms radios when yes is selected', async () => {
    createComponent();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('#fines-acc-enf-action-add_payment_terms')).toBeNull();
    expect(
      element
        .querySelector('#fines-acc-enf-action-add_add_payment_terms .govuk-radios')
        ?.classList.contains('govuk-radios--inline'),
    ).toBe(true);

    const yesRadio = element.querySelector<HTMLInputElement>('#fines-acc-enf-action-add_add_payment_terms-yes')!;
    yesRadio.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(component.showPaymentTermsFields).toBe(true);
    expect(element.textContent).toContain('Select payment terms');
    expect(
      element
        .querySelector('#fines-acc-enf-action-add-payment-terms-section')
        ?.classList.contains('fines-acc-enf-action-add-form__payment-terms-section'),
    ).toBe(true);

    const noRadio = element.querySelector('#fines-acc-enf-action-add_add_payment_terms-no')!;
    const paymentTermsFieldset = element.querySelector('#fines-acc-enf-action-add_payment_terms')!;
    expect(paymentTermsFieldset.closest('[hidden]')).toBeNull();
    expect(noRadio.compareDocumentPosition(paymentTermsFieldset) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('should render menu fields as radios instead of a select', () => {
    createComponent(false, [FINES_ACC_ENF_ACTION_ADD_COLLECTION_TYPE_FORM_FIELD_MOCK]);
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('select#fines-acc-enf-action-add_collection_type')).toBeNull();
    expect(element.querySelector('#fines-acc-enf-action-add_collection_type-standard')).toBeTruthy();
    expect(element.querySelector('#fines-acc-enf-action-add_collection_type-fast_track')).toBeTruthy();
    expect(element.querySelector('[name="fines-acc-enf-action-add_collection_type"]')).toBeTruthy();
  });

  it('keeps distinct radio option IDs when their backend values normalise to the same text', () => {
    const { fields } = TestBed.inject(FinesAccEnfActionAddService).mapResultParamsToFormStructure(
      JSON.stringify([
        {
          name: 'cy_choice',
          prompt: 'Choice',
          type: 'menu-radio',
          options: [
            { value: 'a-b', name: 'Choice one' },
            { value: 'a_b', name: 'Choice two' },
          ],
        },
      ]),
    );
    createComponent(false, fields);
    const element = fixture.nativeElement as HTMLElement;
    const radio = (label: string): HTMLInputElement => {
      const labels = [...element.querySelectorAll('label')];
      return labels.find((item) => item.textContent?.trim() === label)!.control as HTMLInputElement;
    };

    const first = radio('Choice one');
    const second = radio('Choice two');
    expect(first.id).not.toBe(second.id);
    expect(first.value).toBe('a-b');
    expect(second.value).toBe('a_b');

    second.click();
    expect(component.form.get(fields[0].controlName)?.value).toBe('a_b');
  });

  it('honours the minimum selection count on a populated optional Welsh checkbox group', () => {
    const { fields } = TestBed.inject(FinesAccEnfActionAddService).mapResultParamsToFormStructure(
      JSON.stringify([
        { name: 'cy_options', prompt: 'Options', type: 'menu-checkbox', min: 2, max: 2, options: ['A', 'B', 'C'] },
      ]),
    );
    createComponent(false, fields);
    const root = component.form.get(fields[0].controlName)!;
    const select = (option: string) => component.form.get(`${fields[0].controlName}_${option}`)!.setValue(true);

    expect(root.valid).toBe(true);
    select('a');
    expect(root.hasError('min')).toBe(true);
    select('b');
    expect(root.valid).toBe(true);
    select('c');
    expect(root.hasError('max')).toBe(true);
  });

  it('should render autocomplete fields for menu-autocomplete parameters', () => {
    createComponent(false, [
      {
        controlName: 'fines-acc-enf-action-add_enforcer',
        parameterName: 'enforcer',
        label: 'Enforcer',
        type: FINES_ACC_ENF_ACTION_ADD_FIELD_TYPES.menuAutocomplete,
        required: true,
        options: [{ value: 1, name: 'Enforcer One (1)' }],
        apiData: FINES_ACC_ENF_ACTION_ADD_API_DATA_KEYS.enforcers,
      },
    ]);
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('opal-lib-alphagov-accessible-autocomplete')).toBeTruthy();
    expect(element.querySelector('#fines-acc-enf-action-add_enforcer')).toBeTruthy();
  });

  it('should render checkbox fields for menu-checkbox parameters and enforce max selections', () => {
    createComponent(false, [
      {
        controlName: 'fines-acc-enf-action-add_selecthowitwillbeserved',
        parameterName: 'selecthowitwillbeserved',
        label: 'Select how it will be served',
        type: FINES_ACC_ENF_ACTION_ADD_FIELD_TYPES.menuCheckbox,
        required: false,
        min: 0,
        max: 1,
        options: [
          { value: 'Consecutive', name: 'Consecutive' },
          { value: 'Concurrent', name: 'Concurrent' },
        ],
        checkboxControls: [
          {
            controlName: 'fines-acc-enf-action-add_selecthowitwillbeserved_consecutive',
            option: { value: 'Consecutive', name: 'Consecutive' },
          },
          {
            controlName: 'fines-acc-enf-action-add_selecthowitwillbeserved_concurrent',
            option: { value: 'Concurrent', name: 'Concurrent' },
          },
        ],
      },
    ]);
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('#fines-acc-enf-action-add_selecthowitwillbeserved_consecutive')).toBeTruthy();
    expect(element.querySelector('#fines-acc-enf-action-add_selecthowitwillbeserved_concurrent')).toBeTruthy();

    component.form.get('fines-acc-enf-action-add_selecthowitwillbeserved_consecutive')!.setValue(true);
    component.form.get('fines-acc-enf-action-add_selecthowitwillbeserved_concurrent')!.setValue(true);

    expect(component.form.get('fines-acc-enf-action-add_selecthowitwillbeserved')?.hasError('max')).toBe(true);
  });

  it('should size text fields by max length and render max-1000 text fields as textareas', () => {
    const { fields } = TestBed.inject(FinesAccEnfActionAddService).mapResultParamsToFormStructure(
      JSON.stringify([
        { name: 'short_code', prompt: 'Short code', type: 'text', max: 5 },
        { name: 'reason', prompt: 'Reason', type: 'text', max: 60 },
        { name: 'long_text', prompt: 'Long text', type: 'text', max: 100 },
        { name: 'notes', prompt: 'Notes', type: 'text', max: 1000 },
      ]),
    );
    createComponent(false, fields);
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('#fines-acc-enf-action-add_short_code')?.className).toContain('govuk-input--width-5');
    expect(element.querySelector('#fines-acc-enf-action-add_reason')?.className).toContain('govuk-input--width-60');
    expect(element.querySelector('#fines-acc-enf-action-add_long_text')?.className).toContain('govuk-input--width-100');
    expect(element.querySelector('textarea#fines-acc-enf-action-add_notes')).toBeTruthy();
    expect(component.form.get('fines-acc-enf-action-add_notes')).toBeTruthy();
  });

  it('should validate textarea minimum length and return no class for unsupported max lengths', () => {
    createComponent(false, FINES_ACC_ENF_ACTION_ADD_TEXTAREA_VALIDATION_FORM_FIELDS_MOCK);

    component.form.get('fines-acc-enf-action-add_notes')!.setValue('abc');

    expect(component.form.get('fines-acc-enf-action-add_notes')?.hasError('minlength')).toBe(true);
    expect(
      component.textInputClasses({
        controlName: 'fines-acc-enf-action-add_long_text',
        parameterName: 'long_text',
        label: 'Long text',
        type: FINES_ACC_ENF_ACTION_ADD_FIELD_TYPES.text,
        required: false,
        max: 61,
        options: [],
      }),
    ).toBe('');
  });

  it('should validate dynamic text and textarea fields using the common single-byte ASCII validator', () => {
    createComponent(false, [
      {
        controlName: 'fines-acc-enf-action-add_reason',
        parameterName: 'reason',
        label: 'Reason',
        type: FINES_ACC_ENF_ACTION_ADD_FIELD_TYPES.text,
        required: false,
        options: [],
      },
      {
        controlName: 'fines-acc-enf-action-add_notes',
        parameterName: 'notes',
        label: 'Notes',
        type: FINES_ACC_ENF_ACTION_ADD_FIELD_TYPES.textarea,
        required: false,
        max: 1000,
        options: [],
      },
    ]);

    component.form.get('fines-acc-enf-action-add_reason')!.setValue('Reason with café');
    component.form.get('fines-acc-enf-action-add_notes')!.setValue('Long Welsh text: rheswm â nodiadau');

    expect(component.form.get('fines-acc-enf-action-add_reason')?.hasError('singleAsciiCharacters')).toBe(true);
    expect(component.form.get('fines-acc-enf-action-add_notes')?.hasError('singleAsciiCharacters')).toBe(true);

    component.form.get('fines-acc-enf-action-add_reason')!.setValue("Reason, with hyphens - and apostrophes'");
    component.form.get('fines-acc-enf-action-add_notes')!.setValue('1000 character notes, still ASCII only.');

    expect(component.form.get('fines-acc-enf-action-add_reason')?.valid).toBe(true);
    expect(component.form.get('fines-acc-enf-action-add_notes')?.valid).toBe(true);
  });

  it('should apply configured decimal and integer min/max validators', () => {
    createComponent(false, [
      {
        controlName: 'fines-acc-enf-action-add_amount',
        parameterName: 'amount',
        label: 'Amount',
        type: FINES_ACC_ENF_ACTION_ADD_FIELD_TYPES.decimal,
        required: false,
        min: 10,
        max: 20,
        options: [],
      },
      {
        controlName: 'fines-acc-enf-action-add_days',
        parameterName: 'days',
        label: 'Days',
        type: FINES_ACC_ENF_ACTION_ADD_FIELD_TYPES.integer,
        required: false,
        min: 2,
        max: 5,
        options: [],
      },
    ]);

    component.form.get('fines-acc-enf-action-add_amount')!.setValue('9.00');
    component.form.get('fines-acc-enf-action-add_days')!.setValue('6');

    expect(component.form.get('fines-acc-enf-action-add_amount')?.hasError('min')).toBe(true);
    expect(component.form.get('fines-acc-enf-action-add_days')?.hasError('max')).toBe(true);

    component.form.get('fines-acc-enf-action-add_amount')!.setValue('21.00');
    component.form.get('fines-acc-enf-action-add_days')!.setValue('1');

    expect(component.form.get('fines-acc-enf-action-add_amount')?.hasError('max')).toBe(true);
    expect(component.form.get('fines-acc-enf-action-add_days')?.hasError('min')).toBe(true);
  });

  it('should handle dynamic fields without optional validator metadata', () => {
    createComponent(false, [
      {
        controlName: 'fines-acc-enf-action-add_days',
        parameterName: 'days',
        label: 'Days',
        type: FINES_ACC_ENF_ACTION_ADD_FIELD_TYPES.integer,
        required: false,
        options: [],
      },
      {
        controlName: 'fines-acc-enf-action-add_text',
        parameterName: 'text',
        label: 'Text',
        type: FINES_ACC_ENF_ACTION_ADD_FIELD_TYPES.text,
        required: false,
        min: 0,
        options: [],
      },
      {
        controlName: 'fines-acc-enf-action-add_notes',
        parameterName: 'notes',
        label: 'Notes',
        type: FINES_ACC_ENF_ACTION_ADD_FIELD_TYPES.textarea,
        required: false,
        min: 0,
        options: [],
      },
      {
        controlName: 'fines-acc-enf-action-add_optional_checkbox',
        parameterName: 'optional_checkbox',
        label: 'Optional checkbox',
        type: FINES_ACC_ENF_ACTION_ADD_FIELD_TYPES.menuCheckbox,
        required: false,
        options: [{ value: 'A', name: 'A' }],
        checkboxControls: [
          {
            controlName: 'fines-acc-enf-action-add_optional_checkbox_a',
            option: { value: 'A', name: 'A' },
          },
        ],
      },
    ]);

    expect(component.form.get('fines-acc-enf-action-add_days')?.valid).toBe(true);
    expect(component.form.get('fines-acc-enf-action-add_text')?.valid).toBe(true);
    expect(component.form.get('fines-acc-enf-action-add_notes')?.valid).toBe(true);
    expect(component.form.get('fines-acc-enf-action-add_optional_checkbox')?.valid).toBe(true);
  });

  it('should use checkbox selection defaults when min and max are not supplied', () => {
    createComponent(false, [
      {
        controlName: 'fines-acc-enf-action-add_selecthowitwillbeserved',
        parameterName: 'selecthowitwillbeserved',
        label: 'Select how it will be served',
        type: FINES_ACC_ENF_ACTION_ADD_FIELD_TYPES.menuCheckbox,
        required: true,
        options: [{ value: 'Consecutive', name: 'Consecutive' }],
        checkboxControls: [
          {
            controlName: 'fines-acc-enf-action-add_selecthowitwillbeserved_consecutive',
            option: { value: 'Consecutive', name: 'Consecutive' },
          },
        ],
      },
    ]);

    expect(component.form.get('fines-acc-enf-action-add_selecthowitwillbeserved')?.hasError('required')).toBe(true);

    component.form.get('fines-acc-enf-action-add_selecthowitwillbeserved_consecutive')!.setValue(true);

    expect(component.form.get('fines-acc-enf-action-add_selecthowitwillbeserved')?.valid).toBe(true);
  });

  it('should return default helper values when optional field metadata is missing', () => {
    createComponent(false);
    const fieldWithoutMax = {
      controlName: 'fines-acc-enf-action-add_notes',
      parameterName: 'notes',
      label: 'Notes',
      type: FINES_ACC_ENF_ACTION_ADD_FIELD_TYPES.textarea,
      required: false,
      options: [],
    };

    expect(component.textInputClasses(fieldWithoutMax)).toBe('');
    expect(component.textAreaCharacterLimit(fieldWithoutMax)).toBe(1000);
    expect(component.dateBoundary(10)).toBe('');
    expect(component.dateBoundary('2026-05-28')).toBe('2026-05-28');
    expect(component.radioOptionInputName('fines-acc-enf-action-add_type', '', 2)).toBe(
      'fines-acc-enf-action-add_type-2',
    );
    expect(component.selectedCheckboxOptions(fieldWithoutMax)).toEqual([]);
  });

  it('keeps a radio ID distinct when another option uses its position as a fallback', () => {
    createComponent(false);
    expect(
      component.radioOptionInputName('type', '1', 0, [
        { name: 'One', value: '1' },
        { name: 'Empty value', value: '' },
      ]),
    ).toBe(component.inputName('type') + '-1-0');
  });

  it('preserves a supplied English date hint and associates decimal errors with their input', () => {
    createComponent(false);
    const field = {
      ...FINES_ACC_ENF_ACTION_ADD_FORM_FIELDS_MOCK[0],
      parameterName: 'hearingdate',
      hint: 'Use the date on the notice',
    };
    expect(component.dateHint(field)).toBe(field.hint);

    component.formControlErrorMessages[field.controlName] = 'Enter a valid amount';
    const inputId = component.inputName(field.controlName);
    expect(component.decimalDescribedBy(field)).toBe(`${inputId}-hint ${inputId}-error-message`);
  });

  it('should not create payment term controls when payment terms are hidden', () => {
    createComponent(false);

    expect(component.form.get(controlNames.addPaymentTerms)).toBeNull();
    expect(component.form.get(controlNames.paymentTerms)).toBeNull();
  });

  it('should validate required dynamic fields and paired Welsh fields', () => {
    createComponent();
    const englishControl = component.form.get('fines-acc-enf-action-add_reason')!;
    const welshControl = component.form.get('fines-acc-enf-action-add_cy_reason')!;

    englishControl.setValue(' ');
    welshControl.setValue(' ');
    expect(englishControl.hasError('required')).toBe(true);
    expect(welshControl.hasError('required')).toBe(true);
    welshControl.reset();

    englishControl.setValue('English reason');
    component.form.updateValueAndValidity();

    expect(welshControl.hasError('pairedLanguage')).toBe(true);
    expect(englishControl.hasError('required')).toBe(false);

    welshControl.setValue('Rheswm');
    component.form.updateValueAndValidity();

    expect(welshControl.hasError('pairedLanguage')).toBe(false);
  });

  it('should validate date and decimal dynamic fields', () => {
    createComponent();
    const dateControl = component.form.get('fines-acc-enf-action-add_hearing_date')!;
    const amountControl = component.form.get('fines-acc-enf-action-add_amount')!;

    dateControl.setValue('31/02/2026');
    amountControl.setValue('10.123');

    expect(dateControl.hasError('invalidDate')).toBe(true);
    expect(amountControl.hasError('invalidDecimal')).toBe(true);

    amountControl.setValue('not a number');

    expect(amountControl.hasError('numericalTextPattern')).toBe(true);

    dateControl.setValue('28/02/2026');
    amountControl.setValue('10.10');

    expect(dateControl.valid).toBe(true);
    expect(amountControl.valid).toBe(true);
  });

  it('allows a blank optional text pair and preserves field errors when one side is completed', () => {
    const { fields } = TestBed.inject(FinesAccEnfActionAddService).mapResultParamsToFormStructure(
      JSON.stringify([
        { name: 'note', prompt: 'Note', type: 'text', language_dependent: true },
        { name: 'cy_note', prompt: 'Note', type: 'text', language_dependent: true, min: 4 },
        { name: 'date', prompt: 'Date', type: 'date', language_dependent: true },
        { name: 'cy_date', prompt: 'Date', type: 'date', language_dependent: true },
      ]),
    );
    createComponent(false, fields);
    const english = component.form.get('fines-acc-enf-action-add_note')!;
    const welsh = component.form.get('fines-acc-enf-action-add_cy_note')!;
    const date = component.form.get('fines-acc-enf-action-add_date')!;

    expect(component.form.valid).toBe(true);
    welsh.setValue('abc');
    expect(english.hasError('pairedLanguage')).toBe(true);
    expect(welsh.hasError('minlength')).toBe(true);

    english.setValue('Notes');
    expect(english.valid).toBe(true);
    expect(welsh.hasError('minlength')).toBe(true);
    welsh.setValue('Nodiadau');
    expect(component.form.valid).toBe(true);

    english.reset();
    expect(english.hasError('pairedLanguage')).toBe(true);
    welsh.reset();
    date.setValue('28/02/2026');
    expect(component.form.valid).toBe(true);
  });

  it('enforces ISO date boundaries on typed dates and preserves decimal blur formatting', () => {
    const { fields } = TestBed.inject(FinesAccEnfActionAddService).mapResultParamsToFormStructure(
      JSON.stringify([
        { name: 'cy_date', prompt: 'Date', type: 'date', min: '2026-02-01', max: '2026-02-20' },
        { name: 'cy_amount', prompt: 'Amount', type: 'decimal' },
      ]),
    );
    createComponent(false, fields);
    const date = component.form.get('fines-acc-enf-action-add_cy_date')!;
    const amount = component.form.get('fines-acc-enf-action-add_cy_amount')!;

    date.setValue('31/01/2026');
    expect(date.hasError('dateMin')).toBe(true);
    date.setValue('21/02/2026');
    expect(date.hasError('dateMax')).toBe(true);
    date.setValue('20/02/2026');
    expect(date.valid).toBe(true);

    const amountInput = fixture.nativeElement.querySelector('#fines-acc-enf-action-add_cy_amount') as HTMLInputElement;
    amount.setValue('15.5');
    amountInput.dispatchEvent(new Event('blur'));
    expect(amount.value).toBe('15.50');
    amount.setValue('15.555');
    amountInput.dispatchEvent(new Event('blur'));
    expect(amount.value).toBe('15.555');
  });

  it('should require payment terms only when adding payment terms is selected', () => {
    createComponent();
    const addPaymentTermsControl = component.form.get(controlNames.addPaymentTerms)!;
    const paymentTermsControl = component.form.get(controlNames.paymentTerms)!;

    addPaymentTermsControl.setValue(true);

    expect(paymentTermsControl.hasError('required')).toBe(true);

    paymentTermsControl.setValue(FINES_ACC_ENF_ACTION_ADD_PAYMENT_TERM_KEYS.payInFull);

    expect(paymentTermsControl.valid).toBe(true);
  });

  it('should apply conditional validators for pay in full payment terms', () => {
    createComponent();

    component.form.get(controlNames.addPaymentTerms)!.setValue(true);
    component.form.get(controlNames.paymentTerms)!.setValue(FINES_ACC_ENF_ACTION_ADD_PAYMENT_TERM_KEYS.payInFull);

    expect(component.form.get(controlNames.payByDate)?.hasError('required')).toBe(true);
  });

  it('should apply conditional validators for instalments only payment terms', () => {
    createComponent();

    component.form.get(controlNames.addPaymentTerms)!.setValue(true);
    component.form.get(controlNames.paymentTerms)!.setValue(FINES_ACC_ENF_ACTION_ADD_PAYMENT_TERM_KEYS.instalmentsOnly);

    expect(component.form.get(controlNames.instalmentAmount)?.hasError('required')).toBe(true);
    expect(component.form.get(controlNames.instalmentPeriod)?.hasError('required')).toBe(true);
    expect(component.form.get(controlNames.startDate)?.hasError('required')).toBe(true);
  });

  it('should clear payment term controls when add payment terms is set to no', () => {
    createComponent();

    component.form.get(controlNames.addPaymentTerms)!.setValue(true);
    component.form
      .get(controlNames.paymentTerms)!
      .setValue(FINES_ACC_ENF_ACTION_ADD_PAYMENT_TERM_KEYS.lumpSumPlusInstalments);
    component.form.get(controlNames.lumpSumAmount)!.setValue('10.00');
    component.form.get(controlNames.instalmentAmount)!.setValue('5.00');
    component.form.get(controlNames.addPaymentTerms)!.setValue(false);

    expect(component.form.get(controlNames.paymentTerms)?.value).toBeNull();
    expect(component.form.get(controlNames.lumpSumAmount)?.value).toBeNull();
    expect(component.form.get(controlNames.instalmentAmount)?.value).toBeNull();
  });

  it('should reset the selected date announcement when payment terms are cleared', () => {
    createComponent();
    const element = fixture.nativeElement as HTMLElement;
    element.querySelector<HTMLInputElement>(`#${controlNames.addPaymentTerms}-yes`)!.click();
    component.form.get(controlNames.paymentTerms)!.setValue(FINES_ACC_ENF_ACTION_ADD_PAYMENT_TERM_KEYS.payInFull);
    component.form.get(controlNames.payByDate)!.setValue('28/05/2026');
    fixture.detectChanges();

    const datePicker = element.querySelector(`#${controlNames.payByDate}`)!.closest('opal-lib-moj-date-picker')!;
    // Supply the toggle markup that MoJ adds in the browser after selecting a date.
    datePicker.insertAdjacentHTML(
      'beforeend',
      '<button type="button" class="moj-datepicker__toggle">' +
        '<span class="govuk-visually-hidden">Choose date. Selected date is 28 May 2026</span></button>',
    );
    const calendarLabel = datePicker.querySelector('.moj-datepicker__toggle .govuk-visually-hidden')!;

    element.querySelector<HTMLInputElement>(`#${controlNames.addPaymentTerms}-no`)!.click();

    expect(component.form.get(controlNames.payByDate)?.value).toBeNull();
    expect(calendarLabel.textContent).toBe('Choose date');
  });

  it('should set date picker values when the target control exists', () => {
    createComponent();
    const payByDateControl = component.form.get(controlNames.payByDate)!;

    component.setInputValue('28/05/2026', controlNames.payByDate);

    expect(payByDateControl.value).toBe('28/05/2026');
    expect(payByDateControl.touched).toBe(true);
  });

  it('should emit cancel when handleCancel is called', () => {
    createComponent();
    const emitSpy = vi.spyOn(component.cancelRequested, 'emit');

    component.handleCancel();

    expect(emitSpy).toHaveBeenCalled();
  });
});

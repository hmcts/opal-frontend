import { TestBed } from '@angular/core/testing';
import { FormControl, FormGroup } from '@angular/forms';
import { beforeEach, describe, expect, it } from 'vitest';
import { FinesAccEnfActionAddService } from './fines-acc-enf-action-add.service';
import { FINES_ACC_ENF_ACTION_ADD_API_DATA_KEYS } from '../constants/fines-acc-enf-action-add-api-data-keys.constant';
import { FINES_ACC_ENF_ACTION_ADD_FIELD_TYPES } from '../constants/fines-acc-enf-action-add-field-types.constant';
import { FINES_ACC_ENF_ACTION_ADD_RESULT_MOCK } from '../mocks/fines-acc-enf-action-add-result.mock';
import { FINES_ACC_ENF_ACTION_ADD_COLLECTION_TYPE_RESULT_PARAMETERS_MOCK } from '../mocks/fines-acc-enf-action-add-collection-type-result-parameters.mock';
import { FINES_ACC_ENF_ACTION_ADD_SUPPORTED_FIELD_TYPES_RESULT_PARAMETERS_MOCK } from '../mocks/fines-acc-enf-action-add-supported-field-types-result-parameters.mock';
import { FINES_ACC_ENF_ACTION_ADD_MIXED_FIELD_TYPES_RESULT_PARAMETERS_MOCK } from '../mocks/fines-acc-enf-action-add-mixed-field-types-result-parameters.mock';

describe('FinesAccEnfActionAddService', () => {
  let service: FinesAccEnfActionAddService;
  beforeEach(() => {
    service = TestBed.inject(FinesAccEnfActionAddService);
  });

  it('uses the selected result prompts without changing identifiers', () => {
    const labels = service.getResultParameterLabels(
      JSON.stringify([
        { name: 'daysindefault', prompt: 'Days in default' },
        { name: 'prisondetention', prompt: 'Select type of supervision ' },
        { name: 'hearingdate', prompt: 'Adjourned to' },
      ]),
    );
    expect(labels.get('daysindefault')).toBe('Days in default');
    expect(labels.get('prisondetention')).toBe('Select type of supervision');
    expect(labels.get('hearingdate')).toBe('Adjourned to');
    expect(labels.has('days_in_default')).toBe(false);
    expect(
      service.getResultParameterLabels('[{"name":"hearingdate","prompt":"Date of hearing"}]').get('hearingdate'),
    ).toBe('Date of hearing');
  });

  it.each([undefined, 'invalid', '{}', '[null, {"name":"missingprompt"}]'])(
    'handles unavailable labels: %s',
    (json) => {
      expect(service.getResultParameterLabels(json).size).toBe(0);
    },
  );

  it('maps each backend field once and keeps its Welsh parameter name and metadata', () => {
    const definitions = JSON.parse(FINES_ACC_ENF_ACTION_ADD_RESULT_MOCK.result_parameters!);
    definitions.splice(1, 0, {
      ...definitions[0],
      name: 'cy_reason',
      prompt: 'Reason - Welsh version',
      hint: 'Provide a welsh version for the defendant',
      max: '50',
    });

    const { fields } = service.mapResultParamsToFormStructure(JSON.stringify(definitions));

    expect(fields).toEqual([
      expect.objectContaining({ parameterName: 'reason', label: 'Reason', required: true, max: 60 }),
      expect.objectContaining({
        controlName: 'fines-acc-enf-action-add_cy_reason',
        parameterName: 'cy_reason',
        label: 'Reason - Welsh version',
        hint: 'Provide a Welsh version for the defendant',
        required: true,
        max: 50,
      }),
      expect.objectContaining({ parameterName: 'hearingdate', type: FINES_ACC_ENF_ACTION_ADD_FIELD_TYPES.date }),
    ]);
  });

  it('renders an English definition marked language-dependent without making another field', () => {
    const { fields } = service.mapResultParamsToFormStructure(FINES_ACC_ENF_ACTION_ADD_RESULT_MOCK.result_parameters);
    expect(fields.map(({ parameterName }) => parameterName)).toEqual(['reason', 'hearingdate']);
    expect(service.buildPairedLanguageValidators(fields)).toHaveLength(0);
  });

  it('keeps an unpaired Welsh text definition available on its own', () => {
    const { fields } = service.mapResultParamsToFormStructure(
      JSON.stringify([{ name: 'cy_note', prompt: 'Note', type: 'text', language_dependent: true }]),
    );

    expect(fields.map(({ label }) => label)).toEqual(['Note - Welsh version']);
    expect(service.buildPairedLanguageValidators(fields)).toHaveLength(0);
  });

  it('keeps backend names and option values when DOM names collide', () => {
    const { fields } = service.mapResultParamsToFormStructure(
      JSON.stringify([
        { name: 'cy_reason', prompt: 'Reason', type: 'text' },
        { name: 'cy-reason', prompt: 'Another reason', type: 'text' },
        { name: 'options', prompt: 'Options', type: 'menu-checkbox', options: ['a-b', 'a_b'] },
        { name: 'options_a_b', prompt: 'Extra field', type: 'text' },
      ]),
    );

    expect(fields.map(({ parameterName }) => parameterName)).toEqual([
      'cy_reason',
      'cy-reason',
      'options',
      'options_a_b',
    ]);
    const names = fields.flatMap(({ controlName, checkboxControls }) => [
      controlName,
      ...(checkboxControls ?? []).map((checkbox) => checkbox.controlName),
    ]);
    expect(new Set(names).size).toBe(names.length);
    expect(fields[2].checkboxControls?.map(({ option }) => option.value)).toEqual(['a-b', 'a_b']);
  });

  it('maps collection type parameters to menu fields', () => {
    const structure = service.mapResultParamsToFormStructure(
      FINES_ACC_ENF_ACTION_ADD_COLLECTION_TYPE_RESULT_PARAMETERS_MOCK,
    );

    expect(structure.fields).toEqual([
      expect.objectContaining({
        controlName: 'fines-acc-enf-action-add_collection_type',
        label: 'Collection type',
        type: FINES_ACC_ENF_ACTION_ADD_FIELD_TYPES.menuRadio,
        required: true,
        options: [
          { value: 'standard', name: 'Standard' },
          { value: 'fast_track', name: 'Fast track' },
        ],
      }),
    ]);
  });

  it('maps supported API field types to the correct dynamic field types', () => {
    const structure = service.mapResultParamsToFormStructure(
      FINES_ACC_ENF_ACTION_ADD_SUPPORTED_FIELD_TYPES_RESULT_PARAMETERS_MOCK,
    );

    expect(structure.fields).toEqual([
      expect.objectContaining({
        controlName: 'fines-acc-enf-action-add_basisofcommittal',
        type: FINES_ACC_ENF_ACTION_ADD_FIELD_TYPES.textarea,
        max: 1000,
      }),
      expect.objectContaining({
        controlName: 'fines-acc-enf-action-add_enforcer',
        type: FINES_ACC_ENF_ACTION_ADD_FIELD_TYPES.menuAutocomplete,
        apiData: FINES_ACC_ENF_ACTION_ADD_API_DATA_KEYS.enforcers,
        required: true,
      }),
      expect.objectContaining({
        controlName: 'fines-acc-enf-action-add_selecthowitwillbeserved',
        type: FINES_ACC_ENF_ACTION_ADD_FIELD_TYPES.menuCheckbox,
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
      }),
      expect.objectContaining({
        controlName: 'fines-acc-enf-action-add_normaldeductionrate',
        type: FINES_ACC_ENF_ACTION_ADD_FIELD_TYPES.decimal,
        required: true,
      }),
    ]);
  });

  it('falls back to an empty structure when result parameters are invalid JSON', () => {
    const structure = service.mapResultParamsToFormStructure('[invalid-json');

    expect(structure.fields).toEqual([]);
  });

  it('falls back to an empty structure when result parameters are missing or not an array', () => {
    expect(service.mapResultParamsToFormStructure(undefined).fields).toEqual([]);
    expect(service.mapResultParamsToFormStructure('{"type":"text"}').fields).toEqual([]);
  });

  it('maps integer, unknown, and object-option API parameters', () => {
    const structure = service.mapResultParamsToFormStructure(
      FINES_ACC_ENF_ACTION_ADD_MIXED_FIELD_TYPES_RESULT_PARAMETERS_MOCK,
    );

    expect(structure.fields).toEqual([
      expect.objectContaining({
        controlName: 'fines-acc-enf-action-add_days',
        type: FINES_ACC_ENF_ACTION_ADD_FIELD_TYPES.integer,
      }),
      expect.objectContaining({
        controlName: 'fines-acc-enf-action-add_unknown',
        type: FINES_ACC_ENF_ACTION_ADD_FIELD_TYPES.text,
      }),
      expect.objectContaining({
        controlName: 'fines-acc-enf-action-add_notes',
        type: FINES_ACC_ENF_ACTION_ADD_FIELD_TYPES.textarea,
      }),
      expect.objectContaining({
        controlName: 'fines-acc-enf-action-add_selection',
        options: [{ value: 'A', name: 'Option A' }],
      }),
    ]);
  });

  it('builds integer field errors', () => {
    const errors = service.buildFieldErrors([
      {
        controlName: 'fines-acc-enf-action-add_days',
        parameterName: 'days',
        label: 'Days',
        type: FINES_ACC_ENF_ACTION_ADD_FIELD_TYPES.integer,
        required: true,
        min: 1,
        max: 10,
        options: [],
      },
    ]);

    expect(errors['fines-acc-enf-action-add_days']).toEqual(
      expect.objectContaining({
        numericalTextPattern: expect.objectContaining({ message: 'Enter only numbers' }),
        min: expect.objectContaining({ message: 'Days must be 1 or more' }),
        max: expect.objectContaining({ message: 'Days must be 10 or less' }),
      }),
    );
  });

  it('sets paired language errors when only one language field is populated', () => {
    const form = new FormGroup(
      {
        english: new FormControl('English reason'),
        welsh: new FormControl<string | null>(null),
      },
      service.pairedLanguageValidator('english', 'welsh'),
    );

    form.updateValueAndValidity();

    expect(form.get('welsh')?.hasError('pairedLanguage')).toBe(true);
    expect(form.get('english')?.hasError('pairedLanguage')).toBe(false);
  });

  it('clears paired language errors when both language fields are populated', () => {
    const form = new FormGroup(
      {
        english: new FormControl('English reason'),
        welsh: new FormControl<string | null>(null),
      },
      service.pairedLanguageValidator('english', 'welsh'),
    );

    form.updateValueAndValidity();
    form.get('welsh')!.setValue('Rheswm');
    form.updateValueAndValidity();

    expect(form.get('english')?.hasError('pairedLanguage')).toBe(false);
    expect(form.get('welsh')?.hasError('pairedLanguage')).toBe(false);
  });

  it.each([
    { description: 'null', value: null, expectsWelshError: false },
    { description: 'undefined', value: undefined, expectsWelshError: false },
    { description: 'empty string', value: '', expectsWelshError: false },
    { description: 'whitespace-only string', value: '   ', expectsWelshError: false },
    { description: 'non-empty string', value: 'English reason', expectsWelshError: true },
    { description: 'zero', value: 0, expectsWelshError: true },
    { description: 'false', value: false, expectsWelshError: true },
    { description: 'object', value: { text: 'English reason' }, expectsWelshError: false },
  ])('sets paired-language errors only for meaningful English values: $description', ({ value, expectsWelshError }) => {
    const form = new FormGroup(
      {
        english: new FormControl<unknown>(value),
        welsh: new FormControl<string | null>(null),
      },
      service.pairedLanguageValidator('english', 'welsh'),
    );

    form.updateValueAndValidity();

    expect(form.get('welsh')?.hasError('pairedLanguage')).toBe(expectsWelshError);
  });

  it('handles missing and cleared paired language controls', () => {
    const setPairError = (
      service as unknown as {
        setPairError: (control: FormControl<string | null> | null, errorKey: string, shouldSet: boolean) => void;
      }
    ).setPairError.bind(service);
    const control = new FormControl<string | null>('value');

    setPairError(null, 'pairedLanguage', true);
    setPairError(control, 'pairedLanguage', true);

    expect(control.hasError('pairedLanguage')).toBe(true);

    setPairError(control, 'pairedLanguage', false);

    expect(control.errors).toBeNull();

    control.setErrors({ required: true, pairedLanguage: true });

    setPairError(control, 'pairedLanguage', false);

    expect(control.errors).toEqual({ required: true });
  });
});

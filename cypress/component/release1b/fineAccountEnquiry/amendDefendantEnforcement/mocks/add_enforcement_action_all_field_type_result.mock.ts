import { IOpalFinesResultRefData } from '@services/fines/opal-fines-service/interfaces/opal-fines-result-ref-data.interface';
import { FINES_ACC_ENF_ACTION_ADD_API_DATA_KEYS } from '@app/flows/fines/fines-acc/fines-acc-enf-action-add/constants/fines-acc-enf-action-add-api-data-keys.constant';
import { FINES_ACC_ENF_ACTION_ADD_FIELD_TYPE_ALIASES } from '@app/flows/fines/fines-acc/fines-acc-enf-action-add/constants/fines-acc-enf-action-add-field-type-aliases.constant';
import { FINES_ACC_ENF_ACTION_ADD_FIELD_TYPES } from '@app/flows/fines/fines-acc/fines-acc-enf-action-add/constants/fines-acc-enf-action-add-field-types.constant';

const PARAMETERS = [
  {
    name: 'reason',
    prompt: 'Reason',
    type: FINES_ACC_ENF_ACTION_ADD_FIELD_TYPE_ALIASES.text[2],
    mandatory: true,
    min: 1,
    max: 60,
    hint: 'For example, account referred for enforcement',
    language_dependent: true,
  },
  {
    name: 'hearingdate',
    prompt: 'Hearing date',
    type: FINES_ACC_ENF_ACTION_ADD_FIELD_TYPES.date,
    mandatory: false,
    min: '1900-01-01',
    max: '2100-12-31',
    hint: 'For example, 31/01/2023',
    language_dependent: true,
  },
  {
    name: 'days',
    prompt: 'Days in custody',
    type: FINES_ACC_ENF_ACTION_ADD_FIELD_TYPES.integer,
    mandatory: true,
    min: 1,
    max: 365,
    language_dependent: true,
  },
  {
    name: 'normaldeductionrate',
    prompt: 'Normal deduction rate',
    type: FINES_ACC_ENF_ACTION_ADD_FIELD_TYPE_ALIASES.decimal[1],
    mandatory: true,
    min: 0,
    max: 9999.99,
    language_dependent: true,
  },
  {
    name: 'collection_type',
    prompt: 'Collection type',
    type: FINES_ACC_ENF_ACTION_ADD_FIELD_TYPES.menuRadio,
    mandatory: true,
    min: 1,
    max: 1,
    options: [
      { value: 'standard', name: 'Standard' },
      { value: 'fast_track', name: 'Fast track' },
    ],
    language_dependent: true,
  },
  {
    name: 'enforcer',
    prompt: 'Enforcer',
    type: FINES_ACC_ENF_ACTION_ADD_FIELD_TYPES.menuAutocomplete,
    mandatory: true,
    min: 1,
    max: 1,
    apidata: FINES_ACC_ENF_ACTION_ADD_API_DATA_KEYS.enforcers,
    language_dependent: true,
  },
  {
    name: 'selecthowitwillbeserved',
    prompt: 'Select how it will be served',
    type: FINES_ACC_ENF_ACTION_ADD_FIELD_TYPES.menuCheckbox,
    mandatory: false,
    min: 0,
    max: 2,
    options: ['Consecutive', 'Concurrent'],
    language_dependent: true,
  },
  {
    name: 'basisofcommittal',
    prompt: 'Basis of committal',
    type: FINES_ACC_ENF_ACTION_ADD_FIELD_TYPE_ALIASES.textarea[0],
    mandatory: false,
    min: 0,
    max: 1000,
    hint: 'Enter any supporting information',
    language_dependent: true,
  },
] as const;

const WELSH_NAMES = {
  reason: 'cy_reason',
  hearingdate: 'cy_hearingdate',
  days: 'cy_days',
  normaldeductionrate: 'cy_normaldeductionrate',
  collection_type: 'cy_collection_type',
  enforcer: 'cy_enforcer',
  selecthowitwillbeserved: 'cy_selecthowitwillbeserved',
  basisofcommittal: 'cy_basisofcommittal',
} as const;

export const ADD_ENFORCEMENT_ACTION_ALL_FIELD_TYPES_RESULT_MOCK = {
  result_id: 'COLLO',
  result_title: 'Collection order',
  active: true,
  allow_payment_terms: true,
  requires_employment_data: false,
  result_parameters: JSON.stringify(PARAMETERS),
} as IOpalFinesResultRefData;

export const ADD_ENFORCEMENT_ACTION_WELSH_RESULT_MOCK: IOpalFinesResultRefData = {
  ...ADD_ENFORCEMENT_ACTION_ALL_FIELD_TYPES_RESULT_MOCK,
  result_parameters: JSON.stringify(
    PARAMETERS.flatMap((parameter) => [
      parameter,
      {
        ...parameter,
        name: WELSH_NAMES[parameter.name],
        hint: 'Provide a welsh version for the defendant',
      },
    ]),
  ),
};

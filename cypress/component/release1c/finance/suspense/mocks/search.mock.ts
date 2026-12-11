import { OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK } from 'src/app/flows/fines/services/opal-fines-service/mocks/opal-fines-business-unit-ref-data.mock';
import { IOpalFinesBusinessUnitRefData } from 'src/app/flows/fines/services/opal-fines-service/interfaces/opal-fines-business-unit-ref-data.interface';

export const SEARCH_BUSINESS_UNITS: IOpalFinesBusinessUnitRefData = {
  count: 2,
  refData: [
    { ...OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK.refData[0], business_unit_id: 73, business_unit_name: 'West London' },
    {
      ...OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK.refData[0],
      business_unit_id: 77,
      business_unit_name: 'Camberwell Green',
    },
  ],
};

export const SINGLE_SEARCH_BUSINESS_UNIT: IOpalFinesBusinessUnitRefData = {
  count: 1,
  refData: [SEARCH_BUSINESS_UNITS.refData[0]],
};

export const VALID_REFERENCES = [
  { name: 'ordinary reference', input: '1234', expected: '1234' },
  { name: 'leading zeroes', input: '001234', expected: '1234' },
  { name: '7-digit reference', input: '1234567', expected: '1234567' },
  { name: '9 characters reduced to 7 digits', input: '001234567', expected: '1234567' },
  { name: 'internal zeroes', input: '1002003', expected: '1002003' },
] as const;

export const INVALID_REFERENCES = [
  { name: 'all-zero reference', input: '000000', error: 'required', normalised: '' },
  { name: '8-digit reference', input: '12345678', error: 'length', normalised: '12345678' },
  {
    name: '8 digits after removing leading zeroes',
    input: '0012345678',
    error: 'length',
    normalised: '12345678',
  },
] as const;

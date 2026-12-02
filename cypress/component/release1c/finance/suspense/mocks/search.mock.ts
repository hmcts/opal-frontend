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
  { name: '18-digit reference without precision loss', input: '123456789012345678', expected: '123456789012345678' },
  { name: '20 characters reduced to 18 digits', input: '00123456789012345678', expected: '123456789012345678' },
  { name: 'internal zeroes', input: '1002003', expected: '1002003' },
] as const;

export const INVALID_REFERENCES = [
  { name: 'single zero', input: '0', error: 'required', normalised: '' },
  { name: 'all-zero reference', input: '000000', error: 'required', normalised: '' },
  { name: '19-digit reference', input: '1234567890123456789', error: 'length', normalised: '1234567890123456789' },
  {
    name: '19 digits after removing leading zeroes',
    input: '001234567890123456789',
    error: 'length',
    normalised: '1234567890123456789',
  },
] as const;

import { OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-business-unit-ref-data.mock';
import { OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-suspense-item-summary.mock';
import { IOpalFinesBusinessUnitRefData } from '@services/fines/opal-fines-service/interfaces/opal-fines-business-unit-ref-data.interface';
import { IFinesSuspenseItemSearchCriteria } from 'src/app/flows/fines/fines-suspense-item/interfaces/fines-suspense-item-search-criteria.interface';

export const RESULTS_SEARCH_MOCK: IFinesSuspenseItemSearchCriteria = {
  businessUnitId: OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK.business_unit_details!.business_unit_id,
  businessUnitName: OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK.business_unit_details!.business_unit_name,
  reference: '987654321',
};

export const RESULTS_BUSINESS_UNITS_MOCK: IOpalFinesBusinessUnitRefData = {
  count: 2,
  refData: [
    {
      ...OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK.refData[0],
      business_unit_id: RESULTS_SEARCH_MOCK.businessUnitId,
      business_unit_name: RESULTS_SEARCH_MOCK.businessUnitName!,
    },
    OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK.refData[1],
  ],
};

export const LONG_REFERENCE = '123456789012345678';
export const FOUND_RESULTS_MOCK = {
  ...OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK,
  suspense_item_number: LONG_REFERENCE,
};

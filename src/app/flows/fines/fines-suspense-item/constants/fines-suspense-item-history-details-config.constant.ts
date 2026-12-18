import { IHistoryTransformationConfig } from '@hmcts/opal-frontend-common/services/history-transformation-service';
import { FINES_ACC_HISTORY_AND_NOTES_DETAILS_DATE_FORMAT } from '../../fines-acc/services/constants/fines-acc-history-and-notes-details-date-format.constant';
import { FINES_ACC_HISTORY_AND_NOTES_DETAILS_EMPTY_VALUES } from '../../fines-acc/services/constants/fines-acc-history-and-notes-details-empty-values.constant';

/** Fallback reads only supported descriptive fields; internal event codes are not display descriptions. */
export const FINES_SUSPENSE_ITEM_HISTORY_DETAILS_CONFIG: IHistoryTransformationConfig = {
  aliasPathPrefixes: [''],
  dateFormat: FINES_ACC_HISTORY_AND_NOTES_DETAILS_DATE_FORMAT,
  emptyValues: FINES_ACC_HISTORY_AND_NOTES_DETAILS_EMPTY_VALUES,
  fallbackAliases: [
    'details.reversal_description',
    'details.relevant_details',
    'transaction_type.transaction_type_display_name',
  ],
  historyItemTypeAliases: ['type'],
  transformers: {},
};

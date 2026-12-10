import { IFinesAccountHistoryTableMappingConfig } from '../../fines-acc/fines-account-history-table/utils/fines-account-history-table-mapping.utils';
import { FINES_ACCOUNT_HISTORY_TABLE_MAPPING_DISPLAY } from '../../fines-acc/fines-account-history-table/constants/fines-account-history-table-mapping-display.constant';

/**
 * Tells the shared history-row mapper where to read the amount, date, type and user in a suspense item.
 * Reuses the existing history-table display settings so transactions and notes follow the same formatting.
 */
export const FINES_SUSPENSE_ITEM_HISTORY_MAPPING: IFinesAccountHistoryTableMappingConfig = {
  display: FINES_ACCOUNT_HISTORY_TABLE_MAPPING_DISPLAY,
  fieldPaths: {
    amount: ['amount'],
    date: ['posted_details.posted_date'],
    type: ['type'],
    user: ['posted_details.posted_by_name'],
  },
};

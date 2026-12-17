import {
  getHistoryMappingItemsEntry,
  getHistoryMappingString,
  HistoryTransformationService,
} from '@hmcts/opal-frontend-common/services/history-transformation-service';
import { UtilsService } from '@hmcts/opal-frontend-common/services/utils-service';
import { IOpalFinesSourceMapping } from '@services/fines/opal-fines-service/interfaces/opal-fines-source-mapping.interface';
import { IOpalFinesSuspenseItemHistory } from '@services/fines/opal-fines-service/interfaces/opal-fines-suspense-item-history.interface';
import { IFinesAccountHistoryTableRow } from '../../fines-acc/fines-account-history-table/interfaces/fines-account-history-table-row.interface';
import { mapFinesAccountHistoryItemToRow } from '../../fines-acc/fines-account-history-table/utils/fines-account-history-table-mapping.utils';
import { FINES_SUSPENSE_ITEM_HISTORY_MAPPING } from '../constants/fines-suspense-item-history-mapping.constant';
import { FINES_SUSPENSE_ITEM_HISTORY_LABELS } from '../constants/fines-suspense-item-history-labels.constant';
import { FINES_SUSPENSE_ITEM_HISTORY_API_VALUES } from '../constants/fines-suspense-item-history-api-values.constant';
import { createSuspenseHistoryTransformationConfig } from './fines-suspense-item-history-details.utils';

/** Combines financial entries and notes without mutating either API list; the table owns display sorting. */
export function mapSuspenseHistory(
  history: IOpalFinesSuspenseItemHistory,
  sources: IOpalFinesSourceMapping[],
  transformationService: HistoryTransformationService,
  utilsService: UtilsService,
): IFinesAccountHistoryTableRow[] {
  const transactions = getHistoryMappingItemsEntry(history, ['suspense_transactions'])?.items ?? [];
  const notes = getHistoryMappingItemsEntry(history, ['suspense_notes'])?.items ?? [];
  const config = createSuspenseHistoryTransformationConfig(sources, utilsService);
  const items = [
    ...transactions.map((transaction) => ({
      ...transaction,
      type: FINES_SUSPENSE_ITEM_HISTORY_API_VALUES.historyItemTypes.transaction,
    })),
    ...notes.map((note) => ({
      ...note,
      type: FINES_SUSPENSE_ITEM_HISTORY_API_VALUES.historyItemTypes.note,
      amount: null,
    })),
  ];
  return transformationService.transformItems(items, config).map((item, index) => {
    const isTransaction = index < transactions.length;
    const name = getHistoryMappingString(item, ['transaction_type.transaction_type_display_name']);
    const code = getHistoryMappingString(item, ['transaction_type.transaction_type_code']);
    const transactionType = [name, code === null ? null : `(${code})`].filter((part) => part !== null).join(' ');
    const row = mapFinesAccountHistoryItemToRow(
      {
        ...item,
        type: isTransaction ? transactionType : FINES_SUSPENSE_ITEM_HISTORY_LABELS.noteType,
        details: item.details.line1.length || item.details.line2?.length ? item.details : null,
      },
      index,
      FINES_SUSPENSE_ITEM_HISTORY_MAPPING,
    );
    return isTransaction
      ? { ...row, id: `suspense-transaction-${getHistoryMappingString(item, ['transaction_id']) ?? index}` }
      : row;
  });
}

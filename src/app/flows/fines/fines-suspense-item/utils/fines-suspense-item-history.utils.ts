import {
  getHistoryMappingItemsEntry,
  getHistoryMappingString,
  HistoryTransformationService,
  THistoryDetailsRawItem,
} from '@hmcts/opal-frontend-common/services/history-transformation-service';
import { IOpalFinesSourceMapping } from '@services/fines/opal-fines-service/interfaces/opal-fines-source-mapping.interface';
import { IOpalFinesSuspenseItemHistory } from '@services/fines/opal-fines-service/interfaces/opal-fines-suspense-item-history.interface';
import { IFinesAccountHistoryTableRow } from '../../fines-acc/fines-account-history-table/interfaces/fines-account-history-table-row.interface';
import { mapFinesAccountHistoryItemToRow } from '../../fines-acc/fines-account-history-table/utils/fines-account-history-table-mapping.utils';
import { FINES_SUSPENSE_ITEM_HISTORY_MAPPING } from '../constants/fines-suspense-item-history-mapping.constant';
import { FINES_SUSPENSE_ITEM_HISTORY_LABELS } from '../constants/fines-suspense-item-history-labels.constant';
import { FINES_SUSPENSE_ITEM_HISTORY_API_VALUES } from '../constants/fines-suspense-item-history-api-values.constant';
import { createSuspenseHistoryTransformationConfig } from './fines-suspense-item-history-details.utils';

/**
 * Combines transactions and notes into shared history-table rows without mutating the source items.
 * Transactions stay before notes because the creating-transaction lookup uses that prefix.
 * The table owns display sorting; this mapper preserves each collection's original order.
 *
 * @param history - Raw suspense history containing the transaction and note collections.
 * @param sources - Payment-source codes and display names used to format transaction details.
 * @param transformationService - Shared service that applies the suspense details formatters.
 * @returns Transaction rows followed by note rows, preserving each collection's order.
 */
export const mapSuspenseHistory = (
  history: IOpalFinesSuspenseItemHistory,
  sources: IOpalFinesSourceMapping[],
  transformationService: HistoryTransformationService,
): IFinesAccountHistoryTableRow[] => {
  const transactions = getHistoryMappingItemsEntry(history, ['suspense_transactions'])?.items ?? [];
  const notes = getHistoryMappingItemsEntry(history, ['suspense_notes'])?.items ?? [];
  const config = createSuspenseHistoryTransformationConfig(sources);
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
    const isTransaction = item.type === FINES_SUSPENSE_ITEM_HISTORY_API_VALUES.historyItemTypes.transaction;
    const row = mapFinesAccountHistoryItemToRow(
      {
        ...item,
        type: isTransaction ? formatTransactionType(item) : FINES_SUSPENSE_ITEM_HISTORY_LABELS.noteType,
        // Empty details must be null for the table to show its missing-value placeholder.
        details: item.details.line1.length || item.details.line2?.length ? item.details : null,
      },
      index,
      FINES_SUSPENSE_ITEM_HISTORY_MAPPING,
    );
    if (!isTransaction) return row;

    // Keep transaction identities stable across refreshes; the shared row ID covers missing IDs.
    const transactionId = getHistoryMappingString(item, ['transaction_id']);
    return transactionId === null ? row : { ...row, id: `suspense-transaction-${transactionId}` };
  });
};

/**
 * Builds a transaction label from its display name and parenthesised code, omitting missing values.
 *
 * @param item - Transaction containing the returned type name and code.
 * @returns Transaction label, or an empty string when neither value is displayable.
 */
const formatTransactionType = (item: THistoryDetailsRawItem): string => {
  const name = getHistoryMappingString(item, ['transaction_type.transaction_type_display_name']);
  const code = getHistoryMappingString(item, ['transaction_type.transaction_type_code']);
  return [name, code === null ? null : `(${code})`].filter((part) => part !== null).join(' ');
};

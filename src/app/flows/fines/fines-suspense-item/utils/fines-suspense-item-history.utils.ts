import {
  createHistoryDetails,
  createHistoryTextPart,
} from '@hmcts/opal-frontend-common/services/history-transformation-service';
import { IOpalFinesSourceMapping } from '@services/fines/opal-fines-service/interfaces/opal-fines-source-mapping.interface';
import { IOpalFinesSuspenseItemHistory } from '@services/fines/opal-fines-service/interfaces/opal-fines-suspense-item-history.interface';
import { IFinesAccountHistoryTableRow } from '../../fines-acc/fines-account-history-table/interfaces/fines-account-history-table-row.interface';
import { mapFinesAccountHistoryItemToRow } from '../../fines-acc/fines-account-history-table/utils/fines-account-history-table-mapping.utils';
import { FINES_SUSPENSE_ITEM_HISTORY_MAPPING } from '../constants/fines-suspense-item-history-mapping.constant';
import { FINES_SUSPENSE_ITEM_HISTORY_LABELS } from '../constants/fines-suspense-item-history-labels.constant';
import { FinesSuspenseItemHistoryDetailsService } from '../services/fines-suspense-item-history-details.service';

/** Combines financial entries and notes without mutating either API list; the table owns display sorting. */
export function mapSuspenseHistory(
  history: IOpalFinesSuspenseItemHistory,
  sources: IOpalFinesSourceMapping[],
  detailsFormatter: FinesSuspenseItemHistoryDetailsService,
): IFinesAccountHistoryTableRow[] {
  const transactions = history.suspense_transactions.map((transaction, index) => {
    const description = detailsFormatter.formatTransactionDetails(transaction, sources);
    const row = mapFinesAccountHistoryItemToRow(
      {
        ...transaction,
        type: `${transaction.transaction_type.transaction_type_display_name} (${transaction.transaction_type.transaction_type_code})`,
        details: description === null ? null : createHistoryDetails([createHistoryTextPart(description)]),
      },
      index,
      FINES_SUSPENSE_ITEM_HISTORY_MAPPING,
    );
    return { ...row, id: `suspense-transaction-${transaction.transaction_id}` };
  });
  const notes = (history.suspense_notes ?? []).map((note, index) =>
    mapFinesAccountHistoryItemToRow(
      {
        posted_details: note.posted_details,
        type: FINES_SUSPENSE_ITEM_HISTORY_LABELS.noteType,
        amount: null,
        details: createHistoryDetails([createHistoryTextPart(note.note.note_text)]),
      },
      transactions.length + index,
      FINES_SUSPENSE_ITEM_HISTORY_MAPPING,
    ),
  );
  return [...transactions, ...notes];
}

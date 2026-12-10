import { IOpalFinesSuspenseItemHistoryNote } from './opal-fines-suspense-item-history-note.interface';
import { IOpalFinesSuspenseItemHistoryTransaction } from './opal-fines-suspense-item-history-transaction.interface';

export interface IOpalFinesSuspenseItemHistory {
  business_unit_id: number;
  suspense_item_id: number;
  suspense_transactions: IOpalFinesSuspenseItemHistoryTransaction[];
  suspense_notes: IOpalFinesSuspenseItemHistoryNote[] | null;
}

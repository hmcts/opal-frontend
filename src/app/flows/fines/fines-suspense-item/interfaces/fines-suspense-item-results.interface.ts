import { IOpalFinesSuspenseItemSummary } from '@services/fines/opal-fines-service/interfaces/opal-fines-suspense-item-summary.interface';
import { IFinesAccountHistoryTableRow } from '../../fines-acc/fines-account-history-table/interfaces/fines-account-history-table-row.interface';

export interface IFinesSuspenseItemResults {
  summary: IOpalFinesSuspenseItemSummary;
  historyRows: IFinesAccountHistoryTableRow[];
  creatingTransactionDetails: string | null;
}

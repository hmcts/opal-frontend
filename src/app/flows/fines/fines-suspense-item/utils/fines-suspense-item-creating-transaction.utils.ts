import { IFinesAccountHistoryTableRow } from '../../fines-acc/fines-account-history-table/interfaces/fines-account-history-table-row.interface';

/**
 * Reuses the oldest financial row's formatted Details. The history mapper places financial rows before notes.
 * Compares full timestamps without sorting the rows or substituting a later row when Details are null.
 */
export function getCreatingTransactionDetails(
  historyRows: IFinesAccountHistoryTableRow[],
  transactionCount: number,
): string | null {
  const creatingRow = historyRows
    .slice(0, transactionCount)
    .reduce<IFinesAccountHistoryTableRow | null>(
      (oldest, row) => (oldest === null || row.Date! < oldest.Date! ? row : oldest),
      null,
    );

  if (creatingRow === null || creatingRow.details === null) {
    return null;
  }

  return creatingRow.Details;
}

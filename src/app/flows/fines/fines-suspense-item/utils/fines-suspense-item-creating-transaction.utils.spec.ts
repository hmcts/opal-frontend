import { describe, expect, it } from 'vitest';
import { FINES_ACCOUNT_HISTORY_TABLE_ROWS_MOCK } from '../../fines-acc/fines-account-history-table/mocks/fines-account-history-table-rows.mock';
import { getCreatingTransactionDetails } from './fines-suspense-item-creating-transaction.utils';

describe('getCreatingTransactionDetails', () => {
  it.each([false, true])(
    'uses the oldest full financial timestamp independently of input order (reversed: %s)',
    (reversed) => {
      const [oldest, later, olderNote] = structuredClone(FINES_ACCOUNT_HISTORY_TABLE_ROWS_MOCK);
      const financialRows = reversed ? [later, oldest] : [oldest, later];
      const rows = [...financialRows, olderNote];
      const before = structuredClone(rows);

      expect(getCreatingTransactionDetails(rows, 2)).toBe('Payment reversed');
      expect(rows).toEqual(before);
    },
  );

  it('reuses the already formatted description without formatting it again', () => {
    const rows = structuredClone(FINES_ACCOUNT_HISTORY_TABLE_ROWS_MOCK);
    rows[0].Details = 'Already formatted creating transaction';

    expect(getCreatingTransactionDetails(rows, 2)).toBe('Already formatted creating transaction');
  });

  it('returns null when there are no rows', () => {
    expect(getCreatingTransactionDetails([], 0)).toBeNull();
  });

  it('returns null when there are notes but no financial transactions', () => {
    const note = structuredClone(FINES_ACCOUNT_HISTORY_TABLE_ROWS_MOCK[2]);

    expect(getCreatingTransactionDetails([note], 0)).toBeNull();
  });

  it('returns null when the oldest transaction has no Details instead of using a later description', () => {
    const rows = structuredClone(FINES_ACCOUNT_HISTORY_TABLE_ROWS_MOCK);
    rows[0].details = null;

    expect(getCreatingTransactionDetails(rows, 2)).toBeNull();
  });
});

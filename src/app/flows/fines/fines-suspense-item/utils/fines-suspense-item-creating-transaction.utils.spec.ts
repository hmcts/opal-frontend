import { TestBed } from '@angular/core/testing';
import { HistoryTransformationService } from '@hmcts/opal-frontend-common/services/history-transformation-service';
import { describe, expect, it } from 'vitest';
import { OPAL_FINES_SOURCE_MAPPINGS_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-source-mappings.mock';
import { FINES_SUSPENSE_ITEM_HISTORY_MOCK } from '../mocks/fines-suspense-item-history.mock';
import { mapSuspenseHistory } from './fines-suspense-item-history.utils';
import { getCreatingTransactionDetails } from './fines-suspense-item-creating-transaction.utils';

describe('getCreatingTransactionDetails', () => {
  it.each([false, true])(
    'uses the oldest full financial timestamp independently of input order (reversed: %s)',
    (reversed) => {
      const history = structuredClone(FINES_SUSPENSE_ITEM_HISTORY_MOCK);
      if (reversed) history.suspense_transactions.reverse();
      history.suspense_notes![0].posted_details.posted_date = '2020-01-01T00:00:00';
      const rows = mapSuspenseHistory(
        history,
        OPAL_FINES_SOURCE_MAPPINGS_MOCK,
        TestBed.inject(HistoryTransformationService),
      );
      const before = structuredClone(rows);

      expect(getCreatingTransactionDetails(rows, history.suspense_transactions.length)).toBe(
        'Auto payment | Account number: 0123456AC | Source: NatWest',
      );
      expect(rows).toEqual(before);
    },
  );

  it.each([false, true])('uses the lower transaction ID when full timestamps tie (reversed: %s)', (reversed) => {
    const history = structuredClone(FINES_SUSPENSE_ITEM_HISTORY_MOCK);
    const [payment, transfer] = history.suspense_transactions;
    // Different digit lengths ensure the IDs are compared numerically, rather than alphabetically.
    payment.transaction_id = 9;
    transfer.transaction_id = 10;
    transfer.posted_details.posted_date = payment.posted_details.posted_date;
    history.suspense_transactions = [transfer, payment];
    if (reversed) history.suspense_transactions.reverse();
    const rows = mapSuspenseHistory(
      history,
      OPAL_FINES_SOURCE_MAPPINGS_MOCK,
      TestBed.inject(HistoryTransformationService),
    );
    const before = structuredClone(rows);

    expect(getCreatingTransactionDetails(rows, history.suspense_transactions.length)).toBe(
      'Auto payment | Account number: 0123456AC | Source: NatWest',
    );
    expect(rows).toEqual(before);
  });

  it('reuses the already formatted description without formatting it again', () => {
    const rows = mapSuspenseHistory(FINES_SUSPENSE_ITEM_HISTORY_MOCK, [], TestBed.inject(HistoryTransformationService));
    rows[0].Details = 'Already formatted creating transaction';
    expect(getCreatingTransactionDetails(rows, 2)).toBe('Already formatted creating transaction');
  });

  it('returns null when there are no rows', () => {
    expect(getCreatingTransactionDetails([], 0)).toBeNull();
  });

  it('returns null when there are notes but no financial transactions', () => {
    const history = { ...FINES_SUSPENSE_ITEM_HISTORY_MOCK, suspense_transactions: [] };
    const rows = mapSuspenseHistory(history, [], TestBed.inject(HistoryTransformationService));
    expect(rows).toHaveLength(1);
    expect(getCreatingTransactionDetails(rows, 0)).toBeNull();
  });

  it('returns null when the oldest transaction has no Details instead of using a later description', () => {
    const history = structuredClone(FINES_SUSPENSE_ITEM_HISTORY_MOCK);
    history.suspense_transactions[1].posted_details.posted_date = '2026-12-01T08:00:00';
    const rows = mapSuspenseHistory(history, [], TestBed.inject(HistoryTransformationService));
    expect(rows[0].Details).toContain('Auto payment');
    expect(getCreatingTransactionDetails(rows, 2)).toBeNull();
  });
});

import { TestBed } from '@angular/core/testing';
import { FinesSuspenseItemHistoryDetailsService } from '../services/fines-suspense-item-history-details.service';
import { describe, expect, it } from 'vitest';
import { OPAL_FINES_SOURCE_MAPPINGS_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-source-mappings.mock';
import { FINES_SUSPENSE_ITEM_HISTORY_MOCK } from '../mocks/fines-suspense-item-history.mock';
import { mapSuspenseHistory } from './fines-suspense-item-history.utils';

describe('mapSuspenseHistory', () => {
  it('combines transactions and notes using returned type names, timestamps and formatted Details', () => {
    const history = structuredClone(FINES_SUSPENSE_ITEM_HISTORY_MOCK);
    const before = structuredClone(history);
    const rows = mapSuspenseHistory(
      history,
      OPAL_FINES_SOURCE_MAPPINGS_MOCK,
      TestBed.inject(FinesSuspenseItemHistoryDetailsService),
    );
    expect(rows).toHaveLength(3);
    expect(rows[0]).toMatchObject({
      id: 'suspense-transaction-29765001',
      Date: new Date('2026-12-01T09:00:00').getTime(),
      User: 'Test finance user',
      Type: 'Unidentified (UN)',
      Details: 'Auto payment | Account number: 0123456AC | Source: NatWest',
      Amount: 150,
      absoluteAmount: 150,
      amountTag: 'CR',
      amountDescription: 'credited',
    });
    expect(rows[1]).toMatchObject({
      Amount: -30,
      absoluteAmount: 30,
      amountTag: 'DR',
      amountDescription: 'debited',
      details: null,
    });
    expect(rows[2]).toMatchObject({
      User: 'Notes user',
      Type: 'Note',
      Details: 'Checking the payment reference.',
      Amount: null,
      absoluteAmount: null,
      amountTag: null,
      amountDescription: null,
    });
    expect(new Set(rows.map((row) => row.id)).size).toBe(rows.length);
    expect(history).toEqual(before);
  });

  it('preserves source and returned type wording without making business decisions from display names', () => {
    const history = structuredClone(FINES_SUSPENSE_ITEM_HISTORY_MOCK);
    history.suspense_transactions[0].transaction_type.transaction_type_display_name = 'Renamed type';
    const row = mapSuspenseHistory(
      history,
      OPAL_FINES_SOURCE_MAPPINGS_MOCK,
      TestBed.inject(FinesSuspenseItemHistoryDetailsService),
    )[0];
    expect(row.Type).toBe('Renamed type (UN)');
    expect(row.Details).toBe('Auto payment | Account number: 0123456AC | Source: NatWest');
  });

  it('allows a null notes collection and preserves zero and null transaction amounts', () => {
    const history = structuredClone(FINES_SUSPENSE_ITEM_HISTORY_MOCK);
    history.suspense_notes = null;
    history.suspense_transactions[0].amount = 0;
    history.suspense_transactions[1].amount = null;
    const rows = mapSuspenseHistory(history, [], TestBed.inject(FinesSuspenseItemHistoryDetailsService));
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ Amount: 0, absoluteAmount: 0, amountTag: null, amountDescription: null });
    expect(rows[1]).toMatchObject({ Amount: null, absoluteAmount: null });
  });

  it('returns an empty list for empty history', () => {
    expect(
      mapSuspenseHistory(
        { ...FINES_SUSPENSE_ITEM_HISTORY_MOCK, suspense_transactions: [], suspense_notes: [] },
        [],
        TestBed.inject(FinesSuspenseItemHistoryDetailsService),
      ),
    ).toEqual([]);
  });
});

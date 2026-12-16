import { TestBed } from '@angular/core/testing';
import { FinesSuspenseItemHistoryDetailsService } from '../services/fines-suspense-item-history-details.service';
import { describe, expect, it } from 'vitest';
import { OPAL_FINES_SOURCE_MAPPINGS_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-source-mappings.mock';
import { FINES_SUSPENSE_ITEM_HISTORY_MOCK } from '../mocks/fines-suspense-item-history.mock';
import { FINES_SUSPENSE_ITEM_HISTORY_DETAILS_MOCK as DATA } from '../mocks/fines-suspense-item-history-details.mock';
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

  it('keeps cancelled and dishonoured payment rows with their returned Details and amounts', () => {
    const history = structuredClone(FINES_SUSPENSE_ITEM_HISTORY_MOCK);
    const transaction = history.suspense_transactions[0];
    const creditorDetails = {
      creditor_account_number: '25000083L',
      creditor_summary: DATA.creditor,
      creditor_address: DATA.address,
    };
    history.suspense_transactions = [
      {
        ...transaction,
        transaction_id: 1,
        transaction_type: { transaction_type_code: 'CC', transaction_type_display_name: 'Cancelled cheque' },
        details: creditorDetails,
        amount: -25,
      },
      {
        ...transaction,
        transaction_id: 2,
        transaction_type: { transaction_type_code: 'FB', transaction_type_display_name: 'Cancelled BACS' },
        details: creditorDetails,
        amount: -30,
      },
      {
        ...transaction,
        transaction_id: 3,
        transaction_type: { transaction_type_code: 'DQ', transaction_type_display_name: 'Dishonoured cheque' },
        details: { reversal_description: 'Dishonoured payment' },
        amount: 55,
      },
    ];

    const rows = mapSuspenseHistory(history, [], TestBed.inject(FinesSuspenseItemHistoryDetailsService));
    const creditorDescription =
      'Creditor type: Individual | John Smith | 12 High Street, Town, AA1 1AA | Minor creditor: 25000083L';
    expect(rows).toHaveLength(4);
    expect(rows[0]).toMatchObject({ Type: 'Cancelled cheque (CC)', Details: creditorDescription, Amount: -25 });
    expect(rows[1]).toMatchObject({ Type: 'Cancelled BACS (FB)', Details: creditorDescription, Amount: -30 });
    expect(rows[2]).toMatchObject({ Type: 'Dishonoured cheque (DQ)', Details: 'Dishonoured payment', Amount: 55 });
    expect(rows[2].details?.line1[0].fragments[0]).toMatchObject({ text: 'Dishonoured payment' });
    expect(rows[3].Type).toBe('Note');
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

  it('allows an empty notes collection and preserves zero and negative transaction amounts', () => {
    const history = structuredClone(FINES_SUSPENSE_ITEM_HISTORY_MOCK);
    history.suspense_notes = [];
    history.suspense_transactions[0].amount = 0;
    const rows = mapSuspenseHistory(history, [], TestBed.inject(FinesSuspenseItemHistoryDetailsService));
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ Amount: 0, absoluteAmount: 0, amountTag: null, amountDescription: null });
    expect(rows[1]).toMatchObject({ Amount: -30, absoluteAmount: 30, amountTag: 'DR', amountDescription: 'debited' });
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

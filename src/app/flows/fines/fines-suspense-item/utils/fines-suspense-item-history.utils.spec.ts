import { TestBed } from '@angular/core/testing';
import { HistoryTransformationService } from '@hmcts/opal-frontend-common/services/history-transformation-service';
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
      TestBed.inject(HistoryTransformationService),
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

    const rows = mapSuspenseHistory(history, [], TestBed.inject(HistoryTransformationService));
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
      TestBed.inject(HistoryTransformationService),
    )[0];
    expect(row.Type).toBe('Renamed type (UN)');
    expect(row.Details).toBe('Auto payment | Account number: 0123456AC | Source: NatWest');
  });

  it('allows an empty notes collection and preserves zero and negative transaction amounts', () => {
    const history = structuredClone(FINES_SUSPENSE_ITEM_HISTORY_MOCK);
    history.suspense_notes = [];
    history.suspense_transactions[0].amount = 0;
    const rows = mapSuspenseHistory(history, [], TestBed.inject(HistoryTransformationService));
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ Amount: 0, absoluteAmount: 0, amountTag: null, amountDescription: null });
    expect(rows[1]).toMatchObject({ Amount: -30, absoluteAmount: 30, amountTag: 'DR', amountDescription: 'debited' });
  });

  it('returns an empty list for empty history', () => {
    expect(
      mapSuspenseHistory(
        { ...FINES_SUSPENSE_ITEM_HISTORY_MOCK, suspense_transactions: [], suspense_notes: [] },
        [],
        TestBed.inject(HistoryTransformationService),
      ),
    ).toEqual([]);
  });
  it.each([{}, { transaction_type_code: 'NEW' }, { transaction_type_display_name: '   ' }])(
    'leaves details empty when an unknown event has no displayable description or name: %j',
    (transaction_type) => {
      const [row] = mapSuspenseHistory(
        {
          suspense_transactions: [
            {
              ...FINES_SUSPENSE_ITEM_HISTORY_MOCK.suspense_transactions[0],
              transaction_type,
              details: { unfamiliar: { value: 'Do not expose raw fields' } },
            },
          ],
        },
        [],
        TestBed.inject(HistoryTransformationService),
      );
      expect(row.details).toBeNull();
      expect(row.Details).toBe('');
      expect(row).toMatchObject({ Amount: 150, User: 'Test finance user' });
    },
  );

  it('supports omitted notes and ignores non-object entries using the common collection reader', () => {
    const rows = mapSuspenseHistory(
      { suspense_transactions: [null, 42, FINES_SUSPENSE_ITEM_HISTORY_MOCK.suspense_transactions[0]] },
      [],
      TestBed.inject(HistoryTransformationService),
    );
    expect(rows).toHaveLength(1);
    expect(rows[0].id).toBe('suspense-transaction-29765001');
  });
  it('retains unknown events without identifiers using distinct row identifiers', () => {
    const rows = mapSuspenseHistory(
      {
        suspense_transactions: [
          { transaction_type: { transaction_type_code: 'NEW', transaction_type_display_name: 'New event' } },
          { transaction_type: { transaction_type_code: 'NEW', transaction_type_display_name: 'Another event' } },
        ],
      },
      [],
      TestBed.inject(HistoryTransformationService),
    );
    expect(rows.map((row) => row.id)).toEqual(['history-and-notes-row-0', 'history-and-notes-row-1']);
    expect(rows.map((row) => row.Details)).toEqual(['New event', 'Another event']);
  });

  it('keeps transaction identifiers distinct from fallback row identifiers and preserves transactions before notes', () => {
    const rows = mapSuspenseHistory(
      {
        suspense_transactions: [
          { ...FINES_SUSPENSE_ITEM_HISTORY_MOCK.suspense_transactions[0], transaction_id: 1 },
          { transaction_type: { transaction_type_code: 'NEW', transaction_type_display_name: 'New event' } },
        ],
        suspense_notes: FINES_SUSPENSE_ITEM_HISTORY_MOCK.suspense_notes,
      },
      [],
      TestBed.inject(HistoryTransformationService),
    );

    expect(rows.map((row) => row.id)).toEqual([
      'suspense-transaction-1',
      'history-and-notes-row-1',
      'history-and-notes-row-2',
    ]);
    expect(new Set(rows.map((row) => row.id)).size).toBe(rows.length);
    expect(rows.map((row) => row.Type)).toEqual(['Unidentified (UN)', 'New event (NEW)', 'Note']);
  });
});

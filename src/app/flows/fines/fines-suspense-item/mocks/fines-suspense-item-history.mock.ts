import { IOpalFinesSuspenseItemHistory } from '@services/fines/opal-fines-service/interfaces/opal-fines-suspense-item-history.interface';

const automaticPayment: Record<string, unknown> = {
  originator_reference: '0123456AC',
  payment_source: 'NATWEST',
};

export const FINES_SUSPENSE_ITEM_HISTORY_MOCK = {
  business_unit_id: 77,
  suspense_item_id: 19765001,
  suspense_transactions: [
    {
      transaction_id: 29765001,
      transaction_type: { transaction_type_code: 'UN', transaction_type_display_name: 'Unidentified' },
      posted_details: { posted_date: '2026-12-01T09:00:00', posted_by: 'TEST', posted_by_name: 'Test finance user' },
      amount: 150,
      details: automaticPayment,
    },
    {
      transaction_id: 29765002,
      transaction_type: { transaction_type_code: 'XP', transaction_type_display_name: 'Transfer to HMCTS/Other' },
      posted_details: { posted_date: '2026-12-01T17:00:00', posted_by: 'TEST', posted_by_name: 'Later finance user' },
      amount: -30,
      details: null,
    },
  ],
  suspense_notes: [
    {
      note: {
        record_type: 'suspense_items',
        record_id: '19765001',
        note_type: 'AA',
        note_text: 'Checking the payment reference.',
      },
      posted_details: { posted_date: '2026-12-02T10:00:00', posted_by: 'TEST', posted_by_name: 'Notes user' },
    },
  ],
} satisfies IOpalFinesSuspenseItemHistory;

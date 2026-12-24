type ProcessedFileSummaryResponse = {
  file_name: string;
  source: string;
  business_unit_name: string;
  till_number?: number | null;
  total_amount: number | string;
  total_records: number;
  total_errors: number;
  interface_messages: {
    message_text: string;
    messages: {
      interface_messages_id: number | string;
      message_type: 'Exception' | 'Error' | 'Warning' | 'Info';
      message_data: Record<string, unknown>;
    }[];
  }[];
};

type SummaryGroup = ProcessedFileSummaryResponse['interface_messages'][number];

export const SUMMARY_SOURCE_CASES = [
  { code: 'NATWEST', label: 'NatWest' },
  { code: 'BTECKOH', label: 'British Telecom' },
  { code: 'BARCLAYCARD', label: 'Barclaycard' },
  { code: 'DWP', label: 'DWP/AEA' },
] as const;

const group = (message_text: string, ...rows: Record<string, unknown>[]): SummaryGroup => ({
  message_text,
  messages: rows.map((message_data, index) => ({
    interface_messages_id: `${message_text}-${index}`,
    message_type: 'Info',
    message_data,
  })),
});

// Synthetic identifiers only. Field names follow the implemented processed-summary contract.
const errorRow = (Error: string, court_amount: string, record: string): Record<string, unknown> => ({
  court_sort_code: `0001${record}`,
  court_account_number: `000002${record}`,
  court_account_type: 'TEST',
  court_beneficiary_name: `Synthetic court ${record}`,
  court_transaction: '00',
  court_amount,
  court_transaction_account: `0003${record}`,
  defendant_sort_code: `0004${record}`,
  defendant_bank_account_number: `000005${record}`,
  defendant_account_number: `0006${record}`,
  defendant_name: `Synthetic defendant ${record}`,
  Error,
});

export const SUMMARY_ERROR_CASES = [
  { key: 'account_notfound', text: 'No Opal Account', record: '01', amount: '1.00' },
  { key: 'account_written_off', text: 'Opal account is written off', record: '02', amount: '1.10' },
  { key: 'account_tfo_not_ack', text: 'Opal account transferred out (not acknowledged)', record: '03', amount: '1.20' },
  { key: 'account_tfo_ack', text: 'Opal account transferred out (acknowledged)', record: '04', amount: '1.30' },
  { key: 'account_tfo_sc_ni', text: 'Opal account transferred out to Scotland/NI', record: '05', amount: '1.40' },
  { key: 'invalid_transaction', text: 'Invalid credit transfer transaction code', record: '06', amount: '3.00' },
  { key: 'unknown_bank', text: 'Unknown bank account details - record ignored', record: '07', amount: '1.25' },
] as const;

export const tillSummaryResponse = (): ProcessedFileSummaryResponse => ({
  file_name: 'synthetic-payments.dat',
  source: 'ALLPAY',
  business_unit_name: 'Camden and Islington',
  till_number: 42,
  total_amount: '1010.90',
  total_records: 13,
  total_errors: 11,
  interface_messages: [
    group('records_read', { number: 13, value: '1010.90' }),
    group('records_fines', { number: 2, value: '1000.00' }),
    group('records_suspense', { number: 10, value: '9.65' }),
    group('records_ignored_rejected', { number: 1, value: '1.25' }),
    group(
      'zero_balance',
      { account_number: '000101', surname: 'synthetic alpha', value: '0.10', transaction_account: '000201' },
      { account_number: '000102', surname: 'synthetic beta', value: '0.20', transaction_account: '000202' },
    ),
    group(
      'enforcement_action',
      {
        account_number: '000103',
        surname: 'synthetic gamma',
        last_action: 'TEST',
        balance: '1234.56',
        value: '0.15',
        transaction_account: '000203',
      },
      {
        account_number: '000104',
        surname: 'synthetic delta',
        last_action: 'TEST',
        balance: '90.00',
        value: '0.20',
        transaction_account: '000204',
      },
    ),
    ...SUMMARY_ERROR_CASES.map(({ key, text, amount, record }) => group(key, errorRow(text, amount, record))),
  ],
});

export const fileSummaryResponse = (): ProcessedFileSummaryResponse => ({
  file_name: 'synthetic-ignored.dat',
  source: 'NATWEST',
  business_unit_name: 'Camden and Islington',
  till_number: null,
  total_amount: '0.30',
  total_records: 2,
  total_errors: 2,
  interface_messages: [
    group('records_read', { number: 2, value: '0.30' }),
    group('records_ignored_rejected', { number: 2, value: '0.30' }),
    group(
      'unknown_bank',
      errorRow('Unknown bank account details - record ignored', '0.10', '08'),
      errorRow('Unknown bank account details - record ignored', '0.20', '09'),
    ),
  ],
});

export const emptyTillSummaryResponse = (): ProcessedFileSummaryResponse => ({
  ...tillSummaryResponse(),
  total_amount: '1000.00',
  total_records: 2,
  total_errors: 0,
  interface_messages: [
    group('records_read', { number: 2, value: '1000.00' }),
    group('records_fines', { number: 2, value: '1000.00' }),
    group('records_suspense', { number: 0, value: 0 }),
    group('records_ignored_rejected', { number: 0, value: 0 }),
  ],
});

/** Preserves the existing Ignored files journey's response without supplied breakdown totals. */
export const ignoredSummaryResponse = (
  file: Pick<ProcessedFileSummaryResponse, 'file_name' | 'business_unit_name'>,
): ProcessedFileSummaryResponse => ({
  ...file,
  source: 'NATWEST',
  total_amount: 50,
  total_records: 2,
  total_errors: 1,
  interface_messages: [
    {
      message_text: 'records_ignored',
      messages: [{ interface_messages_id: 1, message_type: 'Exception', message_data: { count: 2 } }],
    },
  ],
});

export const SUMMARY_TILLS_RESPONSE = {
  tills: [
    {
      till_id: 123,
      till_number: 42,
      interface_job_id: 2001,
      business_unit_id: 77,
      errors: 11,
      file_name: 'synthetic-payments.dat',
      source: 'ALLPAY',
      amount: '1010.90',
      business_unit_name: 'Camden and Islington',
      processed_by: 'Synthetic operator',
      date_processed: '2026-01-10T13:30:00.000Z',
    },
  ],
};

export const SUMMARY_IGNORED_JOBS_RESPONSE = {
  interface_jobs: [
    {
      interface_file_id: 102,
      interface_job_id: 2002,
      business_unit_id: 77,
      file_name: 'synthetic-ignored.dat',
      source: 'NATWEST',
      business_unit_name: 'Camden and Islington',
      created_datetime: '2026-01-10T12:30:00.000Z',
      completed_datetime: '2026-01-10T13:30:00.000Z',
      status: 'IGNORED',
    },
  ],
};

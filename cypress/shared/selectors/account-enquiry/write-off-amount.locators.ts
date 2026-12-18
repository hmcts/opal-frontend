export const WRITE_OFF_AMOUNT_ELEMENTS = {
  balance: '#facc_write_off_balance',
  amounts: 'input[id^="facc_write_off_amount_"]',
  impositionTables: 'app-fines-acc-write-off-amount-form .imposition-table table',
  judicialReason: '#facc_write_off_reason-judicial',
  adminReason: '#facc_write_off_reason-admin',
  category: '#facc_write_off_category',
  details: '#facc_write_off_details',
  submit: '#write-off-submit',
  summary: 'main .govuk-error-summary',
} as const;

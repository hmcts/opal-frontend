/** Additional controls used by the live defendant enforcement journeys. */
export const ENFORCEMENT_JOURNEY_ELEMENTS = {
  pageContent: 'main',
  reserveTermsInput: '#fines-acc-enf-action-add_reserveterms',
  reserveTermsWelshInput: '#fines-acc-enf-action-add_reserveterms_cy',
  instalmentsOnlyRadio: '#fines-acc-enf-action-add_payment_terms-instalmentsOnly',
  instalmentAmountInput: '#fines-acc-enf-action-add_instalment_amount',
  weeklyRadio: '#fines-acc-enf-action-add_instalment_period-instalmentsOnly-W',
  startDateInput: '#fines-acc-enf-action-add_start_date',
  actionDetailsToggle: '#last-enforcement-action details summary',
  detailKey: '.govuk-summary-list__key',
  detailValue: '.govuk-summary-list__value',
  detailRows: {
    collectiontype: '#enforcementActionDetailsCollectiontype',
    reserveterms: '#enforcementActionDetailsReserveterms',
    reserveterms_cy: '#enforcementActionDetailsReserveterms_cy',
  },
  removeHoldLink: '#last-enforcement-action a:contains("Remove")',
} as const;

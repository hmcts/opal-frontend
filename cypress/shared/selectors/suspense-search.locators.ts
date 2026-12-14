/** Stable hooks for PO-9763, shared by component and accessibility scenarios. */
export const SuspenseSearchLocators = {
  page: 'app-fines-suspense-item-search',
  heading: 'h1.govuk-heading-l',
  businessUnit: '#fsis_business_unit_id-autocomplete',
  businessUnitOptions: '#fsis_business_unit_id-autocomplete__listbox',
  singleBusinessUnit: '#suspense-search-business-unit',
  reference: '#fsis_suspense_reference_number',
  continueButton: '#submitForm',
  errorSummary: '.govuk-error-summary',
  errorSummaryHeading: '.govuk-error-summary__title',
  businessUnitError: '#fsis_business_unit_id-autocomplete-error-message',
  referenceError: '#fsis_suspense_reference_number-error-message',
  errorSummaryLinks: '.govuk-error-summary a',
} as const;

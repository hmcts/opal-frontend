const RESULTS = 'app-fines-suspense-item-results';

export const SuspenseResultsLocators = {
  page: RESULTS,
  heading: `${RESULTS} h1`,
  reference: '#fsir_suspense_reference_number',
  search: '#searchSuspenseItem',
  back: `${RESULTS} opal-lib-govuk-back-link a`,
  context: `${RESULTS} form p`,
  reasons: `${RESULTS} ul li`,
  found: 'app-fines-suspense-item-results-found',
  summaryDetails: `${RESULTS} dl, ${RESULTS} table`,
  managementControls: `${RESULTS} select, ${RESULTS} app-fines-suspense-item-results-found button`,
  errorSummary: `${RESULTS} .govuk-error-summary`,
  errorLink: `${RESULTS} .govuk-error-summary a`,
  referenceError: '#fsir_suspense_reference_number-error-message',
  searchHeading: 'app-fines-suspense-item-search h1',
  businessUnit: '#fsis_business_unit_id-autocomplete',
  searchReference: '#fsis_suspense_reference_number',
};

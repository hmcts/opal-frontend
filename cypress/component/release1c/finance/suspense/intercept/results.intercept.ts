import { FINES_SUSPENSE_ITEM_HISTORY_MOCK } from 'src/app/flows/fines/fines-suspense-item/mocks/fines-suspense-item-history.mock';
import { OPAL_FINES_SOURCE_MAPPINGS_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-source-mappings.mock';
import { OPAL_FINES_PATHS } from '@services/fines/opal-fines-service/constants/opal-fines-paths.constant';
import { OpalFinesSuspenseItemSummaryResponse } from '@services/fines/opal-fines-service/types/opal-fines-suspense-item-summary-response.type';
import { OPAL_FINES_SUSPENSE_ITEM_SUMMARY_EMPTY_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-suspense-item-summary-empty.mock';
import { RESULTS_SEARCH_MOCK } from '../mocks/results.mock';

export const summaryPath = (reference: string): string =>
  `${OPAL_FINES_PATHS.suspenseAccounts}/${RESULTS_SEARCH_MOCK.businessUnitId}/suspense-items/${reference}/summary`;

export const interceptSummary = (
  reference: string,
  alias: string,
  response: OpalFinesSuspenseItemSummaryResponse = OPAL_FINES_SUSPENSE_ITEM_SUMMARY_EMPTY_MOCK,
) => {
  if (response.suspense_item_id !== null) {
    cy.intercept(
      'GET',
      `${OPAL_FINES_PATHS.suspenseItems}/${response.suspense_item_id}/history`,
      structuredClone(FINES_SUSPENSE_ITEM_HISTORY_MOCK),
    );
    cy.intercept('GET', OPAL_FINES_PATHS.sourceMappings, structuredClone(OPAL_FINES_SOURCE_MAPPINGS_MOCK));
  }
  return cy.intercept('GET', summaryPath(reference), structuredClone(response)).as(alias);
};

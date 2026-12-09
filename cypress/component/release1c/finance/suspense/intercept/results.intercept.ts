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
) => cy.intercept('GET', summaryPath(reference), structuredClone(response)).as(alias);

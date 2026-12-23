import { FINES_DASHBOARD_ROUTING_PATHS } from 'src/app/flows/fines/constants/fines-dashboard-routing-paths.constant';
import { IOpalFinesProcessedFileSummaryResponse } from 'src/app/flows/fines/services/opal-fines-service/interfaces/opal-fines-processed-file-summary-response.interface';
import { AutomaticCashInputLocators as Api } from '../../../../shared/selectors/automatic-cash-input.locators';
import { FinanceLocators } from '../../../../shared/selectors/finance.locators';
import {
  SUMMARY_IGNORED_JOBS_RESPONSE,
  SUMMARY_TILLS_RESPONSE,
} from '../../../../shared/mocks/automatic-cash-input-summary.mock';
import { setupFinancePageComponent } from './SetupComponent';

/** Uses the existing routed shell and real summary resolver; only HTTP responses are controlled. */
export const setupAutomaticCashInputSummary = (
  response: IOpalFinesProcessedFileSummaryResponse,
  mode: 'till' | 'file' = 'till',
): void => {
  cy.intercept('GET', '/opal-fines-service/interface-jobs/summary*', (request) => {
    request.reply(
      request.query['statuses'] === 'IGNORED' ? structuredClone(SUMMARY_IGNORED_JOBS_RESPONSE) : { interface_jobs: [] },
    );
  }).as('summaryJobs');
  cy.intercept('GET', '/opal-fines-service/tills*', structuredClone(SUMMARY_TILLS_RESPONSE)).as('summaryTills');
  cy.intercept(
    'GET',
    `/opal-fines-service/interface-jobs/${mode === 'till' ? 2001 : 2002}/processed-file-summary`,
    structuredClone(response),
  ).as('processedSummary');
  setupFinancePageComponent({ dashboardType: FINES_DASHBOARD_ROUTING_PATHS.children.finance });
  cy.get(FinanceLocators.automaticCashInputLink).click();
  cy.get(Api.businessUnitCheckbox(77)).check({ force: true });
  cy.get(Api.continueButton).click();
  cy.wait('@summaryJobs');
  if (mode === 'till') {
    cy.get(Api.allocateTabLink).click();
    cy.wait('@summaryTills');
    cy.get(Api.allocateTillNumberLink(123)).click();
  } else {
    cy.get(Api.ignoredFilesTabLink).click();
    cy.get(Api.ignoredFileNameLink(2002)).click();
  }
  cy.wait('@processedSummary');
};

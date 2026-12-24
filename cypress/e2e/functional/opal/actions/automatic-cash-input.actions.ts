import { ignoredSummaryResponse } from '../../../../shared/mocks/automatic-cash-input-summary.mock';
import { AutomaticCashInputLocators } from '../../../../shared/selectors/automatic-cash-input.locators';
import { FinanceLocators } from '../../../../shared/selectors/finance.locators';
import { CommonLocators } from '../../../../shared/selectors/common.locators';
import { createScopedLogger } from '../../../../support/utils/log.helper';
import { requestLoggedInUserState, UserStateRecord } from './user-state.actions';

const log = createScopedLogger('AutomaticCashInputActions');
const OUTSTANDING_AUTO_PAYMENT_COUNTS_ENDPOINT = '/opal-fines-service/business-units/outstanding-auto-payment-count';
const OUTSTANDING_AUTO_PAYMENT_COUNTS_ALIAS = 'outstandingAutoPaymentCounts';
const INTERFACE_JOBS_SUMMARY_ENDPOINT = '/opal-fines-service/interface-jobs/summary';
const INTERFACE_JOBS_SUMMARY_ALIAS = 'interfaceJobsSummary';
const ALLOCATE_TILLS_ALIAS = 'allocateTills';
const ALLOCATE_TILLS_ENDPOINT = '/opal-fines-service/tills/allocate';
const TILLS_ALIAS = 'tillsReadyToAllocate';
const IGNORED_INTERFACE_JOBS_SUMMARY_ALIAS = 'ignoredInterfaceJobsSummary';
const PROCESS_AND_ALLOCATE_PAYMENTS_PERMISSION_ID = 16;
const ELIGIBLE_PROCESS_STATUSES = ['CREATED', 'FAILED'];

type BusinessUnitCount = {
  business_unit_id: number;
  business_unit_name: string;
  file_count: number;
  till_count: number;
};

type OutstandingAutoPaymentCountsResponse = {
  business_units: BusinessUnitCount[];
};

type InterfaceJob = {
  business_unit_name: string;
  completed_datetime: string | null;
  created_datetime: string;
  file_name: string;
  interface_file_id: number;
  interface_job_id: number;
  source: string;
  status: string;
};

type InterfaceJobsSummaryResponse = {
  interface_jobs: InterfaceJob[];
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const hasProcessAndAllocatePaymentsPermission = (businessUnitUser: Record<string, unknown>): boolean => {
  const permissions = businessUnitUser['permissions'];

  return (
    Array.isArray(permissions) &&
    permissions.some(
      (permission) =>
        isRecord(permission) && permission['permission_id'] === PROCESS_AND_ALLOCATE_PAYMENTS_PERMISSION_ID,
    )
  );
};

const getPermittedBusinessUnitIds = (userState: UserStateRecord): number[] => {
  const businessUnitUsers = userState['business_unit_users'];

  if (!Array.isArray(businessUnitUsers)) {
    throw new Error('The signed-in user state did not contain business unit memberships.');
  }

  return businessUnitUsers.flatMap((businessUnitUser) => {
    if (!isRecord(businessUnitUser) || !hasProcessAndAllocatePaymentsPermission(businessUnitUser)) {
      return [];
    }

    const businessUnitId = businessUnitUser['business_unit_id'];
    return typeof businessUnitId === 'number' && Number.isInteger(businessUnitId) ? [businessUnitId] : [];
  });
};

const buildInterfaceJobsForSelectedBusinessUnits = (
  businessUnits: BusinessUnitCount[],
): InterfaceJobsSummaryResponse => ({
  interface_jobs: businessUnits.flatMap((businessUnit, index) => [
    {
      business_unit_name: businessUnit.business_unit_name,
      completed_datetime: null,
      created_datetime: '2026-01-10T12:00:00.000Z',
      file_name: `${businessUnit.business_unit_id}-created.xml`,
      interface_file_id: 1000 + index * 2,
      interface_job_id: 2000 + index * 2,
      source: 'DWP',
      status: 'CREATED',
    },
    {
      business_unit_name: businessUnit.business_unit_name,
      completed_datetime: null,
      created_datetime: '2026-01-09T12:00:00.000Z',
      file_name: `${businessUnit.business_unit_id}-failed.xml`,
      interface_file_id: 1001 + index * 2,
      interface_job_id: 2001 + index * 2,
      source: 'NATWEST',
      status: 'FAILED',
    },
  ]),
});

/**
 * Cypress actions for the Automatic Cash Input journey.
 */
export class AutomaticCashInputActions {
  /**
   * Opens Select Business Units and records its live permission-scoped API response.
   */
  public openSelectBusinessUnits(): void {
    log('action', 'Opening Automatic Cash Input Select Business Units');
    cy.intercept('GET', OUTSTANDING_AUTO_PAYMENT_COUNTS_ENDPOINT).as(OUTSTANDING_AUTO_PAYMENT_COUNTS_ALIAS);
    cy.get(FinanceLocators.automaticCashInputLink).should('be.visible').click();
  }

  /**
   * Selects one permitted BU and submits deterministic tills for allocation.
   * The allocation endpoint is stubbed: no environment records or reports are created by this functional test.
   * @param tillCount Number of available tills to select.
   * @param outcome Allocation response or selection validation scenario.
   */
  public allocateTills(tillCount = 1, outcome: 'success' | 'no-selection' | 'failure' = 'success'): void {
    let businessUnitId = 0;
    const tillIds = Array.from({ length: tillCount }, (_, index) => 901 + index);

    cy.intercept('GET', `${INTERFACE_JOBS_SUMMARY_ENDPOINT}*`, { interface_jobs: [] }).as(INTERFACE_JOBS_SUMMARY_ALIAS);
    cy.intercept('GET', '/opal-fines-service/tills*', (request) => {
      request.reply({
        tills: tillIds.map((tillId, index) => ({
          till_id: tillId,
          till_number: 9901 + index,
          business_unit_id: businessUnitId,
          errors: 0,
          file_name: 'allocate-e2e.xml',
          source: 'ALLPAY',
          amount: '12.34',
          business_unit_name: 'E2E allocation business unit',
          processed_by: 'Cypress',
          date_processed: '2026-01-10T13:30:00.000Z',
        })),
      });
    }).as(TILLS_ALIAS);
    cy.intercept(
      'POST',
      ALLOCATE_TILLS_ENDPOINT,
      outcome === 'failure'
        ? {
            statusCode: 500,
            body: {
              retriable: true,
              title: 'Temporary System Issue',
              detail: 'Please try again later or contact the help desk.',
              operation_id: 'OP12345',
            },
          }
        : { statusCode: 204 },
    ).as(ALLOCATE_TILLS_ALIAS);

    cy.get(AutomaticCashInputLocators.businessUnitCheckboxes)
      .first()
      .invoke('attr', 'id')
      .then((id) => {
        businessUnitId = Number(id?.replace('fines-api-business-unit-', ''));
        expect(businessUnitId, 'selected business-unit ID').to.be.a('number').and.to.be.greaterThan(0);
        cy.get(`#${id}`).check({ force: true });
      });
    cy.get(AutomaticCashInputLocators.continueButton).click();
    cy.wait(`@${INTERFACE_JOBS_SUMMARY_ALIAS}`);
    cy.get(AutomaticCashInputLocators.allocateTabLink).click();
    cy.wait(`@${INTERFACE_JOBS_SUMMARY_ALIAS}`);
    cy.wait(`@${TILLS_ALIAS}`);
    if (outcome === 'no-selection') {
      cy.get(AutomaticCashInputLocators.allocateSubmitButton).click();
      cy.get(AutomaticCashInputLocators.allocateErrorSummary).should(
        'contain.text',
        'Select at least 1 till to allocate.',
      );
      cy.get(`@${ALLOCATE_TILLS_ALIAS}.all`).should('have.length', 0);
      return;
    }
    if (tillCount === 1) {
      cy.get(AutomaticCashInputLocators.allocateTillCheckbox(901)).check({ force: true });
    } else {
      cy.get(AutomaticCashInputLocators.allocateSelectAllCheckbox).check({ force: true });
      cy.get(AutomaticCashInputLocators.allocateSelectedCount).should(
        'contain.text',
        `${tillCount} of ${tillCount} tills selected`,
      );
      tillIds.forEach((tillId) => cy.get(AutomaticCashInputLocators.allocateTillCheckbox(tillId)).should('be.checked'));
    }
    cy.get(AutomaticCashInputLocators.allocateSubmitButton).click();

    // AC2a: The request contains the selected till and its business unit.
    cy.wait(`@${ALLOCATE_TILLS_ALIAS}`).then((interception) => {
      expect(interception.request.body).to.have.all.keys('tills');
      expect(interception.request.body.tills, 'Allocate Tills request payload').to.have.deep.members(
        tillIds.map((tillId) => ({ till_id: tillId, business_unit_id: businessUnitId })),
      );
      expect(interception.request.body.tills).to.have.length(tillCount);
      if (outcome === 'failure') {
        expect(interception.response?.statusCode).to.eq(500);
      }
    });
    if (outcome === 'failure') {
      cy.get(CommonLocators.globalErrorBanner).should('be.visible');
      cy.get(CommonLocators.globalErrorBannerHeading).should('have.text', 'Temporary System Issue');
      cy.get(AutomaticCashInputLocators.allocateTillCheckbox(901)).should('be.checked');
      cy.get(AutomaticCashInputLocators.allocateSuccessBanner).should('not.exist');
    }
  }

  /**
   * Verifies the Allocate acknowledgement, Cash List route and final-till empty state.
   * @param tillCount Number of tills submitted.
   */
  public assertTillAllocated(tillCount = 1): void {
    // AC3a: The acknowledgement displays the count and Cash List report link.
    cy.get(AutomaticCashInputLocators.allocateSuccessBanner).should(
      'contain.text',
      `${tillCount} ${tillCount === 1 ? 'till is' : 'tills are'} being allocated. View the cash list report.`,
    );
    cy.get(AutomaticCashInputLocators.allocateCashListReportLink)
      .should('have.attr', 'href')
      .and('eq', '/fines/reports/cash_list/summary-list');
    // AC3b and AC3bi: The submitted final till is removed and the empty message is displayed.
    cy.get(AutomaticCashInputLocators.allocateEmptyState).should('have.text', 'There are no tills ready to allocate');
    cy.get(AutomaticCashInputLocators.allocateTable).should('not.exist');
  }

  /** Follows the Cash List link to the report summary list. */
  public openCashListReport(): void {
    // AC3ai: Following the link opens the Cash List Report Summary List screen.
    cy.get(AutomaticCashInputLocators.allocateCashListReportLink).click();
    cy.location('pathname').should('eq', '/fines/reports/cash_list/summary-list');
    cy.contains('h1', 'Cash List report').should('be.visible');
  }

  /**
   * Asserts that the API and rendered table include only BUs for which the signed-in user has permission 16.
   */
  public assertOnlyPermittedBusinessUnitsAreDisplayed(): void {
    cy.wait(`@${OUTSTANDING_AUTO_PAYMENT_COUNTS_ALIAS}`).then((interception) => {
      expect(interception.response?.statusCode, 'outstanding auto-payment counts response').to.eq(200);

      const responseBody = interception.response?.body as OutstandingAutoPaymentCountsResponse;
      expect(responseBody?.business_units, 'business units returned by the API').to.be.an('array');

      const returnedBusinessUnitIds = responseBody.business_units.map(({ business_unit_id }) => business_unit_id);
      const returnedBusinessUnitNames = responseBody.business_units.map(({ business_unit_name }) => business_unit_name);
      const alphabeticallySortedBusinessUnitNames = [...returnedBusinessUnitNames].sort((firstName, secondName) =>
        firstName.localeCompare(secondName),
      );

      expect(returnedBusinessUnitNames, 'BUs returned by the API in display order').to.deep.equal(
        alphabeticallySortedBusinessUnitNames,
      );

      return requestLoggedInUserState().then((userState) => {
        const permittedBusinessUnitIds = getPermittedBusinessUnitIds(userState);

        expect(permittedBusinessUnitIds, 'BUs with Process and allocate payments permission').not.to.be.empty;
        expect(returnedBusinessUnitIds, 'BUs returned by the API').to.satisfy((businessUnitIds: number[]) =>
          businessUnitIds.every((businessUnitId) => permittedBusinessUnitIds.includes(businessUnitId)),
        );

        cy.get(AutomaticCashInputLocators.businessUnitNameCells)
          .should('have.length', returnedBusinessUnitIds.length)
          .then(($cells) => {
            const displayedBusinessUnitIds = [...$cells].map((cell) =>
              Number(cell.id.replace('fines-api-business-unit-name-', '')),
            );

            expect(displayedBusinessUnitIds, 'BUs displayed in the table').to.deep.equal(returnedBusinessUnitIds);
          });
      });
    });
  }

  /**
   * Selects live displayed BUs and starts Processing with deterministic eligible file data.
   */
  public selectBusinessUnitsAndContinueWithStubbedProcessFiles(): void {
    let selectedBusinessUnits: BusinessUnitCount[] = [];

    cy.intercept(
      {
        method: 'GET',
        pathname: INTERFACE_JOBS_SUMMARY_ENDPOINT,
        query: { statuses: ELIGIBLE_PROCESS_STATUSES.join(',') },
      },
      (request) => {
        request.reply(buildInterfaceJobsForSelectedBusinessUnits(selectedBusinessUnits));
      },
    ).as(INTERFACE_JOBS_SUMMARY_ALIAS);

    cy.wait(`@${OUTSTANDING_AUTO_PAYMENT_COUNTS_ALIAS}`).then((interception) => {
      expect(interception.response?.statusCode, 'outstanding auto-payment counts response').to.eq(200);

      const responseBody = interception.response?.body as OutstandingAutoPaymentCountsResponse;
      selectedBusinessUnits = responseBody.business_units.slice(0, 2);

      expect(selectedBusinessUnits, 'displayed business units').not.to.be.empty;
      cy.wrap(selectedBusinessUnits.map(({ business_unit_id }) => business_unit_id)).as('selectedBusinessUnitIds');
      cy.wrap(selectedBusinessUnits.map(({ business_unit_name }) => business_unit_name)).as(
        'selectedBusinessUnitNames',
      );

      selectedBusinessUnits.forEach(({ business_unit_id }) => {
        cy.get(AutomaticCashInputLocators.businessUnitCheckbox(business_unit_id)).check({ force: true });
      });
      cy.get(AutomaticCashInputLocators.continueButton).click();
    });
  }

  /**
   * Confirms the live Process response and its rendered rows are limited to the selected BUs.
   */
  public assertOnlySelectedBusinessUnitFilesAreDisplayed(): void {
    cy.get('@selectedBusinessUnitIds').then((selectedBusinessUnitIds) => {
      cy.get('@selectedBusinessUnitNames').then((selectedBusinessUnitNames) => {
        cy.wait(`@${INTERFACE_JOBS_SUMMARY_ALIAS}`).then((interception) => {
          expect(interception.response?.statusCode, 'interface jobs summary response').to.eq(200);
          expect(interception.request.query.business_unit_ids, 'requested business unit IDs').to.eq(
            (selectedBusinessUnitIds as number[]).join(','),
          );
          expect(interception.request.query.statuses, 'requested eligible processing statuses').to.eq(
            ELIGIBLE_PROCESS_STATUSES.join(','),
          );

          const responseBody = interception.response?.body as InterfaceJobsSummaryResponse;
          expect(responseBody.interface_jobs, 'files returned for selected BUs').not.to.be.empty;
          expect(
            responseBody.interface_jobs.every(({ business_unit_name }) =>
              (selectedBusinessUnitNames as string[]).includes(business_unit_name),
            ),
            'returned files are associated with selected BUs',
          ).to.be.true;
          expect(
            responseBody.interface_jobs.every(({ status }) => ELIGIBLE_PROCESS_STATUSES.includes(status)),
            'returned files have an eligible processing status',
          ).to.be.true;
          expect(
            responseBody.interface_jobs.map(({ status }) => status),
            'returned files include previously failed processing',
          ).to.include('FAILED');

          cy.get(AutomaticCashInputLocators.processFileBusinessUnitCells)
            .should('not.be.empty')
            .then(($cells) => {
              const displayedBusinessUnitNames = [...$cells].map((cell) => cell.textContent?.trim());

              expect(
                displayedBusinessUnitNames.every((businessUnitName) =>
                  (selectedBusinessUnitNames as string[]).includes(businessUnitName ?? ''),
                ),
                'displayed files are associated with selected BUs',
              ).to.be.true;
            });
        });
      });
    });
  }

  /**
   * Selects a DWP file from Processing and opens Confirm before processing.
   */
  public selectAProcessFileAndOpenConfirmProcess(): void {
    cy.get(AutomaticCashInputLocators.processFileCheckbox(1000)).check({ force: true });
    cy.get(AutomaticCashInputLocators.processFilesProcessButton).should('be.visible').click();
    cy.get(AutomaticCashInputLocators.confirmProcessPage).should('be.visible');
  }

  /** Selects live displayed BUs and loads deterministic ignored-file data for the past fourteen days. */
  public selectBusinessUnitsAndContinueWithStubbedIgnoredFiles(): void {
    cy.intercept({ method: 'GET', pathname: INTERFACE_JOBS_SUMMARY_ENDPOINT }, (request) => {
      if (request.query.statuses === 'IGNORED') {
        request.alias = IGNORED_INTERFACE_JOBS_SUMMARY_ALIAS;
        request.reply({
          interface_jobs: [
            {
              business_unit_name: 'Bexley',
              completed_datetime: '2026-10-11T13:30:00',
              created_datetime: '2026-10-10T12:17:04',
              file_name: 'bexley-ignored.xml',
              interface_file_id: 201,
              interface_job_id: 2001,
              source: 'NATWEST',
              status: 'IGNORED',
            },
            {
              business_unit_name: 'Camden and Islington',
              completed_datetime: '2026-10-10T13:30:00',
              created_datetime: '2026-10-09T12:17:04',
              file_name: 'camden-ignored.xml',
              interface_file_id: 202,
              interface_job_id: 2002,
              source: 'ALLPAY',
              status: 'IGNORED',
            },
            {
              business_unit_name: 'Derby',
              completed_datetime: '2026-10-09T13:30:00',
              created_datetime: '2026-10-08T12:17:04',
              file_name: 'derby-ignored.xml',
              interface_file_id: 203,
              interface_job_id: 2003,
              source: 'DWP',
              status: 'IGNORED',
            },
            {
              business_unit_name: 'West London',
              completed_datetime: '2026-10-08T13:30:00',
              created_datetime: '2026-10-07T12:17:04',
              file_name: 'west-london-ignored.xml',
              interface_file_id: 204,
              interface_job_id: 2004,
              source: 'ALLPAY',
              status: 'IGNORED',
            },
          ],
        });
        return;
      }

      request.alias = INTERFACE_JOBS_SUMMARY_ALIAS;
      request.reply({ interface_jobs: [] });
    });

    cy.wait(`@${OUTSTANDING_AUTO_PAYMENT_COUNTS_ALIAS}`).then((interception) => {
      const responseBody = interception.response?.body as OutstandingAutoPaymentCountsResponse;
      const selectedBusinessUnits = responseBody.business_units.slice(0, 2);

      expect(selectedBusinessUnits, 'at least two displayed business units').to.have.length.at.least(2);
      cy.wrap(selectedBusinessUnits.map(({ business_unit_id }) => business_unit_id)).as('ignoredBusinessUnitIds');
      selectedBusinessUnits.forEach(({ business_unit_id }) => {
        cy.get(AutomaticCashInputLocators.businessUnitCheckbox(business_unit_id)).check({ force: true });
      });
      cy.get(AutomaticCashInputLocators.continueButton).click();
      cy.get(AutomaticCashInputLocators.ignoredFilesTabLink).click().should('have.attr', 'aria-current', 'page');
    });
  }

  /** Verifies ignored-file details, counter, request scope, and file-summary navigation. */
  public assertIgnoredFilesAndOpenFileSummary(): void {
    cy.wait(`@${IGNORED_INTERFACE_JOBS_SUMMARY_ALIAS}`).then((interception) => {
      expect(interception.response?.statusCode, 'ignored files response').to.eq(200);
      expect(interception.request.query.statuses, 'ignored file status').to.eq('IGNORED');
      expect(interception.request.query.interface_name, 'ignored file interface').to.eq('payments_in');
      expect(interception.request.query.completed_date_from, 'fourteen-day start timestamp').to.match(
        /^\d{4}-\d{2}-\d{2}T/,
      );
      expect(interception.request.query.completed_date_to, 'fourteen-day end timestamp').to.match(
        /^\d{4}-\d{2}-\d{2}T/,
      );
      cy.get('@ignoredBusinessUnitIds').then((businessUnitIds) => {
        expect(interception.request.query.business_unit_ids, 'selected business units').to.eq(
          (businessUnitIds as number[]).join(','),
        );
      });
    });

    cy.get(AutomaticCashInputLocators.ignoredFilesTabLink).should('have.attr', 'aria-current', 'page');
    cy.get(AutomaticCashInputLocators.ignoredFilesCount).should(($count) => {
      expect($count.text().trim()).to.eq('4');
    });
    cy.get(AutomaticCashInputLocators.ignoredFilesTable).should('be.visible');
    cy.get(AutomaticCashInputLocators.ignoredFileNameLinks).then(($links) => {
      expect(
        [...$links].map((link) => link.textContent?.trim()),
        'backend-provided default order',
      ).to.deep.equal(['bexley-ignored.xml', 'camden-ignored.xml', 'derby-ignored.xml', 'west-london-ignored.xml']);
    });
    const expectedBusinessUnits: Array<[number, string]> = [
      [2001, 'Bexley'],
      [2002, 'Camden and Islington'],
      [2003, 'Derby'],
      [2004, 'West London'],
    ];
    expectedBusinessUnits.forEach(([interfaceJobId, businessUnitName]) => {
      cy.get(AutomaticCashInputLocators.ignoredFileCell(interfaceJobId, 2)).should(($cell) => {
        expect($cell.text().trim()).to.eq(businessUnitName);
      });
    });
    cy.intercept('GET', '/opal-fines-service/interface-jobs/2002/processed-file-summary', {
      ...ignoredSummaryResponse({ file_name: 'camden-ignored.xml', business_unit_name: 'Camden and Islington' }),
      source: 'ALLPAY',
    }).as('ignoredFileSummary');
    cy.get(AutomaticCashInputLocators.ignoredFileNameLink(2002)).click();
    cy.wait('@ignoredFileSummary').its('response.statusCode').should('eq', 200);
    cy.location('pathname').should('eq', '/fines/auto-payment-in/file-summary/2002');
    cy.contains(AutomaticCashInputLocators.heading, 'camden-ignored.xml').should('be.visible');
    cy.contains(AutomaticCashInputLocators.summaryBreakdown, 'Unavailable').should('be.visible');
  }
}

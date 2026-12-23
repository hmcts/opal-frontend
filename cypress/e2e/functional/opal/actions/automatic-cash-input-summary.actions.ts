import { AutomaticCashInputLocators as Api } from '../../../../shared/selectors/automatic-cash-input.locators';
import { AutomaticCashInputSummaryLocators as Summary } from '../../../../shared/selectors/automatic-cash-input-summary.locators';
import {
  fileSummaryResponse,
  SUMMARY_IGNORED_JOBS_RESPONSE,
  SUMMARY_TILLS_RESPONSE,
  tillSummaryResponse,
} from '../../../../shared/mocks/automatic-cash-input-summary.mock';

type BusinessUnitCountsResponse = {
  business_units: { business_unit_id: number; business_unit_name: string }[];
};

const summaryPath = (child: string): string => `/fines/auto-payment-in/${child}`;

/** Live authentication and permission-scoped BU entry, with controlled processing-report responses. */
export class AutomaticCashInputSummaryActions {
  /**
   * Follows the selected record link after selecting one live permitted business unit.
   * @param mode Report version to open.
   */
  public open(mode: 'Till' | 'File'): void {
    cy.wait('@outstandingAutoPaymentCounts').then(({ response }) => {
      expect(response?.statusCode).to.equal(200);
      const counts = response?.body as BusinessUnitCountsResponse;
      expect(counts.business_units, 'permitted business units').not.to.be.empty;
      const businessUnit = counts.business_units[0];
      const report = mode === 'Till' ? tillSummaryResponse() : fileSummaryResponse();
      report.business_unit_name = businessUnit.business_unit_name;
      const tills = structuredClone(SUMMARY_TILLS_RESPONSE);
      tills.tills[0].business_unit_id = businessUnit.business_unit_id;
      tills.tills[0].business_unit_name = businessUnit.business_unit_name;
      const ignored = structuredClone(SUMMARY_IGNORED_JOBS_RESPONSE);
      ignored.interface_jobs[0].business_unit_id = businessUnit.business_unit_id;
      ignored.interface_jobs[0].business_unit_name = businessUnit.business_unit_name;

      cy.wrap(businessUnit.business_unit_name).as('summaryBusinessUnitName');
      cy.intercept('GET', '/opal-fines-service/interface-jobs/summary*', (request) => {
        request.reply(request.query['statuses'] === 'IGNORED' ? ignored : { interface_jobs: [] });
      }).as('summaryJobs');
      cy.intercept('GET', '/opal-fines-service/tills*', tills).as('summaryTills');
      cy.intercept(
        'GET',
        `/opal-fines-service/interface-jobs/${mode === 'Till' ? 2001 : 2002}/processed-file-summary`,
        report,
      ).as('processedSummary');
      cy.intercept('POST', '/opal-fines-service/tills/allocate', { statusCode: 500 }).as('summaryAllocation');
      cy.intercept('POST', '/opal-fines-service/interface-jobs/process', { statusCode: 500 }).as('summaryProcessing');
      cy.get(Api.businessUnitCheckbox(businessUnit.business_unit_id)).check({ force: true });
      cy.get(Api.continueButton).click();
      cy.wait('@summaryJobs');
      if (mode === 'Till') {
        cy.get(Api.allocateTabLink).click();
        cy.wait('@summaryTills');
        cy.get(Api.allocateTillNumberLink(123)).click();
      } else {
        cy.get(Api.ignoredFilesTabLink).click();
        cy.get(Api.ignoredFileNameLink(2002)).click();
      }
      cy.wait('@processedSummary');
    });
  }

  /**
   * Checks record identity, selected business unit, route ID and the read-only boundary.
   * @param mode Expected report version.
   */
  public expectReport(mode: 'Till' | 'File'): void {
    const route = mode === 'Till' ? 'till-summary' : 'file-summary';
    cy.location('pathname').should('equal', `${summaryPath(route)}/${mode === 'Till' ? 2001 : 2002}`);
    cy.get(Summary.heading).should(($heading) => {
      expect($heading.text().trim()).to.equal(mode === 'Till' ? 'Till42' : 'Filesynthetic-ignored.dat');
    });
    cy.get(Summary.report).within(() => {
      cy.contains(Summary.definition, 'File name')
        .next(Summary.definitionValue)
        .should('contain.text', mode === 'Till' ? 'synthetic-payments.dat' : 'synthetic-ignored.dat');
      cy.get('@summaryBusinessUnitName').then((name) => {
        cy.contains(Summary.definition, 'Business unit')
          .next(Summary.definitionValue)
          .should('contain.text', String(name));
      });
    });
    cy.get('@processedSummary.all').should('have.length', 1);
    cy.get('@summaryAllocation.all').should('have.length', 0);
    cy.get('@summaryProcessing.all').should('have.length', 0);
  }

  /** Activates Print with native Tab and Enter keys while stubbing the browser API. */
  public printWithKeyboard(): void {
    cy.window().then((window) => cy.stub(window, 'print').as('nativeSummaryPrint'));
    cy.get(Summary.back).focus();
    cy.press(Cypress.Keyboard.Keys.TAB);
    cy.get(Summary.print).should('be.focused').type('{enter}');
  }

  /** Verifies a single native print invocation with the report still displayed. */
  public expectPrintedOnce(): void {
    cy.get('@nativeSummaryPrint').should('have.been.calledOnce');
    cy.get(Summary.report).should('be.visible');
  }

  /** Activates Back with Enter and observes any unexpected application confirmation. */
  public goBack(): void {
    cy.window().then((window) => {
      const confirmation = cy.stub(window, 'confirm').returns(false);
      cy.wrap(confirmation).as('summaryConfirmation');
    });
    cy.get(Summary.back).focus();
    cy.press(Cypress.Keyboard.Keys.ENTER);
  }

  /**
   * Checks the destination tab, retained record and absence of confirmation or writes.
   * @param mode Report version whose originating tab is expected.
   */
  public expectReturned(mode: 'Till' | 'File'): void {
    cy.location('pathname').should('equal', summaryPath('process-allocate'));
    cy.location('hash').should('equal', mode === 'Till' ? '#allocate' : '#ignored');
    cy.get(mode === 'Till' ? Api.allocateTabLink : Api.ignoredFilesTabLink).should('have.attr', 'aria-current', 'page');
    cy.get(mode === 'Till' ? Api.allocateTillNumberLink(123) : Api.ignoredFileNameLink(2002)).should('be.visible');
    cy.get('@summaryConfirmation').should('not.have.been.called');
    cy.get('@summaryAllocation.all').should('have.length', 0);
    cy.get('@summaryProcessing.all').should('have.length', 0);
  }
}

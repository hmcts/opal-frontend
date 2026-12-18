import { OPAL_FINES_ACCOUNT_DEFENDANT_AT_A_GLANCE_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-account-defendant-at-a-glance.mock';
import { OPAL_FINES_ACCOUNT_DEFENDANT_ACCOUNT_PARTY_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-account-defendant-account-party.mock';
import { DOM_ELEMENTS } from '../../../../shared/selectors/account-enquiry/account.enquiry.version-control.locators';
import { setupAccountEnquiryComponent } from './setup/SetupComponent';
import { IComponentProperties } from './setup/setupComponent.interface';
import {
  interceptAtAGlance,
  interceptDefendantDetails,
  interceptDefendantHeader,
  interceptEnforcementStatus,
  interceptPaymentTerms,
  interceptImpositions,
  interceptHistoryAndNotes,
} from './intercept/defendantAccountIntercepts';
import {
  interceptAuthenticatedUser,
  interceptResultByCode,
  interceptUserState,
} from 'cypress/component/CommonIntercepts/CommonIntercepts';
import { DEFENDANT_HEADER_MOCK } from './mocks/defendant_details_mock';
import { USER_STATE_MOCK_PERMISSION_BU77 } from '../../../CommonIntercepts/CommonUserState.mocks';
import { OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_PAYMENT_TERMS_LATEST_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-account-defendant-details-payment-terms-latest.mock';
import { OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-account-defendant-details-enforcement-tab-ref-data.mock';
import { OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-account-defendant-details-impositions.mock';
import { OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_HISTORY_AND_NOTES_TAB_REF_DATA_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-account-defendant-details-history-and-notes-tab-ref-data.mock';

const ACCOUNT_ENQUIRY_JIRA_LABEL = '@JIRA-LABEL:account-enquiry';

const buildTags = (...tags: string[]): string[] => [...tags, ACCOUNT_ENQUIRY_JIRA_LABEL, '@R1B'];

describe('Global Version Control Mechanism - Component Tests', () => {
  beforeEach(() => {
    interceptAuthenticatedUser();
    interceptUserState(USER_STATE_MOCK_PERMISSION_BU77);
  });

  const componentProperties: IComponentProperties = {
    accountId: '77',
    fragments: 'at-a-glance',
    interceptedRoutes: [
      '/access-denied',
      '../note/add',
      '../debtor/individual/amend',
      '../debtor/parentGuardian/amend',
    ],
  };

  it(
    'AC1: Warning banner will not be displayed when version control mechanism confirms account-level-data has not changed',
    { tags: [...buildTags('@JIRA-STORY:PO-2140'), '@JIRA-EPIC:PO-2239', '@JIRA-TEST-KEY:PO-4235'] },
    () => {
      // Use same ETag for both header and at-a-glance to simulate no version change
      const etag = 'W/"version-1"';

      interceptDefendantHeader(77, DEFENDANT_HEADER_MOCK, etag);
      interceptDefendantDetails(
        77,
        {
          version: DEFENDANT_HEADER_MOCK.version,
          defendant_account_party: OPAL_FINES_ACCOUNT_DEFENDANT_ACCOUNT_PARTY_MOCK.defendant_account_party,
        },
        etag,
      );
      interceptAtAGlance(77, OPAL_FINES_ACCOUNT_DEFENDANT_AT_A_GLANCE_MOCK, etag);
      interceptPaymentTerms(77, OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_PAYMENT_TERMS_LATEST_MOCK, etag);
      interceptResultByCode('REM');
      interceptEnforcementStatus(77, OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK, etag);
      interceptImpositions(77, OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK, etag);
      interceptHistoryAndNotes(77, OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_HISTORY_AND_NOTES_TAB_REF_DATA_MOCK, etag);

      setupAccountEnquiryComponent(componentProperties);

      cy.wait('@getDefendantHeaderSummary');
      cy.wait('@getAtAGlance');
      cy.get(DOM_ELEMENTS.warningBanner).should('not.exist');
      cy.get(DOM_ELEMENTS.atAGlanceTab).should('be.visible');

      const tabs = [
        { selector: DOM_ELEMENTS.defendantTab, request: '@getDefendantDetails' },
        { selector: DOM_ELEMENTS.paymentTermsTab, request: '@getPaymentTerms' },
        { selector: DOM_ELEMENTS.enforcementTab, request: '@getEnforcementStatus' },
        { selector: DOM_ELEMENTS.impositionsTab, request: '@getImpositions' },
        { selector: DOM_ELEMENTS.historyNotesTab, request: '@getHistoryAndNotes' },
        { selector: DOM_ELEMENTS.atAGlanceTab, request: '@getAtAGlance' },
      ] as const;

      for (const previousVisits of [0, 1]) {
        for (const { selector, request } of tabs) {
          const previousRequests = previousVisits + (selector === DOM_ELEMENTS.atAGlanceTab ? 1 : 0);
          cy.get(`${request}.all`).should('have.length', previousRequests);
          cy.get(selector).click();
          cy.wait(request);
          cy.get(`${request}.all`).should('have.length', previousRequests + 1);
          cy.get(DOM_ELEMENTS.warningBanner).should('not.exist');
        }
      }

      cy.get('@getDefendantHeaderSummary.all').should('have.length', 1);
    },
  );

  it(
    '(AC2a, AC2b, AC2bi) When navigating to a new tab with version changes, tab displays with orange warning banner matching design',
    { tags: [...buildTags('@JIRA-STORY:PO-2140'), '@JIRA-EPIC:PO-2239', '@JIRA-TEST-KEY:PO-4236'] },
    () => {
      const initialAccountEtag = '"1"';
      const updatedAccountEtag = '"2"';

      interceptDefendantHeader(77, DEFENDANT_HEADER_MOCK, initialAccountEtag);
      interceptAtAGlance(77, OPAL_FINES_ACCOUNT_DEFENDANT_AT_A_GLANCE_MOCK, updatedAccountEtag);
      interceptDefendantDetails(
        77,
        {
          version: DEFENDANT_HEADER_MOCK.version,
          defendant_account_party: OPAL_FINES_ACCOUNT_DEFENDANT_ACCOUNT_PARTY_MOCK.defendant_account_party,
        },
        initialAccountEtag,
      );
      interceptPaymentTerms(77, OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_PAYMENT_TERMS_LATEST_MOCK, updatedAccountEtag);
      interceptResultByCode('REM');
      interceptEnforcementStatus(
        77,
        OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK,
        updatedAccountEtag,
      );
      interceptImpositions(77, OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK, updatedAccountEtag);
      interceptHistoryAndNotes(
        77,
        OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_HISTORY_AND_NOTES_TAB_REF_DATA_MOCK,
        updatedAccountEtag,
      );

      setupAccountEnquiryComponent(componentProperties);

      cy.wait('@getDefendantHeaderSummary');
      cy.wait('@getAtAGlance');
      cy.get(DOM_ELEMENTS.warningBanner).should('be.visible').and('have.attr', 'type', 'warning');
      cy.get(DOM_ELEMENTS.warningBannerIcon).should('have.attr', 'type', 'warning');
      cy.get(DOM_ELEMENTS.bannerText).should('contain', 'Some information on this page may be out of date');
      cy.get(DOM_ELEMENTS.refreshLink).should('contain', 'Refresh').and('be.visible');

      // The Defendant response matches the original header after At a glance raised the warning.
      cy.get(DOM_ELEMENTS.defendantTab).click();
      cy.wait('@getDefendantDetails');
      cy.get(DOM_ELEMENTS.warningBanner).should('be.visible').and('have.attr', 'type', 'warning');

      cy.get(DOM_ELEMENTS.paymentTermsTab).click();
      cy.wait('@getPaymentTerms');
      cy.get(DOM_ELEMENTS.warningBanner).should('exist');

      cy.get(DOM_ELEMENTS.enforcementTab).click();
      cy.wait('@getEnforcementStatus');
      cy.get(DOM_ELEMENTS.warningBanner).should('exist');

      cy.get(DOM_ELEMENTS.impositionsTab).click();
      cy.wait('@getImpositions');
      cy.get(DOM_ELEMENTS.warningBanner).should('exist');

      cy.get(DOM_ELEMENTS.historyNotesTab).click();
      cy.wait('@getHistoryAndNotes');
      cy.get(DOM_ELEMENTS.warningBanner).should('exist');

      cy.get(DOM_ELEMENTS.atAGlanceTab).click();
      cy.wait('@getAtAGlance');
      cy.get(DOM_ELEMENTS.warningBanner).should('exist');
      cy.get('@getDefendantHeaderSummary.all').should('have.length', 1);
    },
  );

  it(
    '(AC2c, AC2ci, AC2cii, AC2ciii, AC2ciiia) When refresh button is clicked, page refreshes and shows green success banner',
    { tags: [...buildTags('@JIRA-STORY:PO-2140'), '@JIRA-EPIC:PO-2239', '@JIRA-TEST-KEY:PO-4237'] },
    () => {
      // Start with different ETags to show version mismatch
      const headerEtag = 'W/"version-1"';
      const atAGlanceEtag = 'W/"version-2"';

      interceptDefendantHeader(77, DEFENDANT_HEADER_MOCK, headerEtag);
      interceptDefendantDetails(
        77,
        {
          version: DEFENDANT_HEADER_MOCK.version,
          defendant_account_party: OPAL_FINES_ACCOUNT_DEFENDANT_ACCOUNT_PARTY_MOCK.defendant_account_party,
        },
        atAGlanceEtag,
      );
      interceptAtAGlance(77, OPAL_FINES_ACCOUNT_DEFENDANT_AT_A_GLANCE_MOCK, atAGlanceEtag);
      setupAccountEnquiryComponent(componentProperties);
      interceptEnforcementStatus(77, OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK, '123');

      cy.get(DOM_ELEMENTS.warningBanner).should('exist');

      cy.wait('@getDefendantHeaderSummary');
      cy.wait('@getAtAGlance');
      cy.get(DOM_ELEMENTS.warningBanner).should('exist');

      const newEtag = 'W/"version-2"';
      interceptDefendantHeader(77, DEFENDANT_HEADER_MOCK, newEtag);
      interceptDefendantDetails(
        77,
        {
          version: DEFENDANT_HEADER_MOCK.version,
          defendant_account_party: OPAL_FINES_ACCOUNT_DEFENDANT_ACCOUNT_PARTY_MOCK.defendant_account_party,
        },
        newEtag,
      );
      interceptAtAGlance(77, OPAL_FINES_ACCOUNT_DEFENDANT_AT_A_GLANCE_MOCK, newEtag);
      // Click refresh link
      cy.get(DOM_ELEMENTS.refreshLink).click();
      cy.wait('@getDefendantHeaderSummary');
      cy.wait('@getAtAGlance');

      // Verify green success banner is displayed with correct content
      cy.get(DOM_ELEMENTS.warningBannerIcon).should('not.exist');
      cy.get(DOM_ELEMENTS.successBanner).should('exist');
      cy.get(DOM_ELEMENTS.successBanner).should('have.attr', 'type', 'success');
      cy.get(DOM_ELEMENTS.successBannerIcon).should('exist');
      cy.get(DOM_ELEMENTS.successBannerIcon).should('have.attr', 'type', 'success');
      cy.get(DOM_ELEMENTS.bannerText).should('contain', 'Information is up to date');

      // Verify success banner can be dismissed
      cy.get(DOM_ELEMENTS.successBannerDismiss).should('exist').click();
      cy.get(DOM_ELEMENTS.successBanner).should('not.exist');
    },
  );
});

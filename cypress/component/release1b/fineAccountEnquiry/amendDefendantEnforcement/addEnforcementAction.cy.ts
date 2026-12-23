import 'cypress-axe';
import { DOM_ELEMENTS as ENF_ACTION_SELECT } from '../../../../shared/selectors/account-enquiry/account.enquiry.enforcement-action-select.locators';
import { DOM_ELEMENTS as ENF_ACTION_ADD } from '../accountEnquiry/locators/account.enquiry.enforcement-action-add.locators';
import { ACCOUNT_ENQUIRY_ENFORCEMENT_STATUS_ELEMENTS as ENF } from '../../../../shared/selectors/account-enquiry/account.enquiry.enforcement.locators';
import { UNSAVED_CHANGES_WARNING } from '../../../../shared/constants/confirmation-messages';
import { setupAccountEnquiryComponent } from '../accountEnquiry/setup/SetupComponent';
import { buildSeededAccountStore, buildSeededGlobalStore } from '../accountEnquiry/setup/SeededStores';
import { IComponentProperties } from '../accountEnquiry/setup/setupComponent.interface';
import { Component, inject, InjectionToken } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter, Router, RouterOutlet, Routes } from '@angular/router';
import { mount } from 'cypress/angular';
import { routing } from 'src/app/flows/fines/fines-acc/routing/fines-acc.routes';
import {
  interceptAuthenticatedUser,
  interceptUserState,
  interceptNextPermittedEnforcementActionsEmpty,
  interceptNextPermittedEnforcementActions,
  interceptCourtsByBU,
  interceptEnforcers,
} from 'cypress/component/CommonIntercepts/CommonIntercepts';
import { USER_STATE_MOCK_PERMISSION_BU77 } from 'cypress/component/CommonIntercepts/CommonUserState.mocks';
import {
  interceptDefendantDetails,
  interceptDefendantHeader,
  interceptEnforcementStatus,
} from '../accountEnquiry/intercept/defendantAccountIntercepts';
import {
  createDefendantHeaderMockWithName,
  createParentGuardianHeaderMockWithName,
  DEFENDANT_HEADER_ORG_MOCK,
} from '../accountEnquiry/mocks/defendant_details_mock';
import { FINES_ACC_ENF_ACTION_ADD_RESULT_MOCK } from './mocks/add_enforcement_action_result.mock';
import { OPAL_FINES_ACCOUNT_DEFENDANT_ACCOUNT_PARTY_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-account-defendant-account-party.mock';
import { IOpalFinesAddEnforcementActionPayload } from '@services/fines/opal-fines-service/interfaces/opal-fines-add-enforcement-action-payload.interface';
import { OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK } from '@app/flows/fines/services/opal-fines-service/mocks/opal-fines-account-defendant-details-enforcement-tab-ref-data.mock';
import {
  ADD_ENFORCEMENT_ACTION_ALL_FIELD_TYPES_RESULT_MOCK,
  ADD_ENFORCEMENT_ACTION_WELSH_RESULT_MOCK,
} from './mocks/add_enforcement_action_all_field_type_result.mock';
import { FINES_ACC_RESTRICTED_ACCOUNT_STATUS_CODES } from '@app/flows/fines/fines-acc/constants/fines-acc-restricted-account-status-codes.constant';
import { FinesAccDefendantDetailsEnforcementTab } from '@app/flows/fines/fines-acc/fines-acc-defendant-details/fines-acc-defendant-details-enforcement-tab/fines-acc-defendant-details-enforcement-tab.component';
import { FinesAccEnfActionDeniedComponent } from '@app/flows/fines/fines-acc/fines-acc-enf-action-denied/fines-acc-enf-action-denied.component';
import { FINES_ACC_DEFENDANT_ROUTING_PATHS } from '@app/flows/fines/fines-acc/routing/constants/fines-acc-defendant-routing-paths.constant';
import { FINES_ACC_ENF_ACTION_ROUTING_PATHS } from '@app/flows/fines/fines-acc/fines-acc-enf-action-select/constants/fines-acc-enf-action-select-routing-paths.constant';
import { FinesAccountStore } from '@app/flows/fines/fines-acc/stores/fines-acc.store';
import { FinesAccEnfActionSelectComponent } from '@app/flows/fines/fines-acc/fines-acc-enf-action-select/fines-acc-enf-action-select.component';
import { FinesAccEnfActionAddComponent } from '@app/flows/fines/fines-acc/fines-acc-enf-action-add/fines-acc-enf-action-add.component';
import { FinesAccPayloadService } from '@app/flows/fines/fines-acc/services/fines-acc-payload.service';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { UtilsService } from '@hmcts/opal-frontend-common/services/utils-service';
import { IOpalFinesAccountDefendantDetailsHeader } from '@app/flows/fines/fines-acc/fines-acc-defendant-details/interfaces/fines-acc-defendant-details-header.interface';
import { IOpalFinesResultsRefData } from '@services/fines/opal-fines-service/interfaces/opal-fines-results-ref-data.interface';
import { OPAL_FINES_NEXT_PERMITTED_ENFORCEMENT_ACTIONS_MOCK } from 'cypress/component/CommonIntercepts/referenceData/results/NextPermittedEnforcementActionsIntercept.mocks';
import { INACTIVE_ENFORCEMENT_ACTIONS_MOCK } from './mocks/inactive_enforcement_actions.mock';
import { FINES_PAYMENT_TERMS_OPTIONS } from '@app/flows/fines/constants/fines-payment-terms-options.constant';
import { FINES_PAYMENT_TERMS_FREQUENCY_OPTIONS } from '@app/flows/fines/constants/fines-payment-terms-frequency-options.constant';

type EnforcementMock = typeof OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK;
type EnforcementTabRouteData = {
  headerMock: IOpalFinesAccountDefendantDetailsHeader;
  enforcementMock: EnforcementMock;
};

const ENFORCEMENT_TAB_DATA = new InjectionToken<EnforcementTabRouteData>('ENFORCEMENT_TAB_DATA');

@Component({
  selector: 'app-test-enforcement-tab-route',
  imports: [FinesAccDefendantDetailsEnforcementTab],
  template: `
    <app-fines-acc-defendant-details-enforcement-tab
      [tabData]="enforcementMock"
      [isCompanyAccount]="headerMock.party_details.organisation_flag"
      [hasAccountMaintenancePermission]="true"
      [hasEnterEnforcementPermission]="true"
      [accountStatusCode]="headerMock.account_status_reference.account_status_code"
      [accountBalance]="headerMock.payment_state_summary.account_balance"
    />
  `,
})
class TestEnforcementTabRouteComponent {
  private readonly routeData = inject(ENFORCEMENT_TAB_DATA);
  public readonly headerMock = this.routeData.headerMock;
  public readonly enforcementMock = this.routeData.enforcementMock;
}

@Component({
  selector: 'app-test-router-outlet',
  imports: [RouterOutlet],
  template: '<router-outlet />',
})
class TestRouterOutletComponent {}

const finesAccountRoutes: Routes = [
  {
    path: 'fines/account',
    children: routing.filter((route) => route.path !== 'account'),
  },
];

const COMPONENT_PROPERTIES: IComponentProperties = {
  globalStoreFactory: () => buildSeededGlobalStore(USER_STATE_MOCK_PERMISSION_BU77),
  accountId: '77',
  fragments: 'enforcement',
  interceptedRoutes: [
    '/access-denied',
    '../note/add',
    '../debtor/individual/amend',
    '../debtor/parentGuardian/amend',
    '../enforcement/amend',
    '../enforcement/amend-denied',
  ],
};

function mountNavigableEnforcementTab(
  accountId: string,
  headerMock: IOpalFinesAccountDefendantDetailsHeader,
  enforcementMock: EnforcementMock,
  nextPermittedEnfActions: IOpalFinesResultsRefData = { count: 0, refData: [] },
  enforcementActionResult = FINES_ACC_ENF_ACTION_ADD_RESULT_MOCK,
): void {
  const defendantRoot = FINES_ACC_DEFENDANT_ROUTING_PATHS.root;
  const detailsPath = FINES_ACC_DEFENDANT_ROUTING_PATHS.children.details;
  const enforcementPath = FINES_ACC_DEFENDANT_ROUTING_PATHS.children.enforcement;
  const actionRoot = FINES_ACC_ENF_ACTION_ROUTING_PATHS.root;
  const deniedPath = FINES_ACC_ENF_ACTION_ROUTING_PATHS.children.denied;
  const selectPath = FINES_ACC_ENF_ACTION_ROUTING_PATHS.children.select;
  const addPath = FINES_ACC_ENF_ACTION_ROUTING_PATHS.children.add;
  const initialPath = `${defendantRoot}/${accountId}/${detailsPath}`;
  const partyName = headerMock.party_details.organisation_flag
    ? headerMock.party_details.organisation_details!.organisation_name
    : [
        headerMock.party_details.individual_details!.title,
        headerMock.party_details.individual_details!.forenames,
        headerMock.party_details.individual_details!.surname.toUpperCase(),
      ]
        .filter(Boolean)
        .join(' ');

  mount(TestRouterOutletComponent, {
    providers: [
      provideHttpClient(),
      provideRouter([
        {
          path: `${defendantRoot}/:accountId`,
          children: [
            {
              path: detailsPath,
              component: TestEnforcementTabRouteComponent,
            },
            {
              path: `${enforcementPath}/${actionRoot}/${deniedPath}/:type`,
              component: FinesAccEnfActionDeniedComponent,
              data: {
                defendantAccountHeadingData: headerMock,
                enforcementStatus: enforcementMock,
              },
            },
            {
              path: `${enforcementPath}/${actionRoot}/${selectPath}`,
              component: FinesAccEnfActionSelectComponent,
              data: {
                defendantAccountHeadingData: headerMock,
                enforcementStatus: enforcementMock,
                nextPermittedEnfActions,
              },
            },
            {
              path: `${enforcementPath}/${actionRoot}/${addPath}`,
              component: FinesAccEnfActionAddComponent,
              data: {
                enforcementActionAdd: { heading: headerMock, result: enforcementActionResult },
              },
            },
          ],
        },
      ]),
      { provide: ENFORCEMENT_TAB_DATA, useValue: { headerMock, enforcementMock } },
      FinesAccPayloadService,
      OpalFines,
      {
        provide: GlobalStore,
        useFactory: () => buildSeededGlobalStore(USER_STATE_MOCK_PERMISSION_BU77),
      },
      UtilsService,
      {
        provide: FinesAccountStore,
        useFactory: () =>
          buildSeededAccountStore(accountId, {
            party_name: partyName,
            party_type: headerMock.party_details.organisation_flag ? 'Company' : 'Defendant',
          }),
      },
    ],
  }).then(({ fixture }) => {
    const router = fixture.debugElement.injector.get(Router);

    return router.navigateByUrl(initialPath).then((success) => {
      expect(success).to.be.true;
      fixture.detectChanges();
    });
  });
}

function interceptAllFieldTypesResult(): void {
  cy.intercept({ method: 'GET', pathname: '/opal-fines-service/results/COLLO' }, (request) => {
    const body =
      request.query['include_welsh'] === 'true'
        ? ADD_ENFORCEMENT_ACTION_WELSH_RESULT_MOCK
        : ADD_ENFORCEMENT_ACTION_ALL_FIELD_TYPES_RESULT_MOCK;
    request.reply({ statusCode: 200, body });
  }).as('getAllFieldTypesCollectionOrderResult');
}

function interceptAddDefendantParty(accountId: string, documentLanguage: 'CY' | 'EN' | null = null): void {
  const party = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_ACCOUNT_PARTY_MOCK);
  const preferences = party.defendant_account_party.language_preferences!;
  if (documentLanguage !== 'CY') {
    preferences.document_language_preference =
      documentLanguage === 'EN' ? { language_code: 'EN', language_display_name: 'English only' } : null;
  }
  interceptDefendantDetails(accountId, party, '123');
}

function setupAddEnforcementActionDetailsRoute(
  accountId: string,
  targetPath: string,
  userState = USER_STATE_MOCK_PERMISSION_BU77,
  accountStateOverrides = {},
  documentLanguage: 'CY' | 'EN' | null = null,
) {
  interceptCourtsByBU(77);
  interceptAddDefendantParty(accountId, documentLanguage);

  setupAccountEnquiryComponent({
    accountId,
    fragments: undefined,
    interceptedRoutes: [],
    routerConfig: finesAccountRoutes,
    targetPath,
    globalStoreFactory: () => buildSeededGlobalStore(userState),
    finesAccountStoreFactory: () =>
      buildSeededAccountStore(accountId, {
        party_name: 'Mr Robert THOMSON',
        party_type: 'Defendant',
        base_version: '1',
        business_unit_id: '77',
        business_unit_user_id: 'L077AO',
        welsh_speaking: 'No',
        ...accountStateOverrides,
      }),
  });
}

function setupCollectionOrderDetails(): string {
  const headerMock = structuredClone(createDefendantHeaderMockWithName('Robert', 'Thomson'));
  headerMock.debtor_type = 'Defendant';
  headerMock.account_status_reference.account_status_code = 'L';

  const enforcementMock = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);
  enforcementMock.last_enforcement_action!.enforcement_action.result_id = 'COLLO';
  enforcementMock.last_enforcement_action!.enforcement_action.result_title = 'Collection order';
  enforcementMock.next_enforcement_action_data = 'COLLO';

  const accountId = headerMock.defendant_account_party_id;

  interceptAuthenticatedUser();
  interceptUserState(USER_STATE_MOCK_PERMISSION_BU77);
  interceptDefendantHeader(accountId, headerMock, '123');
  interceptEnforcementStatus(accountId, enforcementMock, '123');
  interceptEnforcers();

  cy.intercept(
    {
      method: 'GET',
      pathname: '/opal-fines-service/results/COLLO',
    },
    {
      statusCode: 200,
      body: FINES_ACC_ENF_ACTION_ADD_RESULT_MOCK,
    },
  ).as('getCollectionOrderResult');

  setupAddEnforcementActionDetailsRoute(
    accountId,
    `/fines/account/defendant/${accountId}/enforcement/action/add?resultId=COLLO`,
  );

  cy.wait('@getCollectionOrderResult');
  return accountId;
}

function reachAddAnotherEnforcementActionPrompt(
  accountId: string,
  headerMock: any,
  enforcementMock: any,
  accountStateOverrides: Record<string, unknown> = {},
): void {
  const additionalActionResultMock = structuredClone(FINES_ACC_ENF_ACTION_ADD_RESULT_MOCK);
  additionalActionResultMock.result_id = 'WDN';
  additionalActionResultMock.result_title = 'Warrant of detention';
  additionalActionResultMock.allow_additional_action = true;

  interceptAuthenticatedUser();
  interceptUserState(USER_STATE_MOCK_PERMISSION_BU77);
  interceptDefendantHeader(accountId, headerMock, '123');
  interceptEnforcementStatus(accountId, enforcementMock, '123');
  interceptEnforcers();

  cy.intercept(
    {
      method: 'GET',
      pathname: '/opal-fines-service/results/WDN',
    },
    {
      statusCode: 200,
      body: additionalActionResultMock,
    },
  ).as('getWdnResult');

  cy.intercept(
    {
      method: 'POST',
      pathname: `/opal-fines-service/defendant-accounts/${accountId}/enforcements`,
    },
    {
      statusCode: 200,
      body: {},
    },
  ).as('postAddEnforcementAction');

  setupAddEnforcementActionDetailsRoute(
    accountId,
    `/fines/account/defendant/${accountId}/enforcement/action/add?resultId=WDN`,
    USER_STATE_MOCK_PERMISSION_BU77,
    accountStateOverrides,
  );

  cy.wait('@getWdnResult');

  cy.get(ENF_ACTION_ADD.reasonInput).type('Valid reason');
  cy.get(ENF_ACTION_ADD.changeExistingPaymentTermsNoRadio).check({ force: true });
  cy.get(ENF_ACTION_ADD.addEnforcementActionButton).click();

  cy.wait('@postAddEnforcementAction');
  cy.get(ENF_ACTION_SELECT.newEnforcementActionPageTitle).should(
    'contain.text',
    'Do you want to add a new enforcement action?',
  );
  cy.get(ENF_ACTION_SELECT.newEnforcementActionRadioGroup).should('be.visible');
}

const EMPLOYMENT_REQUIRED_ACTION = {
  result_id: 'AEOC',
  result_title: 'Attachment of Earnings Order',
};

const interceptEmploymentRequiredAction = () => {
  cy.intercept('GET', `/opal-fines-service/results?result_ids=${EMPLOYMENT_REQUIRED_ACTION.result_id}&active=true`, {
    statusCode: 200,
    body: {
      count: 1,
      refData: [
        {
          result_id: EMPLOYMENT_REQUIRED_ACTION.result_id,
          result_title: EMPLOYMENT_REQUIRED_ACTION.result_title,
          result_title_cy: null,
          active: true,
          result_type: 'Result',
          imposition_creditor: '',
          imposition_allocation_order: null,
        },
      ],
    },
  }).as('getNextPermittedEnfActions');

  cy.intercept(
    {
      method: 'GET',
      pathname: `/opal-fines-service/results/${EMPLOYMENT_REQUIRED_ACTION.result_id}`,
    },
    {
      statusCode: 200,
      body: {
        result_id: EMPLOYMENT_REQUIRED_ACTION.result_id,
        result_title: EMPLOYMENT_REQUIRED_ACTION.result_title,
        requires_employment_data: true,
        active: true,
      },
    },
  ).as('getResultByCode');
};

// Note: 'Adult or youth with Parent/Guardian' has not been incl - it uses the same common code and results as 'Adult/youth'
describe(
  'Add enforcement action in enforcement tab',
  {
    tags: ['@JIRA-EPIC:PO-1674', '@JIRA-LABEL:Add_and_Remove_Defendant_Enforcement_Actions', '@R1B'],
  },
  () => {
    it(
      'AC1,1a, AC2,2a,2b. Individual: navigates to the select enforcement action screen and displays the form incl details',
      { tags: ['@JIRA-STORY:PO-1780', '@JIRA-STORY:PO-1824', '@JIRA-EPIC:PO-1674', '@JIRA-TEST-KEY:PO-4439', '@R1B'] },
      () => {
        let headerMock = structuredClone(createDefendantHeaderMockWithName('Robert', 'Thomson'));
        headerMock.debtor_type = 'Defendant';
        headerMock.account_status_reference.account_status_code = 'L';
        let enforcementMock = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);
        enforcementMock.last_enforcement_action!.enforcement_action.result_id = 'WOC';
        enforcementMock.last_enforcement_action!.enforcement_action.result_title = 'Warrant of Control';
        enforcementMock.next_enforcement_action_data = 'WOC';
        const accountId = headerMock.defendant_account_party_id;
        interceptAuthenticatedUser();
        interceptUserState(USER_STATE_MOCK_PERMISSION_BU77);
        interceptDefendantHeader(accountId, headerMock, '123');
        interceptEnforcementStatus(accountId, enforcementMock, '123');

        interceptNextPermittedEnforcementActions(['WOC']);
        setupAccountEnquiryComponent({ ...COMPONENT_PROPERTIES, accountId });

        cy.wait('@getEnforcementStatus').its('response.statusCode').should('eq', 200);
        cy.get(ENF.enforcementOverviewList).should('be.visible');

        cy.get(ENF.addEnforcementActionLink).should('exist').click();

        cy.get(ENF_ACTION_SELECT.pageTitle).should('contain.text', 'Add enforcement action');
        cy.get(ENF_ACTION_SELECT.actionDropdown).should('exist');

        cy.get(ENF_ACTION_SELECT.accountInfo).should('contain.text', '177A - Mr Robert THOMSON');
      },
    );

    FINES_ACC_RESTRICTED_ACCOUNT_STATUS_CODES.forEach((code) => {
      it(
        `AC1: Individual: Add enforcement action is hidden for restricted account status ${code}`,
        { tags: ['@JIRA-STORY:PO-5754', '@JIRA-EPIC:PO-978', '@R1B'] },
        () => {
          let headerMock = structuredClone(createDefendantHeaderMockWithName('Robert', 'Thomson'));

          headerMock.debtor_type = 'Defendant';
          headerMock.account_status_reference.account_status_code = code;

          let enforcementMock = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);

          enforcementMock.last_enforcement_action!.enforcement_action.result_id = 'NOENF';

          enforcementMock.next_enforcement_action_data = null;

          const accountId = headerMock.defendant_account_party_id;

          interceptAuthenticatedUser();
          interceptUserState(USER_STATE_MOCK_PERMISSION_BU77);
          interceptDefendantHeader(accountId, headerMock, '123');
          interceptEnforcementStatus(accountId, enforcementMock, '123');

          setupAccountEnquiryComponent({
            ...COMPONENT_PROPERTIES,
            accountId,
          });

          cy.wait('@getEnforcementStatus').its('response.statusCode').should('eq', 200);
          cy.get(ENF.enforcementOverviewList).should('be.visible');

          cy.get(ENF.tabName).should('be.visible').and('contain.text', 'Enforcement');
          cy.get(ENF.addEnforcementActionLink).should('not.exist');
        },
      );
    });

    it(
      'Negative test: NOENF with no next permitted actions shows error screen and Go back returns to enforcement tab',
      { tags: ['@JIRA-STORY:PO-1781', '@JIRA-STORY:PO-1825', '@JIRA-TEST-KEY:PO-7500', '@R1B'] },
      () => {
        let headerMock = structuredClone(createDefendantHeaderMockWithName('Robert', 'Thomson'));

        headerMock.debtor_type = 'Defendant';

        let enforcementMock = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);

        enforcementMock.last_enforcement_action!.enforcement_action.result_id = 'NOENF';

        enforcementMock.next_enforcement_action_data = null;

        const accountId = headerMock.defendant_account_party_id;

        interceptAuthenticatedUser();
        interceptUserState(USER_STATE_MOCK_PERMISSION_BU77);
        interceptDefendantHeader(accountId, headerMock, '123');
        interceptEnforcementStatus(accountId, enforcementMock, '123');

        // No permitted next actions
        interceptNextPermittedEnforcementActionsEmpty();
        cy.intercept('GET', '/opal-fines-service/results/NOENF', {
          ...FINES_ACC_ENF_ACTION_ADD_RESULT_MOCK,
          result_id: 'NOENF',
          result_title: 'No enforcement',
        });

        setupAccountEnquiryComponent({
          ...COMPONENT_PROPERTIES,
          accountId,
        });

        cy.wait('@getEnforcementStatus').its('response.statusCode').should('eq', 200);
        cy.get(ENF.enforcementOverviewList).should('be.visible');

        // Navigate to error page
        cy.get(ENF.addEnforcementActionLink).should('exist').click();

        // AC2a
        cy.contains('You cannot add an enforcement action').should('be.visible');

        // AC2b
        cy.contains('Robert THOMSON').should('be.visible');

        // AC2c
        cy.contains('You must first remove the enforcement hold on the account.').should('be.visible');

        // AC3 - Go back
        cy.contains('Go back').click();
        cy.get(ENF.enforcementOverviewList).should('be.visible');
        cy.get(ENF.enforcementActionValue).should('contain.text', 'NOENF');
      },
    );

    it(
      'Negative test: last enforcement has no next permitted actions shows error screen',
      { tags: ['@JIRA-STORY:PO-1781', '@JIRA-STORY:PO-1825', '@JIRA-TEST-KEY:PO-7501', '@R1B'] },
      () => {
        let headerMock = structuredClone(createDefendantHeaderMockWithName('Robert', 'Thomson'));

        headerMock.debtor_type = 'Defendant';

        let enforcementMock = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);

        // Example last enforcement with no next permitted actions
        enforcementMock.last_enforcement_action!.enforcement_action.result_id = 'ENFHOLD';

        enforcementMock.last_enforcement_action!.enforcement_action.result_title = 'Enforcement on hold';

        enforcementMock.next_enforcement_action_data = null;

        const accountId = headerMock.defendant_account_party_id;

        interceptAuthenticatedUser();
        interceptUserState(USER_STATE_MOCK_PERMISSION_BU77);
        interceptDefendantHeader(accountId, headerMock, '123');
        interceptEnforcementStatus(accountId, enforcementMock, '123');

        // Empty permitted actions
        interceptNextPermittedEnforcementActionsEmpty();

        setupAccountEnquiryComponent({
          ...COMPONENT_PROPERTIES,
          accountId,
        });

        cy.wait('@getEnforcementStatus').its('response.statusCode').should('eq', 200);
        cy.get(ENF.enforcementOverviewList).should('be.visible');

        cy.get(ENF.addEnforcementActionLink).should('exist').click();

        // AC2a
        cy.contains('You cannot add an enforcement action').should('be.visible');

        // AC2b
        cy.contains('Robert THOMSON').should('be.visible');

        // AC2c
        cy.contains('You cannot add an enforcement action to an account that has a last enforcement action of:').should(
          'be.visible',
        );

        // AC2ci
        cy.contains('Enforcement on hold (ENFHOLD)').should('be.visible');

        // AC3
        cy.contains('Go back').click();
        cy.get(ENF.enforcementOverviewList).should('be.visible');
        cy.get(ENF.enforcementActionValue).should('contain.text', 'ENFHOLD');
      },
    );

    it(
      'AC1,1a. Individual: DW with no next permitted actions shows the denial screen and Go back returns to enforcement',
      { tags: ['@JIRA-STORY:PO-1780', '@JIRA-STORY:PO-1824', '@JIRA-EPIC:PO-1674', '@JIRA-TEST-KEY:PO-4440', '@R1B'] },
      () => {
        let headerMock = structuredClone(createDefendantHeaderMockWithName('Robert', 'Thomson'));
        headerMock.debtor_type = 'Defendant';
        headerMock.account_status_reference.account_status_code = 'L';
        let enforcementMock = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);
        enforcementMock.last_enforcement_action!.enforcement_action.result_id = 'DW';
        enforcementMock.last_enforcement_action!.enforcement_action.result_title = 'Warrant of Control';
        enforcementMock.next_enforcement_action_data = null;
        const accountId = headerMock.defendant_account_party_id;
        interceptAuthenticatedUser();
        interceptUserState(USER_STATE_MOCK_PERMISSION_BU77);
        interceptDefendantHeader(accountId, headerMock, '123');
        interceptEnforcementStatus(accountId, enforcementMock, '123');

        interceptNextPermittedEnforcementActionsEmpty();
        setupAccountEnquiryComponent({ ...COMPONENT_PROPERTIES, accountId });

        cy.wait('@getEnforcementStatus').its('response.statusCode').should('eq', 200);
        cy.get(ENF.enforcementOverviewList).should('be.visible');

        cy.get(ENF.addEnforcementActionLink).should('be.visible').click();

        cy.get(ENF_ACTION_SELECT.pageTitle).should('contain.text', 'You cannot add an enforcement action');
        cy.contains('Warrant of Control (DW)').should('be.visible');

        cy.contains('Go back').click();
        cy.get(ENF.enforcementOverviewList).should('be.visible');
        cy.get(ENF.enforcementActionValue).should('contain.text', 'DW');
      },
    );

    // it(
    //   'AC1,1a. Individual: Negative testing, action data is populated so hits error page.',
    //   { tags: ['@JIRA-STORY:PO-1780', '@JIRA-STORY:PO-1824', '@R1B'] },
    //   () => {
    //     let headerMock = structuredClone(createDefendantHeaderMockWithName('Robert', 'Thomson'));
    //     headerMock.debtor_type = 'Defendant';
    //     headerMock.account_status_reference.account_status_code = 'L';
    //     let enforcementMock = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);
    //     enforcementMock.last_enforcement_action!.enforcement_action.result_id = 'NOENF';
    //     enforcementMock.last_enforcement_action!.enforcement_action.result_title = 'No enforcement';
    //     enforcementMock.next_enforcement_action_data = 'WOC, WOA';
    //     const accountId = headerMock.defendant_account_party_id;
    //     interceptAuthenticatedUser();
    //     interceptUserState(USER_STATE_MOCK_PERMISSION_BU77);
    //     interceptDefendantHeader(accountId, headerMock, '123');
    //     interceptEnforcementStatus(accountId, enforcementMock, '123');

    //     interceptNextPermittedEnforcementActionsEmpty();
    //     setupAccountEnquiryComponent({ ...COMPONENT_PROPERTIES, accountId });

    //     cy.get(ENF.addEnforcementActionLink).should('exist').click();

    //     //   cy.get('@routerNavigate').should('have.been.calledWithMatch', ['../enforcement/action/cannot-add-enforcement-action']);

    //   cy.get('@routerNavigate').should('have.been.calledWithMatch', ['../enforcement/action/<real-route-here>']);
    // });
    //   },
    // );

    it(
      'AC3,a,b,d, Individual: Account meets conditions to cause info banner update',
      { tags: ['@JIRA-STORY:PO-1780', '@JIRA-STORY:PO-1824', '@JIRA-EPIC:PO-1674', '@JIRA-TEST-KEY:PO-4441', '@R1B'] },
      () => {
        let headerMock = structuredClone(createDefendantHeaderMockWithName('Robert', 'Thomson'));
        headerMock.debtor_type = 'Defendant';
        headerMock.is_youth = true;
        headerMock.account_status_reference.account_status_code = 'L';
        let enforcementMock = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);
        enforcementMock.last_enforcement_action!.enforcement_action.result_id = 'WOC';
        enforcementMock.last_enforcement_action!.enforcement_action.result_title = 'Warrant of Control';
        enforcementMock.next_enforcement_action_data = 'WOC, WOA';
        enforcementMock.enforcement_overview.collection_order!.collection_order_flag = false;
        const accountId = headerMock.defendant_account_party_id;
        interceptAuthenticatedUser();
        interceptUserState(USER_STATE_MOCK_PERMISSION_BU77);
        interceptDefendantHeader(accountId, headerMock, '123');
        interceptEnforcementStatus(accountId, enforcementMock, '123');

        interceptNextPermittedEnforcementActions(['WOC', 'WOA']);
        cy.intercept('GET', '/opal-fines-service/results/WOC', {
          ...FINES_ACC_ENF_ACTION_ADD_RESULT_MOCK,
          result_id: 'WOC',
          result_title: 'Warrant of Control',
        });
        setupAccountEnquiryComponent({
          ...COMPONENT_PROPERTIES,
          accountId,
          globalStoreFactory: () => buildSeededGlobalStore(USER_STATE_MOCK_PERMISSION_BU77),
        });

        cy.wait('@getDefendantHeaderSummary');
        cy.wait('@getEnforcementStatus').its('response.statusCode').should('eq', 200);
        cy.get(ENF.enforcementOverviewList).should('be.visible');
        cy.get(ENF.addEnforcementActionLink).should('exist').click();

        cy.get(ENF_ACTION_SELECT.pageTitle).should('contain.text', 'Add enforcement action');
        cy.get(ENF_ACTION_SELECT.actionDropdown).should('exist');
        cy.get(ENF_ACTION_SELECT.continueButton).should('exist');
        cy.get(ENF_ACTION_SELECT.cancelLink).should('exist');

        cy.get(ENF_ACTION_SELECT.accountInfo).should('contain.text', '177A - Mr Robert THOMSON');
        cy.get(ENF_ACTION_SELECT.informationBannerListItems).should('have.length', 2);
        cy.get(ENF_ACTION_SELECT.informationBannerListItems)
          .eq(0)
          .should('contain.text', 'There is no collection order on this account');
        cy.get(ENF_ACTION_SELECT.informationBannerListItems).eq(1).should('contain.text', 'This is a youth account');

        // AC3e which is not yet implemented. When PO-1782 completes could use this to confirm navigation upon continue.
        // cy.get(ENF_ACTION_SELECT.actionDropdown).click();
        // cy.get(ENF_ACTION_SELECT.actionDropdownOptions).contains('Warrant of Control').click();
        // cy.get(ENF_ACTION_SELECT.continueButton).click();

        // cy.get('@routerNavigate').should('have.been.calledWithMatch', ['details']);
        // cy.get(ENF.tabName).should('contain.text', 'Enforcement');
      },
    );

    it(
      'AC4,a,ai,aii, AC5,a,c Individual: Enforcement actions dropdown confirmation',
      { tags: ['@JIRA-STORY:PO-1780', '@JIRA-STORY:PO-1824', '@JIRA-EPIC:PO-1674', '@JIRA-TEST-KEY:PO-4442', '@R1B'] },
      () => {
        let headerMock = structuredClone(createDefendantHeaderMockWithName('Robert', 'Thomson'));
        headerMock.debtor_type = 'Defendant';
        headerMock.account_status_reference.account_status_code = 'L';
        let enforcementMock = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);
        enforcementMock.last_enforcement_action!.enforcement_action.result_id = 'WOC';
        enforcementMock.last_enforcement_action!.enforcement_action.result_title = 'Warrant of Control';
        enforcementMock.next_enforcement_action_data = 'WOC, WOA';
        enforcementMock.enforcement_overview.collection_order!.collection_order_flag = true;
        const accountId = headerMock.defendant_account_party_id;
        interceptAuthenticatedUser();
        interceptUserState(USER_STATE_MOCK_PERMISSION_BU77);
        interceptDefendantHeader(accountId, headerMock, '123');
        interceptAddDefendantParty(accountId);
        interceptEnforcementStatus(accountId, enforcementMock, '123');

        interceptNextPermittedEnforcementActions(['WOC', 'WOA']);
        interceptCourtsByBU(77);
        interceptEnforcers();

        const warrantOfControlResultMock = structuredClone(FINES_ACC_ENF_ACTION_ADD_RESULT_MOCK);
        warrantOfControlResultMock.result_id = 'WOC';
        warrantOfControlResultMock.result_title = 'Warrant of Control';
        warrantOfControlResultMock.allow_payment_terms = false;

        cy.intercept(
          {
            method: 'GET',
            pathname: '/opal-fines-service/results/WOC',
          },
          {
            statusCode: 200,
            body: warrantOfControlResultMock,
          },
        ).as('getWarrantOfControlResult');

        setupAccountEnquiryComponent({ ...COMPONENT_PROPERTIES, accountId });

        cy.wait('@getEnforcementStatus').its('response.statusCode').should('eq', 200);
        cy.get(ENF.enforcementOverviewList).should('be.visible');

        cy.get(ENF.addEnforcementActionLink).should('exist').click();

        cy.get(ENF_ACTION_SELECT.actionDropdownLabel).should('contain.text', 'Select an enforcement action');
        cy.get(ENF_ACTION_SELECT.actionDropdown).should('have.value', '');
        cy.get(ENF_ACTION_SELECT.actionDropdown).click();
        cy.get(ENF_ACTION_SELECT.actionDropdownOptions)
          .should('contain.text', 'Warrant of Control (WOC)')
          .and('contain.text', 'Warrant of Arrest (WOA)');
        cy.get(ENF_ACTION_SELECT.actionDropdown).type('{esc}');

        cy.get(ENF_ACTION_SELECT.continueButton).click();

        cy.get(ENF_ACTION_SELECT.errorSummaryList).should('contain.text', 'Select an enforcement action');
        cy.get(ENF_ACTION_SELECT.actionDropdownError).should('contain.text', 'Select an enforcement action');

        // AC5c
        cy.get(ENF_ACTION_SELECT.actionDropdown).click();
        cy.get(ENF_ACTION_SELECT.actionDropdownOptions).contains('Warrant of Control').click();
        cy.get(ENF_ACTION_SELECT.continueButton).click();

        cy.wait('@getWarrantOfControlResult');

        cy.get('opal-lib-govuk-heading-with-caption > h1').should('contain.text', 'Warrant of Control');
        cy.get(ENF_ACTION_ADD.reasonInput).should('be.visible');
      },
    );

    it(
      'AC1,1a,2a,2b,2c,3. Individual: displays the employment details denied screen when the selected action requires employment data and Go back returns to select enforcement action',
      { tags: ['@JIRA-STORY:PO-1782', '@JIRA-EPIC:PO-1674', '@R1B'] },
      () => {
        let headerMock = structuredClone(createDefendantHeaderMockWithName('Robert', 'Thomson'));
        headerMock.debtor_type = 'Defendant';
        headerMock.account_status_reference.account_status_code = 'L';
        let enforcementMock = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);
        enforcementMock.last_enforcement_action!.enforcement_action.result_id = 'WOC';
        enforcementMock.last_enforcement_action!.enforcement_action.result_title = 'Warrant of Control';
        enforcementMock.next_enforcement_action_data = EMPLOYMENT_REQUIRED_ACTION.result_id;
        enforcementMock.enforcement_overview.collection_order!.collection_order_flag = true;
        enforcementMock.employer_flag = false;

        const accountId = headerMock.defendant_account_party_id;
        interceptAuthenticatedUser();
        interceptUserState(USER_STATE_MOCK_PERMISSION_BU77);
        interceptDefendantHeader(accountId, headerMock, '123');
        interceptEnforcementStatus(accountId, enforcementMock, '123');
        interceptEmploymentRequiredAction();

        setupAccountEnquiryComponent({ ...COMPONENT_PROPERTIES, accountId });

        cy.wait('@getEnforcementStatus').its('response.statusCode').should('eq', 200);
        cy.get(ENF.enforcementOverviewList).should('be.visible');

        cy.get(ENF.addEnforcementActionLink).should('exist').click();
        cy.get(ENF_ACTION_SELECT.actionDropdown).click();
        cy.get(ENF_ACTION_SELECT.actionDropdownOptions).contains(EMPLOYMENT_REQUIRED_ACTION.result_title).click();
        cy.get(ENF_ACTION_SELECT.continueButton).click();

        cy.get(ENF_ACTION_SELECT.pageTitle).should('contain.text', 'You cannot add this enforcement action');
        cy.get(ENF_ACTION_SELECT.accountInfo).should('contain.text', '177A - Mr Robert THOMSON');
        cy.contains(`${EMPLOYMENT_REQUIRED_ACTION.result_title} (${EMPLOYMENT_REQUIRED_ACTION.result_id})`).should(
          'be.visible',
        );
        cy.contains('The account has missing or incomplete employment details.').should('be.visible');

        cy.contains('Go back').click();
        cy.get(ENF_ACTION_SELECT.pageTitle).should('contain.text', 'Add enforcement action');
        cy.get(ENF_ACTION_SELECT.accountInfo).should('contain.text', '177A - Mr Robert THOMSON');
      },
    );

    it(
      'AC1,1a,2a,2b,2c,3. Parent/Guardian: displays the employment details denied screen when the selected action requires employment data and Go back returns to select enforcement action',
      { tags: ['@JIRA-STORY:PO-1831', '@JIRA-EPIC:PO-1674', '@R1B'] },
      () => {
        let headerMock = structuredClone(createParentGuardianHeaderMockWithName('Pat', 'Taylor'));
        headerMock.account_status_reference.account_status_code = 'L';
        let enforcementMock = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);
        enforcementMock.last_enforcement_action!.enforcement_action.result_id = 'WOC';
        enforcementMock.last_enforcement_action!.enforcement_action.result_title = 'Warrant of Control';
        enforcementMock.next_enforcement_action_data = EMPLOYMENT_REQUIRED_ACTION.result_id;
        enforcementMock.enforcement_overview.collection_order!.collection_order_flag = true;
        enforcementMock.employer_flag = false;

        const accountId = headerMock.defendant_account_party_id;
        interceptAuthenticatedUser();
        interceptUserState(USER_STATE_MOCK_PERMISSION_BU77);
        interceptDefendantHeader(accountId, headerMock, '123');
        interceptEnforcementStatus(accountId, enforcementMock, '123');
        interceptEmploymentRequiredAction();

        setupAccountEnquiryComponent({ ...COMPONENT_PROPERTIES, accountId });

        cy.wait('@getEnforcementStatus').its('response.statusCode').should('eq', 200);
        cy.get(ENF.enforcementOverviewList).should('be.visible');

        cy.get(ENF.addEnforcementActionLink).should('exist').click();
        cy.get(ENF_ACTION_SELECT.actionDropdown).click();
        cy.get(ENF_ACTION_SELECT.actionDropdownOptions).contains(EMPLOYMENT_REQUIRED_ACTION.result_title).click();
        cy.get(ENF_ACTION_SELECT.continueButton).click();

        cy.get(ENF_ACTION_SELECT.pageTitle).should('contain.text', 'You cannot add this enforcement action');
        cy.get(ENF_ACTION_SELECT.accountInfo).should('contain.text', '177A - Mr Pat TAYLOR');
        cy.contains(`${EMPLOYMENT_REQUIRED_ACTION.result_title} (${EMPLOYMENT_REQUIRED_ACTION.result_id})`).should(
          'be.visible',
        );
        cy.contains('The account has missing or incomplete employment details.').should('be.visible');

        cy.contains('Go back').click();
        cy.get(ENF_ACTION_SELECT.pageTitle).should('contain.text', 'Add enforcement action');
        cy.get(ENF_ACTION_SELECT.accountInfo).should('contain.text', '177A - Mr Pat TAYLOR');
      },
    );

    it(
      'AC6,a Individual: Cancel path no warning',
      {
        tags: [
          '@JIRA-STORY:PO-1780',
          '@JIRA-STORY:PO-1782',
          '@JIRA-STORY:PO-1824',
          '@JIRA-EPIC:PO-1674',
          '@JIRA-TEST-KEY:PO-4443',
          '@R1B',
        ],
      },
      () => {
        let headerMock = structuredClone(createDefendantHeaderMockWithName('Robert', 'Thomson'));
        headerMock.debtor_type = 'Defendant';
        headerMock.account_status_reference.account_status_code = 'L';
        let enforcementMock = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);
        enforcementMock.last_enforcement_action!.enforcement_action.result_id = 'WOC';
        enforcementMock.last_enforcement_action!.enforcement_action.result_title = 'Warrant of Control';
        enforcementMock.next_enforcement_action_data = 'WOC, WOA';
        enforcementMock.enforcement_overview.collection_order!.collection_order_flag = true;
        const accountId = headerMock.defendant_account_party_id;
        interceptAuthenticatedUser();
        interceptUserState(USER_STATE_MOCK_PERMISSION_BU77);
        interceptDefendantHeader(accountId, headerMock, '123');
        interceptEnforcementStatus(accountId, enforcementMock, '123');

        interceptNextPermittedEnforcementActions(['WOC', 'WOA']);
        setupAccountEnquiryComponent({ ...COMPONENT_PROPERTIES, accountId });

        cy.wait('@getEnforcementStatus').its('response.statusCode').should('eq', 200);
        cy.get(ENF.enforcementOverviewList).should('be.visible');

        cy.get(ENF.addEnforcementActionLink).should('exist').click();
        cy.get(ENF_ACTION_SELECT.pageTitle).should('contain.text', 'Add enforcement action');

        cy.get(ENF_ACTION_SELECT.cancelLink).click();
        cy.get('@routerNavigate').should('have.been.calledWithMatch', ['details']);
        cy.get(ENF.enforcementOverviewList).should('be.visible');
        cy.get(ENF.enforcementActionValue).should('contain.text', 'WOC');
        cy.get(ENF.tabName).should('contain.text', 'Enforcement');
      },
    );

    it(
      'AC6,b. Individual: Cancel path/warning',
      {
        tags: [
          '@JIRA-STORY:PO-1780',
          '@JIRA-STORY:PO-1782',
          '@JIRA-STORY:PO-1824',
          '@JIRA-EPIC:PO-1674',
          '@JIRA-TEST-KEY:PO-4444',
          '@R1B',
        ],
      },
      () => {
        let headerMock = structuredClone(createDefendantHeaderMockWithName('Robert', 'Thomson'));
        headerMock.debtor_type = 'Defendant';
        headerMock.account_status_reference.account_status_code = 'L';
        let enforcementMock = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);
        enforcementMock.last_enforcement_action!.enforcement_action.result_id = 'WOC';
        enforcementMock.last_enforcement_action!.enforcement_action.result_title = 'Warrant of Control';
        enforcementMock.next_enforcement_action_data = 'WOC, WOA';
        enforcementMock.enforcement_overview.collection_order!.collection_order_flag = true;
        const accountId = headerMock.defendant_account_party_id;
        interceptAuthenticatedUser();
        interceptUserState(USER_STATE_MOCK_PERMISSION_BU77);
        interceptDefendantHeader(accountId, headerMock, '123');
        interceptEnforcementStatus(accountId, enforcementMock, '123');

        interceptNextPermittedEnforcementActions(['WOC', 'WOA']);
        setupAccountEnquiryComponent({ ...COMPONENT_PROPERTIES, accountId });

        cy.wait('@getEnforcementStatus').its('response.statusCode').should('eq', 200);
        cy.get(ENF.enforcementOverviewList).should('be.visible');

        cy.get(ENF.addEnforcementActionLink).should('exist').click();
        cy.get(ENF_ACTION_SELECT.pageTitle).should('contain.text', 'Add enforcement action');

        cy.get(ENF_ACTION_SELECT.actionDropdown).click();
        cy.get(ENF_ACTION_SELECT.actionDropdownOptions).contains('Warrant of Control').click();

        cy.window().then((win) => {
          cy.stub(win, 'confirm')
            .callsFake((message: string) => {
              expect(message.replace(/\s+/g, ' ')).to.equal(UNSAVED_CHANGES_WARNING);
              return false;
            })
            .as('confirmDismiss');
        });

        cy.get(ENF_ACTION_SELECT.cancelLink).click();
        cy.get('@confirmDismiss').should('have.been.calledOnce');

        cy.get(ENF_ACTION_SELECT.pageTitle).should('contain.text', 'Add enforcement action');
      },
    );

    it(
      'AC2b, 3c. Company: navigates to the select enforcement action screen and displays the form incl details',
      { tags: ['@JIRA-STORY:PO-1834', '@JIRA-EPIC:PO-1674', '@JIRA-TEST-KEY:PO-4445', '@R1B'] },
      () => {
        let headerMock = structuredClone(DEFENDANT_HEADER_ORG_MOCK);
        headerMock.debtor_type = 'Defendant';
        headerMock.account_status_reference.account_status_code = 'L';
        let enforcementMock = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);
        enforcementMock.last_enforcement_action!.enforcement_action.result_id = 'WOC';
        enforcementMock.last_enforcement_action!.enforcement_action.result_title = 'Warrant of Control';
        enforcementMock.next_enforcement_action_data = 'WOC';
        const accountId = headerMock.defendant_account_party_id;
        interceptAuthenticatedUser();
        interceptUserState(USER_STATE_MOCK_PERMISSION_BU77);
        interceptDefendantHeader(accountId, headerMock, '123');
        interceptEnforcementStatus(accountId, enforcementMock, '123');

        interceptNextPermittedEnforcementActions(['WOC']);
        setupAccountEnquiryComponent({ ...COMPONENT_PROPERTIES, accountId });

        cy.wait('@getEnforcementStatus').its('response.statusCode').should('eq', 200);
        cy.get(ENF.enforcementOverviewList).should('be.visible');

        cy.get(ENF.addEnforcementActionLink).should('exist').click();

        cy.get(ENF_ACTION_SELECT.pageTitle).should('contain.text', 'Add enforcement action');
        cy.get(ENF_ACTION_SELECT.actionDropdown).should('exist');
        cy.get(ENF_ACTION_SELECT.informationBanner).should('contain.text', 'This is a company account');
        cy.get(ENF_ACTION_SELECT.accountInfo).should('contain.text', '177A - Sainsco');
      },
    );

    it(
      'AC1,1a,2a,2b,2c,3. Company: displays the employment details denied screen when the selected action requires employment data and Go back returns to select enforcement action',
      { tags: ['@JIRA-STORY:PO-1841', '@JIRA-EPIC:PO-1674', '@R1B'] },
      () => {
        let headerMock = structuredClone(DEFENDANT_HEADER_ORG_MOCK);
        headerMock.debtor_type = 'Defendant';
        headerMock.account_status_reference.account_status_code = 'L';
        let enforcementMock = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);
        enforcementMock.last_enforcement_action!.enforcement_action.result_id = 'WOC';
        enforcementMock.last_enforcement_action!.enforcement_action.result_title = 'Warrant of Control';
        enforcementMock.next_enforcement_action_data = EMPLOYMENT_REQUIRED_ACTION.result_id;
        enforcementMock.enforcement_overview.collection_order!.collection_order_flag = true;
        enforcementMock.employer_flag = false;

        const accountId = headerMock.defendant_account_party_id;
        interceptAuthenticatedUser();
        interceptUserState(USER_STATE_MOCK_PERMISSION_BU77);
        interceptDefendantHeader(accountId, headerMock, '123');
        interceptEnforcementStatus(accountId, enforcementMock, '123');
        interceptEmploymentRequiredAction();

        setupAccountEnquiryComponent({ ...COMPONENT_PROPERTIES, accountId });

        cy.wait('@getEnforcementStatus').its('response.statusCode').should('eq', 200);
        cy.get(ENF.enforcementOverviewList).should('be.visible');

        cy.get(ENF.addEnforcementActionLink).should('exist').click();
        cy.get(ENF_ACTION_SELECT.actionDropdown).click();
        cy.get(ENF_ACTION_SELECT.actionDropdownOptions).contains(EMPLOYMENT_REQUIRED_ACTION.result_title).click();
        cy.get(ENF_ACTION_SELECT.continueButton).click();

        cy.get(ENF_ACTION_SELECT.pageTitle).should('contain.text', 'You cannot add this enforcement action');
        cy.get(ENF_ACTION_SELECT.accountInfo).should('contain.text', '177A - Sainsco');
        cy.contains(`${EMPLOYMENT_REQUIRED_ACTION.result_title} (${EMPLOYMENT_REQUIRED_ACTION.result_id})`).should(
          'be.visible',
        );
        cy.contains('The account has missing or incomplete employment details.').should('be.visible');

        cy.contains('Go back').click();
        cy.get(ENF_ACTION_SELECT.pageTitle).should('contain.text', 'Add enforcement action');
        cy.get(ENF_ACTION_SELECT.accountInfo).should('contain.text', '177A - Sainsco');
      },
    );

    FINES_ACC_RESTRICTED_ACCOUNT_STATUS_CODES.forEach((code) => {
      it(
        `AC1: Company: Add enforcement action is hidden for restricted account status ${code}`,
        { tags: ['@JIRA-STORY:PO-5754', '@JIRA-EPIC:PO-978', '@R1B'] },
        () => {
          let headerMock = structuredClone(DEFENDANT_HEADER_ORG_MOCK);

          headerMock.debtor_type = 'company';

          headerMock.account_status_reference.account_status_code = code;

          const enforcementMock = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);

          enforcementMock.last_enforcement_action!.enforcement_action.result_id = 'NOENF';

          enforcementMock.next_enforcement_action_data = null;

          const accountId = headerMock.defendant_account_party_id;

          interceptAuthenticatedUser();
          interceptUserState(USER_STATE_MOCK_PERMISSION_BU77);
          interceptDefendantHeader(accountId, headerMock, '123');
          interceptEnforcementStatus(accountId, enforcementMock, '123');

          setupAccountEnquiryComponent({
            ...COMPONENT_PROPERTIES,
            accountId,
          });

          cy.wait('@getEnforcementStatus').its('response.statusCode').should('eq', 200);
          cy.get(ENF.enforcementOverviewList).should('be.visible');

          cy.get(ENF.tabName).should('be.visible').and('contain.text', 'Enforcement');
          cy.get(ENF.addEnforcementActionLink).should('not.exist');
        },
      );
    });

    it(
      'Negative test: NOENF shows remove hold error screen for company',
      { tags: ['@JIRA-STORY:PO-1835', '@R1B'] },
      () => {
        let headerMock = structuredClone(DEFENDANT_HEADER_ORG_MOCK);

        headerMock.debtor_type = 'company';

        const enforcementMock = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);

        enforcementMock.last_enforcement_action!.enforcement_action.result_id = 'NOENF';

        enforcementMock.next_enforcement_action_data = null;

        const accountId = headerMock.defendant_account_party_id;

        mountNavigableEnforcementTab(accountId, headerMock, enforcementMock);

        cy.get(ENF.enforcementOverviewList).should('be.visible');

        cy.get(ENF.addEnforcementActionLink).click();

        cy.contains('You must first remove the enforcement hold on the account.').should('be.visible');

        cy.contains('177A - Sainsco').should('be.visible');

        cy.contains('Go back').click();
        cy.get(ENF.enforcementOverviewList).should('be.visible');
        cy.get(ENF.enforcementActionValue).should('contain.text', 'NOENF');
      },
    );

    it(
      'Negative test: No next permitted actions shows error screen for company',
      { tags: ['@JIRA-STORY:PO-1835', '@R1B'] },
      () => {
        let headerMock = structuredClone(DEFENDANT_HEADER_ORG_MOCK);

        headerMock.debtor_type = 'company';

        const enforcementMock = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);

        enforcementMock.last_enforcement_action!.enforcement_action.result_id = 'ENFHOLD';

        enforcementMock.last_enforcement_action!.enforcement_action.result_title = 'Enforcement on hold';

        enforcementMock.next_enforcement_action_data = null;

        const accountId = headerMock.defendant_account_party_id;

        mountNavigableEnforcementTab(accountId, headerMock, enforcementMock);

        cy.get(ENF.enforcementOverviewList).should('be.visible');

        cy.get(ENF.addEnforcementActionLink).click();

        cy.contains('You cannot add an enforcement action to an account that has a last enforcement action of:').should(
          'be.visible',
        );

        cy.contains('Enforcement on hold (ENFHOLD)').should('be.visible');

        cy.contains('177A - Sainsco').should('be.visible');

        cy.contains('Go back').click();
        cy.get(ENF.enforcementOverviewList).should('be.visible');
        cy.get(ENF.enforcementActionValue).should('contain.text', 'ENFHOLD');
      },
    );

    it(
      'AC1, AC1a. Selected enforcement action continues to the add enforcement action details screen',
      { tags: ['@JIRA-STORY:PO-1782', '@JIRA-EPIC:PO-2630', '@R1B'] },
      () => {
        let headerMock = structuredClone(createDefendantHeaderMockWithName('Robert', 'Thomson'));
        headerMock.debtor_type = 'Defendant';
        headerMock.account_status_reference.account_status_code = 'L';

        let enforcementMock = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);
        enforcementMock.last_enforcement_action!.enforcement_action.result_id = 'COLLO';
        enforcementMock.last_enforcement_action!.enforcement_action.result_title = 'Collection order';
        enforcementMock.next_enforcement_action_data = 'COLLO';

        const accountId = headerMock.defendant_account_party_id;

        cy.intercept(
          {
            method: 'GET',
            pathname: '/opal-fines-service/results/COLLO',
          },
          {
            statusCode: 200,
            body: FINES_ACC_ENF_ACTION_ADD_RESULT_MOCK,
          },
        ).as('getCollectionOrderResult');

        mountNavigableEnforcementTab(accountId, headerMock, enforcementMock, {
          count: 1,
          refData: OPAL_FINES_NEXT_PERMITTED_ENFORCEMENT_ACTIONS_MOCK.refData.filter(
            (result) => result.result_id === 'COLLO',
          ),
        });

        cy.get(ENF.addEnforcementActionLink).should('exist').click();

        cy.get(ENF_ACTION_SELECT.actionDropdown).click();
        cy.get(ENF_ACTION_SELECT.actionDropdownOptions).contains('Collection order').click();
        cy.get(ENF_ACTION_SELECT.continueButton).click();

        cy.wait('@getCollectionOrderResult');

        cy.get(ENF_ACTION_SELECT.pageTitle).should('contain.text', 'Collection order');
        cy.get(ENF_ACTION_SELECT.accountInfo).should('contain.text', '177A - Mr Robert THOMSON');
        cy.get(ENF_ACTION_ADD.reasonInput).should('be.visible');
        cy.get(ENF_ACTION_ADD.addEnforcementActionButton).should('be.visible');
      },
    );

    it(
      'AC2a, AC2b. Add enforcement action details screen shows the correct title and account identifier',
      { tags: ['@JIRA-STORY:PO-1782', '@JIRA-EPIC:PO-2630', '@R1B'] },
      () => {
        let headerMock = structuredClone(createDefendantHeaderMockWithName('Robert', 'Thomson'));
        headerMock.debtor_type = 'Defendant';
        headerMock.account_status_reference.account_status_code = 'L';

        let enforcementMock = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);
        enforcementMock.last_enforcement_action!.enforcement_action.result_id = 'COLLO';
        enforcementMock.last_enforcement_action!.enforcement_action.result_title = 'Collection order';
        enforcementMock.next_enforcement_action_data = 'COLLO';

        const accountId = headerMock.defendant_account_party_id;

        interceptAuthenticatedUser();
        interceptUserState(USER_STATE_MOCK_PERMISSION_BU77);
        interceptDefendantHeader(accountId, headerMock, '123');
        interceptEnforcementStatus(accountId, enforcementMock, '123');
        interceptEnforcers();

        cy.intercept(
          {
            method: 'GET',
            pathname: '/opal-fines-service/results/COLLO',
          },
          {
            statusCode: 200,
            body: FINES_ACC_ENF_ACTION_ADD_RESULT_MOCK,
          },
        ).as('getCollectionOrderResult');

        setupAddEnforcementActionDetailsRoute(
          accountId,
          `/fines/account/defendant/${accountId}/enforcement/action/add?resultId=COLLO`,
        );

        cy.wait('@getCollectionOrderResult');

        cy.get(ENF_ACTION_ADD.pageTitle).should('contain.text', 'Collection order (COLLO)');
        cy.get(ENF_ACTION_ADD.accountInfo).should('contain.text', '177A - Mr Robert THOMSON');
      },
    );

    it(
      'AC2a, AC2b. Company add enforcement action details screen shows the correct title and account identifier',
      { tags: ['@JIRA-STORY:PO-1782', '@JIRA-EPIC:PO-2630', '@R1B'] },
      () => {
        let headerMock = structuredClone(DEFENDANT_HEADER_ORG_MOCK);
        headerMock.debtor_type = 'company';
        headerMock.account_status_reference.account_status_code = 'L';

        let enforcementMock = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);
        enforcementMock.last_enforcement_action!.enforcement_action.result_id = 'COLLO';
        enforcementMock.last_enforcement_action!.enforcement_action.result_title = 'Collection order';
        enforcementMock.next_enforcement_action_data = 'COLLO';

        const accountId = headerMock.defendant_account_party_id;

        interceptAuthenticatedUser();
        interceptUserState(USER_STATE_MOCK_PERMISSION_BU77);
        interceptDefendantHeader(accountId, headerMock, '123');
        interceptEnforcementStatus(accountId, enforcementMock, '123');
        interceptEnforcers();

        cy.intercept(
          {
            method: 'GET',
            pathname: '/opal-fines-service/results/COLLO',
          },
          {
            statusCode: 200,
            body: FINES_ACC_ENF_ACTION_ADD_RESULT_MOCK,
          },
        ).as('getCollectionOrderResult');

        setupAddEnforcementActionDetailsRoute(
          accountId,
          `/fines/account/defendant/${accountId}/enforcement/action/add?resultId=COLLO`,
        );

        cy.wait('@getCollectionOrderResult');

        cy.get(ENF_ACTION_ADD.pageTitle).should('contain.text', 'Collection order (COLLO)');
        cy.get(ENF_ACTION_ADD.accountInfo).should('contain.text', '177A - Sainsco');
      },
    );

    it(
      'AC2d, AC2di. COLLO add enforcement action details screen displays payment terms section and days in default fields',
      { tags: ['@JIRA-STORY:PO-1782', '@JIRA-EPIC:PO-2630', '@R1B'] },
      () => {
        setupCollectionOrderDetails();

        cy.contains(
          ENF_ACTION_ADD.changeExistingPaymentTermsLegend,
          'Do you want to change the existing payment terms?',
        ).should('be.visible');

        cy.get(ENF_ACTION_ADD.changeExistingPaymentTermsYesRadio).check({ force: true });

        cy.contains(ENF_ACTION_ADD.selectPaymentTermsLegend, 'Select payment terms').should('be.visible');
        cy.contains(ENF_ACTION_ADD.daysInDefaultLabel, 'Days in default').should('be.visible');
        cy.contains(ENF_ACTION_ADD.dateDaysInDefaultImposedLabel, 'Date days in default were last imposed').should(
          'be.visible',
        );
        cy.get(ENF_ACTION_ADD.daysInDefaultInput).should('exist');
      },
    );

    const instalmentPaymentTerms = ['instalmentsOnly', 'lumpSumPlusInstalments'] as const;

    instalmentPaymentTerms.forEach((paymentTerm, index) => {
      it(
        `AC1. shows the selected Collection Order frequency for ${FINES_PAYMENT_TERMS_OPTIONS[paymentTerm]}`,
        { tags: ['@JIRA-DEFECT:PO-11814', '@JIRA-EPIC:PO-11478', '@R1B'] },
        () => {
          setupCollectionOrderDetails();
          cy.get(ENF_ACTION_ADD.changeExistingPaymentTermsYesRadio).check({ force: true });
          cy.get(ENF_ACTION_ADD.paymentTermsOptionLabel(paymentTerm)).click();

          Object.keys(FINES_PAYMENT_TERMS_FREQUENCY_OPTIONS).forEach((frequency) => {
            const radioId = ENF_ACTION_ADD.frequencyRadioId(paymentTerm, frequency);
            const radioLabel = `label[for="${radioId}"]`;
            cy.get(radioLabel).click();
            cy.get(`#${radioId}`).should('be.checked').and('be.focused');
            cy.get(radioLabel).should(($label) => {
              const window = $label[0].ownerDocument.defaultView!;
              expect(window.getComputedStyle($label[0], '::after').opacity, 'filled centre dot').to.equal('1');
            });
          });

          cy.press(Cypress.Keyboard.Keys.UP);
          cy.get(`#${ENF_ACTION_ADD.frequencyRadioId(paymentTerm, 'F')}`)
            .should('be.checked')
            .and('be.focused');

          const otherPaymentTerm = instalmentPaymentTerms[1 - index];
          cy.get(ENF_ACTION_ADD.paymentTermsOptionLabel(otherPaymentTerm)).click();
          const carriedFrequencyId = ENF_ACTION_ADD.frequencyRadioId(otherPaymentTerm, 'F');
          cy.get(`label[for="${carriedFrequencyId}"]`).should('be.visible');
          cy.get(`#${carriedFrequencyId}`).should('be.checked');
        },
      );
    });

    it(
      'AC2, AC3, AC5. mounts only the active Collection Order fields and preserves the instalment values when switching',
      { tags: ['@JIRA-DEFECT:PO-12668', '@JIRA-EPIC:PO-11478', '@R1B'] },
      () => {
        setupCollectionOrderDetails();
        cy.get(ENF_ACTION_ADD.changeExistingPaymentTermsYesRadio).check({ force: true });
        cy.get(ENF_ACTION_ADD.paymentTermsOptionLabel('instalmentsOnly')).click();

        cy.get(ENF_ACTION_ADD.lumpSumInput).should('not.exist');
        cy.get(ENF_ACTION_ADD.payByDateInput).should('not.be.visible');
        cy.get(`#${ENF_ACTION_ADD.frequencyRadioId('lumpSumPlusInstalments', 'W')}`).should('not.exist');
        cy.get(ENF_ACTION_ADD.paymentTermsSection)
          .find('[id]')
          .should(($elements) => {
            const ids = $elements.toArray().map((element) => element.id);
            expect(ids, 'payment terms IDs').to.have.members([...new Set(ids)]);
          });

        cy.get(ENF_ACTION_ADD.instalmentAmountInput)
          .closest('fieldset')
          .as('instalmentGroup', { type: 'static' })
          .children('legend')
          .should(($legend) => expect($legend.text().trim()).to.equal('Instalments only'));
        cy.get('@instalmentGroup')
          .invoke('attr', 'id')
          .then((groupId) => {
            cy.get(ENF_ACTION_ADD.paymentTermsSection)
              .find<HTMLInputElement>(`input[type="radio"][aria-controls="${groupId}"]`)
              .should(($radios) => {
                expect($radios.toArray().map((radio) => radio.value)).to.have.members([
                  'instalmentsOnly',
                  'lumpSumPlusInstalments',
                ]);
              });
          });

        cy.get(ENF_ACTION_ADD.instalmentAmountInput).type('10.00');
        cy.get(ENF_ACTION_ADD.instalmentStartDateInput).as('originalStartDate', { type: 'static' });
        cy.get(ENF_ACTION_ADD.payByDateInput).as('originalPayByDate', { type: 'static' });
        cy.get(ENF_ACTION_ADD.instalmentStartDateInput).type('14/06/2030').blur();
        cy.get(`label[for="${ENF_ACTION_ADD.frequencyRadioId('instalmentsOnly', 'W')}"]`).click();

        cy.get(ENF_ACTION_ADD.paymentTermsOptionLabel('lumpSumPlusInstalments')).click();
        cy.get('@instalmentGroup')
          .children('legend')
          .should(($legend) => expect($legend.text().trim()).to.equal('Lump sum plus instalments'));
        cy.get(ENF_ACTION_ADD.lumpSumInput).should('be.visible');
        cy.get(ENF_ACTION_ADD.payByDateInput).should('not.be.visible');
        cy.get(`#${ENF_ACTION_ADD.frequencyRadioId('instalmentsOnly', 'W')}`).should('not.exist');
        cy.get(ENF_ACTION_ADD.paymentTermsSection)
          .find('[id]')
          .should(($elements) => {
            const ids = $elements.toArray().map((element) => element.id);
            expect(ids, 'payment terms IDs').to.have.members([...new Set(ids)]);
          });

        cy.get(ENF_ACTION_ADD.instalmentAmountInput).should('have.value', '10.00');
        cy.get(ENF_ACTION_ADD.instalmentStartDateInput).should('have.value', '14/06/2030');
        cy.get(`#${ENF_ACTION_ADD.frequencyRadioId('lumpSumPlusInstalments', 'W')}`).should('be.checked');

        cy.get(ENF_ACTION_ADD.paymentTermsOptionLabel('payInFull')).click();
        cy.get(ENF_ACTION_ADD.payByDateInput).should('be.visible');
        cy.get(ENF_ACTION_ADD.lumpSumInput).should('not.exist');
        cy.get(ENF_ACTION_ADD.instalmentAmountInput).should('not.exist');
        cy.get(ENF_ACTION_ADD.instalmentStartDateInput).should('not.be.visible');
        cy.contains('legend', 'Frequency').should('not.exist');
        cy.get('@originalPayByDate').should('be.visible');
        cy.get(ENF_ACTION_ADD.paymentTermsOptionLabel('instalmentsOnly')).click();
        cy.get('@originalStartDate').should('be.visible').and('have.value', '14/06/2030');
        cy.get('@originalPayByDate').should('not.be.visible');
      },
    );

    it(
      'AC2. clears the calendar announcement when Collection Order payment terms are cleared',
      { tags: ['@JIRA-DEFECT:PO-12668', '@JIRA-EPIC:PO-11478', '@R1B'] },
      () => {
        setupCollectionOrderDetails();
        cy.get(ENF_ACTION_ADD.changeExistingPaymentTermsNoRadio).check({ force: true });
        cy.get(ENF_ACTION_ADD.payByDateInput).should('not.exist');
        cy.get(ENF_ACTION_ADD.instalmentStartDateInput).should('not.exist');
        cy.get(ENF_ACTION_ADD.dateDaysInDefaultImposedInput).should('not.exist');

        cy.get(ENF_ACTION_ADD.changeExistingPaymentTermsYesRadio).check({ force: true });
        cy.get(ENF_ACTION_ADD.paymentTermsOptionLabel('payInFull')).click();
        cy.get(ENF_ACTION_ADD.payByDateInput).closest('opal-lib-moj-date-picker').as('payByPicker', { type: 'static' });
        cy.get('@payByPicker').find(ENF_ACTION_ADD.hearingDateToggle).click();
        cy.get('@payByPicker').find('.moj-datepicker__calendar button[tabindex="0"]').click();
        cy.get(ENF_ACTION_ADD.payByDateInput).should('not.have.value', '');
        cy.get('@payByPicker').find(ENF_ACTION_ADD.hearingDateToggle).should('contain.text', 'Selected date is');

        cy.get(ENF_ACTION_ADD.changeExistingPaymentTermsNoRadio).check({ force: true });
        cy.get(ENF_ACTION_ADD.changeExistingPaymentTermsYesRadio).check({ force: true });
        cy.get(ENF_ACTION_ADD.paymentTermsOptionLabel('payInFull')).click();

        cy.get(ENF_ACTION_ADD.payByDateInput).should('have.value', '');
        cy.get('@payByPicker')
          .find(ENF_ACTION_ADD.hearingDateToggle)
          .should('be.visible')
          .find('.govuk-visually-hidden')
          .should('have.text', 'Choose date');
      },
    );

    it(
      'AC2. resets the days-in-default calculator when Collection Order payment terms are cleared',
      { tags: ['@JIRA-DEFECT:PO-12668', '@JIRA-EPIC:PO-11478', '@R1B'] },
      () => {
        setupCollectionOrderDetails();
        cy.get(ENF_ACTION_ADD.changeExistingPaymentTermsYesRadio).check({ force: true });
        cy.get(ENF_ACTION_ADD.dateDaysInDefaultImposedInput).as('imposedDate', { type: 'static' });
        cy.get('@imposedDate').type('14/06/2030').blur();
        cy.get(ENF_ACTION_ADD.daysInDefaultCalculator).find('summary').click();
        cy.get(ENF_ACTION_ADD.daysInDefaultCalculator).find(ENF_ACTION_ADD.daysInDefaultCalculatorWeeks).type('2');
        cy.get(ENF_ACTION_ADD.daysInDefaultCalculator).contains('14 days').should('be.visible');

        cy.get(ENF_ACTION_ADD.changeExistingPaymentTermsNoRadio).check({ force: true });
        cy.get(ENF_ACTION_ADD.changeExistingPaymentTermsYesRadio).check({ force: true });

        cy.get('@imposedDate').should('be.visible').and('have.value', '');
        cy.get(ENF_ACTION_ADD.daysInDefaultCalculator)
          .find(ENF_ACTION_ADD.daysInDefaultCalculatorWeeks)
          .should('have.value', '');

        cy.get('@imposedDate').type('15/06/2030').blur();
        cy.get(ENF_ACTION_ADD.daysInDefaultCalculator).find('summary').click();
        cy.get(ENF_ACTION_ADD.daysInDefaultCalculator).contains('Total time in days').should('not.exist');
        cy.get(ENF_ACTION_ADD.daysInDefaultCalculator).find(ENF_ACTION_ADD.daysInDefaultCalculatorWeeks).type('1');
        cy.get(ENF_ACTION_ADD.daysInDefaultCalculator).contains('7 days').should('be.visible');
      },
    );

    it(
      'AC4. sends the selected weekly payment terms when adding a Collection Order',
      { tags: ['@JIRA-DEFECT:PO-12668', '@JIRA-EPIC:PO-11478', '@R1B'] },
      () => {
        const accountId = setupCollectionOrderDetails();
        cy.intercept(
          { method: 'POST', pathname: `/opal-fines-service/defendant-accounts/${accountId}/enforcements` },
          { statusCode: 200, body: {} },
        ).as('saveCollectionOrder');

        cy.get(ENF_ACTION_ADD.reasonInput).type('Collection order with revised terms');
        cy.get(ENF_ACTION_ADD.changeExistingPaymentTermsYesRadio).check({ force: true });
        cy.get(ENF_ACTION_ADD.paymentTermsOptionLabel('instalmentsOnly')).click();
        cy.get(ENF_ACTION_ADD.instalmentAmountInput).type('10.00');
        cy.get(`label[for="${ENF_ACTION_ADD.frequencyRadioId('instalmentsOnly', 'W')}"]`).click();
        cy.get(ENF_ACTION_ADD.instalmentStartDateInput).type('14/06/2030').blur();
        cy.get(ENF_ACTION_ADD.addEnforcementActionButton).click();

        cy.wait('@saveCollectionOrder')
          .its('request.body')
          .should((body) => {
            expect(body.result_id).to.equal('COLLO');
            expect(body.payment_terms).to.deep.include({
              effective_date: '2030-06-14',
              instalment_amount: 10,
              instalment_period: { instalment_period_code: 'W', instalment_period_display_name: 'Weekly' },
              lump_sum_amount: null,
            });
            expect(body.payment_terms.payment_terms_type.payment_terms_type_code).to.equal('I');
          });
      },
    );

    it(
      'AC2c. Add enforcement action details screen renders hint text, menu option copy and required versus optional behaviour from result parameters',
      { tags: ['@JIRA-STORY:PO-1782', '@JIRA-EPIC:PO-2630', '@R1B'] },
      () => {
        let headerMock = structuredClone(createDefendantHeaderMockWithName('Robert', 'Thomson'));
        headerMock.debtor_type = 'Defendant';
        headerMock.account_status_reference.account_status_code = 'L';

        let enforcementMock = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);
        enforcementMock.last_enforcement_action!.enforcement_action.result_id = 'COLLO';
        enforcementMock.last_enforcement_action!.enforcement_action.result_title = 'Collection order';
        enforcementMock.next_enforcement_action_data = 'COLLO';

        const accountId = headerMock.defendant_account_party_id;

        interceptAuthenticatedUser();
        interceptUserState(USER_STATE_MOCK_PERMISSION_BU77);
        interceptDefendantHeader(accountId, headerMock, '123');
        interceptEnforcementStatus(accountId, enforcementMock, '123');
        interceptEnforcers();

        interceptAllFieldTypesResult();

        setupAddEnforcementActionDetailsRoute(
          accountId,
          `/fines/account/defendant/${accountId}/enforcement/action/add?resultId=COLLO`,
        );

        cy.wait('@getAllFieldTypesCollectionOrderResult')
          .its('request.query')
          .should('not.have.property', 'include_welsh');
        cy.get(ENF_ACTION_ADD.reasonWelshInput).should('not.exist');

        cy.contains('For example, account referred for enforcement').should('be.visible');
        cy.contains('For example, 31/01/2023').should('be.visible');
        cy.contains('legend', 'Collection type').should('be.visible');
        cy.contains('label', 'Standard').should('be.visible');
        cy.contains('label', 'Fast track').should('be.visible');
        cy.contains('legend', 'Select how it will be served').should('be.visible');
        cy.contains('label', 'Consecutive').should('be.visible');
        cy.contains('label', 'Concurrent').should('be.visible');

        cy.get(ENF_ACTION_ADD.addEnforcementActionButton).click();

        cy.get(ENF_ACTION_ADD.errorSummary).should('contain.text', 'Enter a/an Reason');
        cy.get(ENF_ACTION_ADD.errorSummary).should('contain.text', 'Enter a/an Days in custody');
        cy.get(ENF_ACTION_ADD.errorSummary).should('contain.text', 'Enter a/an Normal deduction rate');
        cy.get(ENF_ACTION_ADD.errorSummary).should('contain.text', 'Select a/an Collection type');
        cy.get(ENF_ACTION_ADD.errorSummary).should('not.contain.text', 'Hearing date');
        cy.get(ENF_ACTION_ADD.errorSummary).should('not.contain.text', 'Basis of committal');
      },
    );

    it(
      'AC3, AC3a, AC3ai. Welsh document preference displays accessible Welsh fields for all control types',
      { tags: ['@JIRA-STORY:PO-11609', '@JIRA-STORY:PO-1782', '@JIRA-EPIC:PO-2630', '@R1B'] },
      () => {
        let headerMock = structuredClone(createDefendantHeaderMockWithName('Robert', 'Thomson'));
        headerMock.debtor_type = 'Defendant';
        headerMock.account_status_reference.account_status_code = 'L';

        let enforcementMock = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);
        enforcementMock.last_enforcement_action!.enforcement_action.result_id = 'COLLO';
        enforcementMock.last_enforcement_action!.enforcement_action.result_title = 'Collection order';
        enforcementMock.next_enforcement_action_data = 'COLLO';

        const accountId = headerMock.defendant_account_party_id;

        interceptAuthenticatedUser();
        interceptUserState(USER_STATE_MOCK_PERMISSION_BU77);
        interceptDefendantHeader(accountId, headerMock, '123');
        interceptEnforcementStatus(accountId, enforcementMock, '123');
        interceptEnforcers();

        interceptAllFieldTypesResult();

        setupAddEnforcementActionDetailsRoute(
          accountId,
          `/fines/account/defendant/${accountId}/enforcement/action/add?resultId=COLLO`,
          USER_STATE_MOCK_PERMISSION_BU77,
          { welsh_speaking: 'N' },
          'CY',
        );

        cy.wait('@getDefendantDetails');
        cy.wait('@getAllFieldTypesCollectionOrderResult')
          .its('request.query')
          .should('have.property', 'include_welsh', 'true');

        cy.get(ENF_ACTION_ADD.reasonLabel).should('contain.text', 'Reason');
        cy.get(ENF_ACTION_ADD.reasonWelshLabel).should('contain.text', 'Reason - Welsh version');
        cy.get(ENF_ACTION_ADD.reasonWelshHint).should('contain.text', 'Provide a Welsh version for the defendant');

        cy.get(ENF_ACTION_ADD.basisOfCommittalWelshLabel).should('contain.text', 'Basis of committal - Welsh version');
        cy.get(ENF_ACTION_ADD.basisOfCommittalWelshHint).should(
          'contain.text',
          'Provide a Welsh version for the defendant',
        );

        [
          ENF_ACTION_ADD.reasonWelshInput,
          ENF_ACTION_ADD.basisOfCommittalWelshInput,
          ENF_ACTION_ADD.welshDateInput,
          ENF_ACTION_ADD.welshIntegerInput,
          ENF_ACTION_ADD.welshDecimalInput,
          ENF_ACTION_ADD.welshRadioGroup,
          ENF_ACTION_ADD.welshCheckboxGroup,
          ENF_ACTION_ADD.welshEnforcerAutocomplete,
        ].forEach((selector) => cy.get(selector).should('have.length', 1).and('be.visible'));
        cy.get(ENF_ACTION_ADD.welshDecimalInput)
          .should('have.attr', 'aria-describedby')
          .and('contain', 'fines-acc-enf-action-add_cy_normaldeductionrate-hint');

        cy.get(ENF_ACTION_ADD.reasonInput).focus();
        cy.press(Cypress.Keyboard.Keys.TAB);
        cy.focused().should('match', ENF_ACTION_ADD.reasonWelshInput);

        cy.injectAxe({ axeCorePath: 'node_modules/axe-core/axe.min.js' });
        cy.checkA11y('app-fines-acc-enf-action-add', { includedImpacts: ['critical', 'serious', 'moderate'] });

        cy.get(ENF_ACTION_ADD.addEnforcementActionButton).click();
        cy.focused().should('match', ENF_ACTION_ADD.errorSummary);
        cy.checkA11y('app-fines-acc-enf-action-add', { includedImpacts: ['critical', 'serious', 'moderate'] });
        cy.contains(`${ENF_ACTION_ADD.errorSummary} a`, 'Enter a/an Reason - Welsh version').click();
        cy.focused().should('match', ENF_ACTION_ADD.reasonWelshInput);
      },
    );

    it(
      'uses the current account preference after the state guard redirects to account details',
      { tags: ['@JIRA-STORY:PO-11609', '@JIRA-EPIC:PO-2630', '@R1B'] },
      () => {
        const welshAccount = '77';
        const englishAccount = '78';
        const heading = createDefendantHeaderMockWithName('Robert', 'Thomson');
        const englishHeading = { ...heading, defendant_account_party_id: '1102' };
        heading.business_unit_summary.welsh_speaking = 'N';
        const englishParty = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_ACCOUNT_PARTY_MOCK);
        englishParty.defendant_account_party.language_preferences!.document_language_preference = {
          language_code: 'EN',
          language_display_name: 'English only',
        };
        const status = OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK;
        const accountUrl = (accountId: string) => `/fines/account/defendant/${accountId}`;
        const addUrl = (accountId: string) =>
          `${accountUrl(accountId)}/enforcement/action/add?resultId=COLLO#enforcement`;

        interceptAuthenticatedUser();
        interceptUserState(USER_STATE_MOCK_PERMISSION_BU77);
        interceptDefendantHeader(welshAccount, heading, '123');
        interceptDefendantHeader(englishAccount, englishHeading, '123');
        interceptEnforcementStatus(englishAccount, status, '123');
        cy.intercept('GET', '**/defendant-accounts/78/defendant-account-parties/1102', {
          statusCode: 200,
          body: englishParty,
          headers: { ETag: '123' },
        }).as('englishParty');
        interceptEnforcers();
        interceptAllFieldTypesResult();
        setupAddEnforcementActionDetailsRoute(
          welshAccount,
          addUrl(welshAccount),
          USER_STATE_MOCK_PERMISSION_BU77,
          {},
          'CY',
        );

        cy.wait('@getAllFieldTypesCollectionOrderResult')
          .its('request.query')
          .should('have.property', 'include_welsh', 'true');
        cy.get(ENF_ACTION_ADD.reasonWelshInput).should('be.visible');

        cy.get<Router>('@router').then((router) => router.navigateByUrl(addUrl(englishAccount)));
        cy.get<Router>('@router')
          .its('url')
          .should('match', /\/defendant\/78\/details[?#]/);
        cy.get(ENF.enforcementOverviewList).should('be.visible');
        cy.get('@englishParty.all').should('have.length', 0);

        cy.get<Router>('@router').then((router) => router.navigateByUrl(addUrl(englishAccount)));
        cy.wait('@englishParty').its('request.url').should('include', '/78/defendant-account-parties/1102');
        cy.wait('@getAllFieldTypesCollectionOrderResult')
          .its('request.query')
          .should('not.have.property', 'include_welsh');
        cy.get(ENF_ACTION_ADD.reasonInput).should('be.visible');
        cy.get(ENF_ACTION_ADD.reasonWelshInput).should('not.exist');

        setupAccountEnquiryComponent({
          ...COMPONENT_PROPERTIES,
          accountId: englishAccount,
          routerConfig: finesAccountRoutes,
          targetPath: addUrl(englishAccount),
        });
        cy.get<Router>('@router')
          .its('url')
          .should('match', /\/defendant\/78\/details[?#]/);
        cy.get(ENF.enforcementOverviewList).should('be.visible');
        cy.get('@englishParty.all').should('have.length', 1);

        cy.get<Router>('@router').then((router) => router.navigateByUrl(addUrl(englishAccount)));
        cy.wait('@englishParty');
        cy.wait('@getAllFieldTypesCollectionOrderResult')
          .its('request.query')
          .should('not.have.property', 'include_welsh');
        cy.get(ENF_ACTION_ADD.reasonInput).should('be.visible');
        cy.get(ENF_ACTION_ADD.reasonWelshInput).should('not.exist');
      },
    );

    it(
      'uses the updated document language preference when reopening Add for the same defendant',
      { tags: ['@JIRA-STORY:PO-11609', '@JIRA-EPIC:PO-2630', '@R1B'] },
      () => {
        const accountId = '77';
        const heading = createDefendantHeaderMockWithName('Robert', 'Thomson');
        const status = {
          ...OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK,
          last_enforcement_action: null,
        };
        const addUrl = `/fines/account/defendant/${accountId}/enforcement/action/add?resultId=COLLO`;

        interceptAuthenticatedUser();
        interceptUserState(USER_STATE_MOCK_PERMISSION_BU77);
        interceptDefendantHeader(accountId, heading, '123');
        interceptEnforcementStatus(accountId, status, '123');
        interceptEnforcers();
        interceptAllFieldTypesResult();
        setupAddEnforcementActionDetailsRoute(accountId, addUrl, USER_STATE_MOCK_PERMISSION_BU77, {}, 'EN');

        cy.wait('@getDefendantDetails');
        cy.wait('@getAllFieldTypesCollectionOrderResult')
          .its('request.query')
          .should('not.have.property', 'include_welsh');
        cy.get(ENF_ACTION_ADD.reasonInput).should('be.visible');
        cy.get(ENF_ACTION_ADD.reasonWelshInput).should('not.exist');

        cy.get(ENF_ACTION_ADD.cancelLink).click();
        cy.get(ENF.enforcementOverviewList).should('be.visible');

        interceptAddDefendantParty(accountId, 'CY');
        cy.get<Router>('@router').then((router) => router.navigateByUrl(addUrl));

        cy.wait('@getAllFieldTypesCollectionOrderResult')
          .its('request.query')
          .should('have.property', 'include_welsh', 'true');
        cy.wait('@getDefendantDetails');
        cy.get(ENF_ACTION_ADD.reasonInput).should('be.visible');
        cy.get(ENF_ACTION_ADD.reasonWelshInput).should('be.visible');
      },
    );

    it(
      'submits exact Welsh names and displays the saved response when revisiting the Enforcement tab',
      { tags: ['@JIRA-STORY:PO-11609', '@JIRA-EPIC:PO-2630', '@R1B'] },
      () => {
        const accountId = '77';
        const heading = createDefendantHeaderMockWithName('Robert', 'Thomson');
        const status = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);
        status.last_enforcement_action!.enforcement_action.result_id = 'COLLO';
        const resultUrl = '/opal-fines-service/results/COLLO';
        const accountUrl = `/fines/account/defendant/${accountId}`;
        const reason = { name: 'reason', prompt: 'Reason', type: 'text-60', mandatory: true, language_dependent: true };
        const result = {
          ...FINES_ACC_ENF_ACTION_ADD_RESULT_MOCK,
          result_parameters: JSON.stringify([
            reason,
            { ...reason, name: 'cy_reason', hint: 'Provide a welsh version for the defendant' },
          ]),
        };

        interceptAuthenticatedUser();
        interceptUserState(USER_STATE_MOCK_PERMISSION_BU77);
        interceptDefendantHeader(accountId, heading, '123');
        interceptEnforcers();
        cy.intercept('GET', `/opal-fines-service/defendant-accounts/${accountId}/enforcement-status`, (request) => {
          request.reply({ statusCode: 200, body: status, headers: { ETag: '123' } });
        });
        cy.intercept({ method: 'GET', pathname: resultUrl, query: { include_welsh: 'true' } }, result).as(
          'welshResult',
        );
        cy.intercept('POST', `/opal-fines-service/defendant-accounts/${accountId}/enforcements`, (request) => {
          const payload = request.body as IOpalFinesAddEnforcementActionPayload;
          status.last_enforcement_action!.result_responses = payload.enforcement_result_responses;
          request.reply({ statusCode: 200, body: {} });
        }).as('saveEnforcement');

        setupAddEnforcementActionDetailsRoute(
          accountId,
          `${accountUrl}/enforcement/action/add?resultId=COLLO`,
          USER_STATE_MOCK_PERMISSION_BU77,
          {},
          'CY',
        );

        cy.wait('@welshResult');
        cy.get(ENF_ACTION_ADD.reasonInput).type('Test reason');
        cy.get(ENF_ACTION_ADD.reasonWelshInput).type('Rheswm prawf');
        cy.get(ENF_ACTION_ADD.changeExistingPaymentTermsNoRadio).check();
        cy.get(ENF_ACTION_ADD.addEnforcementActionButton).click();
        cy.wait('@saveEnforcement')
          .its('request.body.enforcement_result_responses')
          .should('deep.equal', [
            { parameter_name: 'reason', response: 'Test reason' },
            { parameter_name: 'cy_reason', response: 'Rheswm prawf' },
          ]);

        const checkSavedLabel = () => {
          cy.get(ENF.lastEnforcementActionCard).contains(ENF.detailsLink, 'Details').click();
          cy.get(ENF.detailsWelshReason).should('have.text', 'Reason - Welsh version');
          cy.get(ENF.detailsWelshReasonValue).should('contain.text', 'Rheswm prawf');
        };
        checkSavedLabel();

        setupAccountEnquiryComponent({
          ...COMPONENT_PROPERTIES,
          accountId,
          routerConfig: finesAccountRoutes,
          targetPath: `${accountUrl}/details#enforcement`,
        });
        cy.wait('@welshResult');
        checkSavedLabel();
      },
    );

    it(
      'AC3b, AC3bi, AC10a. If the English field is populated and the Welsh field is blank, the Welsh paired-field error is shown',
      { tags: ['@JIRA-STORY:PO-1782', '@JIRA-EPIC:PO-2630', '@R1B'] },
      () => {
        let headerMock = structuredClone(createDefendantHeaderMockWithName('Robert', 'Thomson'));
        headerMock.debtor_type = 'Defendant';
        headerMock.account_status_reference.account_status_code = 'L';

        let enforcementMock = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);
        enforcementMock.last_enforcement_action!.enforcement_action.result_id = 'COLLO';
        enforcementMock.last_enforcement_action!.enforcement_action.result_title = 'Collection order';
        enforcementMock.next_enforcement_action_data = 'COLLO';

        const accountId = headerMock.defendant_account_party_id;

        interceptAuthenticatedUser();
        interceptUserState(USER_STATE_MOCK_PERMISSION_BU77);
        interceptDefendantHeader(accountId, headerMock, '123');
        interceptEnforcementStatus(accountId, enforcementMock, '123');
        interceptEnforcers();

        interceptAllFieldTypesResult();

        setupAddEnforcementActionDetailsRoute(
          accountId,
          `/fines/account/defendant/${accountId}/enforcement/action/add?resultId=COLLO`,
          USER_STATE_MOCK_PERMISSION_BU77,
          { welsh_speaking: 'N' },
          'CY',
        );

        cy.wait('@getAllFieldTypesCollectionOrderResult');

        cy.get(ENF_ACTION_ADD.reasonInput).type('English reason');
        cy.get(ENF_ACTION_ADD.basisOfCommittalInput).type('English basis');
        cy.get(ENF_ACTION_ADD.addEnforcementActionButton).click();

        cy.get(ENF_ACTION_ADD.errorSummary).should('contain.text', 'Enter a/an Reason - Welsh version');
        cy.get(ENF_ACTION_ADD.reasonWelshError).should('contain.text', 'Enter a/an Reason - Welsh version');

        cy.get(ENF_ACTION_ADD.basisOCWelshError).should('contain.text', 'Enter a/an Basis of committal');
      },
    );

    it(
      'AC3b, AC3bii, AC10a. If the Welsh field is populated and the English field is blank, the English paired-field error is shown',
      { tags: ['@JIRA-STORY:PO-1782', '@JIRA-EPIC:PO-2630', '@R1B'] },
      () => {
        let headerMock = structuredClone(createDefendantHeaderMockWithName('Robert', 'Thomson'));
        headerMock.debtor_type = 'Defendant';
        headerMock.account_status_reference.account_status_code = 'L';

        let enforcementMock = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);
        enforcementMock.last_enforcement_action!.enforcement_action.result_id = 'COLLO';
        enforcementMock.last_enforcement_action!.enforcement_action.result_title = 'Collection order';
        enforcementMock.next_enforcement_action_data = 'COLLO';

        const accountId = headerMock.defendant_account_party_id;

        interceptAuthenticatedUser();
        interceptUserState(USER_STATE_MOCK_PERMISSION_BU77);
        interceptDefendantHeader(accountId, headerMock, '123');
        interceptEnforcementStatus(accountId, enforcementMock, '123');
        interceptEnforcers();

        interceptAllFieldTypesResult();

        setupAddEnforcementActionDetailsRoute(
          accountId,
          `/fines/account/defendant/${accountId}/enforcement/action/add?resultId=COLLO`,
          USER_STATE_MOCK_PERMISSION_BU77,
          { welsh_speaking: 'N' },
          'CY',
        );

        cy.wait('@getAllFieldTypesCollectionOrderResult');

        cy.get(ENF_ACTION_ADD.reasonWelshInput).type('Rheswm');
        cy.get(ENF_ACTION_ADD.basisOfCommittalWelshInput).type('Rheswm');
        cy.get(ENF_ACTION_ADD.addEnforcementActionButton).click();

        cy.get(ENF_ACTION_ADD.errorSummary).should('contain.text', 'Enter a/an Reason');
        cy.get(ENF_ACTION_ADD.reasonError).should('contain.text', 'Enter a/an Reason');

        cy.get(ENF_ACTION_ADD.basisOCError).should('contain.text', 'Enter a/an Basis of committal');

        cy.contains('Enter a/an Basis of committal').should('be.visible');
      },
    );

    it(
      'AC4, AC4a, AC4d, AC10a. If the English & Welsh fields are blank, the English and Welsh field errors are shown',
      { tags: ['@JIRA-STORY:PO-1782', '@JIRA-EPIC:PO-2630', '@R1B'] },
      () => {
        let headerMock = structuredClone(createDefendantHeaderMockWithName('Robert', 'Thomson'));
        headerMock.debtor_type = 'Defendant';
        headerMock.account_status_reference.account_status_code = 'L';

        let enforcementMock = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);
        enforcementMock.last_enforcement_action!.enforcement_action.result_id = 'COLLO';
        enforcementMock.last_enforcement_action!.enforcement_action.result_title = 'Collection order';
        enforcementMock.next_enforcement_action_data = 'COLLO';

        const accountId = headerMock.defendant_account_party_id;

        interceptAuthenticatedUser();
        interceptUserState(USER_STATE_MOCK_PERMISSION_BU77);
        interceptDefendantHeader(accountId, headerMock, '123');
        interceptEnforcementStatus(accountId, enforcementMock, '123');
        interceptEnforcers();

        interceptAllFieldTypesResult();

        setupAddEnforcementActionDetailsRoute(
          accountId,
          `/fines/account/defendant/${accountId}/enforcement/action/add?resultId=COLLO`,
          USER_STATE_MOCK_PERMISSION_BU77,
          { welsh_speaking: 'N' },
          'CY',
        );

        cy.wait('@getAllFieldTypesCollectionOrderResult');

        cy.get(ENF_ACTION_ADD.addEnforcementActionButton).click();

        cy.get(ENF_ACTION_ADD.errorSummary).should('contain.text', 'Enter a/an Reason');
        cy.get(ENF_ACTION_ADD.errorSummary).should('contain.text', 'Enter a/an Reason - Welsh version');
        cy.get(ENF_ACTION_ADD.reasonError).should('contain.text', 'Enter a/an Reason');
        cy.get(ENF_ACTION_ADD.reasonWelshError).should('contain.text', 'Enter a/an Reason - Welsh version');
      },
    );

    it(
      'AC4b., AC4c, AC10a. If the user enters too many characters or invalid alpha/numerical',
      { tags: ['@JIRA-STORY:PO-1782', '@JIRA-EPIC:PO-2630', '@R1B'] },
      () => {
        let headerMock = structuredClone(createDefendantHeaderMockWithName('Robert', 'Thomson'));
        headerMock.debtor_type = 'Defendant';
        headerMock.account_status_reference.account_status_code = 'L';

        let enforcementMock = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);
        enforcementMock.last_enforcement_action!.enforcement_action.result_id = 'COLLO';
        enforcementMock.last_enforcement_action!.enforcement_action.result_title = 'Collection order';
        enforcementMock.next_enforcement_action_data = 'COLLO';

        const accountId = headerMock.defendant_account_party_id;

        interceptAuthenticatedUser();
        interceptUserState(USER_STATE_MOCK_PERMISSION_BU77);
        interceptDefendantHeader(accountId, headerMock, '123');
        interceptEnforcementStatus(accountId, enforcementMock, '123');
        interceptEnforcers();

        interceptAllFieldTypesResult();

        setupAddEnforcementActionDetailsRoute(
          accountId,
          `/fines/account/defendant/${accountId}/enforcement/action/add?resultId=COLLO`,
          USER_STATE_MOCK_PERMISSION_BU77,
          { welsh_speaking: 'N' },
          'CY',
        );

        cy.wait('@getAllFieldTypesCollectionOrderResult');

        cy.get(ENF_ACTION_ADD.reasonInput).type('a'.repeat(61), { delay: 0 });
        cy.get(ENF_ACTION_ADD.basisOfCommittalInput).type('©µ±ö€@');

        cy.get(ENF_ACTION_ADD.reasonWelshInput).type('a'.repeat(61), { delay: 0 });
        cy.get(ENF_ACTION_ADD.basisOfCommittalWelshInput).type('©µ±ö€@');

        cy.get(ENF_ACTION_ADD.addEnforcementActionButton).click();

        cy.get(ENF_ACTION_ADD.errorSummary).should('contain.text', 'Reason must be 60 characters or fewer');
        cy.get(ENF_ACTION_ADD.reasonError).should('contain.text', 'Reason must be 60 characters or fewer');
        cy.get(ENF_ACTION_ADD.errorSummary).should(
          'contain.text',
          'Reason - Welsh version must be 60 characters or fewer',
        );
        cy.get(ENF_ACTION_ADD.reasonWelshError).should(
          'contain.text',
          'Reason - Welsh version must be 60 characters or fewer',
        );

        cy.get(ENF_ACTION_ADD.errorSummary).should(
          'contain.text',
          'Basis of committal must only include letters a to z, numbers 0-9 and certain special characters (such as hyphens, spaces, apostrophes and commas)',
        );
        cy.get(ENF_ACTION_ADD.errorSummary).should(
          'contain.text',
          'Basis of committal - Welsh version must only include letters a to z, numbers 0-9 and certain special characters (such as hyphens, spaces, apostrophes and commas)',
        );
      },
    );

    it(
      'AC5, AC5a, AC5b, AC5c, AC10a. If the user leaves the field blank, enters a invalid or incorrect format decimal value',
      { tags: ['@JIRA-STORY:PO-1782', '@JIRA-EPIC:PO-2630', '@R1B'] },
      () => {
        let headerMock = structuredClone(createDefendantHeaderMockWithName('Robert', 'Thomson'));
        headerMock.debtor_type = 'Defendant';
        headerMock.account_status_reference.account_status_code = 'L';

        let enforcementMock = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);
        enforcementMock.last_enforcement_action!.enforcement_action.result_id = 'COLLO';
        enforcementMock.last_enforcement_action!.enforcement_action.result_title = 'Collection order';
        enforcementMock.next_enforcement_action_data = 'COLLO';

        const accountId = headerMock.defendant_account_party_id;

        interceptAuthenticatedUser();
        interceptUserState(USER_STATE_MOCK_PERMISSION_BU77);
        interceptDefendantHeader(accountId, headerMock, '123');
        interceptEnforcementStatus(accountId, enforcementMock, '123');
        interceptEnforcers();

        interceptAllFieldTypesResult();

        setupAddEnforcementActionDetailsRoute(
          accountId,
          `/fines/account/defendant/${accountId}/enforcement/action/add?resultId=COLLO`,
          USER_STATE_MOCK_PERMISSION_BU77,
          { welsh_speaking: 'N' },
          'CY',
        );

        cy.wait('@getAllFieldTypesCollectionOrderResult');

        cy.get(ENF_ACTION_ADD.addEnforcementActionButton).click();
        cy.get(ENF_ACTION_ADD.errorSummary).should('contain.text', 'Enter a/an Normal deduction rate');
        cy.get(ENF_ACTION_ADD.normalDeductionRateError).should('contain.text', 'Enter a/an Normal deduction rate');

        cy.get(ENF_ACTION_ADD.normalDeductionRateInput).type('abc');
        cy.get(ENF_ACTION_ADD.addEnforcementActionButton).click();
        cy.get(ENF_ACTION_ADD.errorSummary).should('contain.text', 'Enter only numbers');

        cy.get(ENF_ACTION_ADD.normalDeductionRateInput).clear().type('10.123');
        cy.get(ENF_ACTION_ADD.addEnforcementActionButton).click();
        cy.get(ENF_ACTION_ADD.errorSummary).should('contain.text', 'Enter amount as 2 decimal places, such as 100.99');
      },
    );

    it(
      'AC6, AC6a, AC6b, AC6c, AC10a. If the user leaves the field blank, enters a invalid or incorrect format date',
      { tags: ['@JIRA-STORY:PO-1782', '@JIRA-EPIC:PO-2630', '@R1B'] },
      () => {
        let headerMock = structuredClone(createDefendantHeaderMockWithName('Robert', 'Thomson'));
        headerMock.debtor_type = 'Defendant';
        headerMock.account_status_reference.account_status_code = 'L';

        let enforcementMock = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);
        enforcementMock.last_enforcement_action!.enforcement_action.result_id = 'COLLO';
        enforcementMock.last_enforcement_action!.enforcement_action.result_title = 'Collection order';
        enforcementMock.next_enforcement_action_data = 'COLLO';

        const accountId = headerMock.defendant_account_party_id;

        interceptAuthenticatedUser();
        interceptUserState(USER_STATE_MOCK_PERMISSION_BU77);
        interceptDefendantHeader(accountId, headerMock, '123');
        interceptEnforcementStatus(accountId, enforcementMock, '123');
        interceptEnforcers();

        const mandatoryDateResultMock = structuredClone(ADD_ENFORCEMENT_ACTION_ALL_FIELD_TYPES_RESULT_MOCK);
        const resultParameters = JSON.parse(mandatoryDateResultMock.result_parameters!);
        const hearingDateField = resultParameters.find((field: { name: string }) => field.name === 'hearingdate');

        if (hearingDateField) {
          hearingDateField.mandatory = true;
        }

        mandatoryDateResultMock.result_parameters = JSON.stringify(resultParameters);

        cy.intercept(
          {
            method: 'GET',
            pathname: '/opal-fines-service/results/COLLO',
          },
          {
            statusCode: 200,
            body: mandatoryDateResultMock,
          },
        ).as('getMandatoryDateCollectionOrderResult');

        setupAddEnforcementActionDetailsRoute(
          accountId,
          `/fines/account/defendant/${accountId}/enforcement/action/add?resultId=COLLO`,
          USER_STATE_MOCK_PERMISSION_BU77,
          { welsh_speaking: 'N' },
          'CY',
        );

        cy.wait('@getMandatoryDateCollectionOrderResult');

        cy.get(ENF_ACTION_ADD.addEnforcementActionButton).click();
        cy.get(ENF_ACTION_ADD.errorSummary).should('contain.text', 'Enter a/an Hearing date');
        cy.get(ENF_ACTION_ADD.hearingDateField)
          .contains(ENF_ACTION_ADD.inlineError, 'Enter a/an Hearing date')
          .should('be.visible');

        cy.get(ENF_ACTION_ADD.hearingDateInput).type('31/02/2026');
        cy.get(ENF_ACTION_ADD.addEnforcementActionButton).click();
        cy.get(ENF_ACTION_ADD.errorSummary).should('contain.text', 'Enter a valid date');

        cy.get(ENF_ACTION_ADD.hearingDateInput).type('1/1/24');
        cy.get(ENF_ACTION_ADD.addEnforcementActionButton).click();
        cy.get(ENF_ACTION_ADD.errorSummary).should('contain.text', 'Date must be in the format DD/MM/YYYY');
      },
    );

    it(
      'AC7, AC7a, AC10a. If the user leaves the field blank in a integer field it returns a error',
      { tags: ['@JIRA-STORY:PO-1782', '@JIRA-EPIC:PO-2630', '@R1B'] },
      () => {
        let headerMock = structuredClone(createDefendantHeaderMockWithName('Robert', 'Thomson'));
        headerMock.debtor_type = 'Defendant';
        headerMock.account_status_reference.account_status_code = 'L';

        let enforcementMock = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);
        enforcementMock.last_enforcement_action!.enforcement_action.result_id = 'COLLO';
        enforcementMock.last_enforcement_action!.enforcement_action.result_title = 'Collection order';
        enforcementMock.next_enforcement_action_data = 'COLLO';

        const accountId = headerMock.defendant_account_party_id;

        interceptAuthenticatedUser();
        interceptUserState(USER_STATE_MOCK_PERMISSION_BU77);
        interceptDefendantHeader(accountId, headerMock, '123');
        interceptEnforcementStatus(accountId, enforcementMock, '123');
        interceptEnforcers();

        interceptAllFieldTypesResult();

        setupAddEnforcementActionDetailsRoute(
          accountId,
          `/fines/account/defendant/${accountId}/enforcement/action/add?resultId=COLLO`,
          USER_STATE_MOCK_PERMISSION_BU77,
          { welsh_speaking: 'N' },
          'CY',
        );

        cy.wait('@getAllFieldTypesCollectionOrderResult');

        cy.get(ENF_ACTION_ADD.addEnforcementActionButton).click();
        cy.get(ENF_ACTION_ADD.errorSummary).should('contain.text', 'Enter a/an Days in custody');
        cy.get(ENF_ACTION_ADD.daysInCustodyError).should('contain.text', 'Enter a/an Days in custody');
      },
    );

    it(
      'AC7, AC7b, AC10a. If the user enteres a invalid input in the integer field it returns a error',
      { tags: ['@JIRA-STORY:PO-1782', '@JIRA-EPIC:PO-2630', '@R1B'] },
      () => {
        let headerMock = structuredClone(createDefendantHeaderMockWithName('Robert', 'Thomson'));
        headerMock.debtor_type = 'Defendant';
        headerMock.account_status_reference.account_status_code = 'L';

        let enforcementMock = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);
        enforcementMock.last_enforcement_action!.enforcement_action.result_id = 'COLLO';
        enforcementMock.last_enforcement_action!.enforcement_action.result_title = 'Collection order';
        enforcementMock.next_enforcement_action_data = 'COLLO';

        const accountId = headerMock.defendant_account_party_id;

        interceptAuthenticatedUser();
        interceptUserState(USER_STATE_MOCK_PERMISSION_BU77);
        interceptDefendantHeader(accountId, headerMock, '123');
        interceptEnforcementStatus(accountId, enforcementMock, '123');
        interceptEnforcers();

        interceptAllFieldTypesResult();

        setupAddEnforcementActionDetailsRoute(
          accountId,
          `/fines/account/defendant/${accountId}/enforcement/action/add?resultId=COLLO`,
          USER_STATE_MOCK_PERMISSION_BU77,
          { welsh_speaking: 'N' },
          'CY',
        );

        cy.wait('@getAllFieldTypesCollectionOrderResult');

        cy.get(ENF_ACTION_ADD.daysInCustodyInput).type('abc');
        cy.get(ENF_ACTION_ADD.addEnforcementActionButton).click();
        cy.get(ENF_ACTION_ADD.errorSummary).should('contain.text', 'Enter only numbers');
        cy.get(ENF_ACTION_ADD.daysInCustodyError).should('contain.text', 'Enter only numbers');
      },
    );

    it(
      'AC8, AC8a If the user leaves the field blank in a menu data type it returns a error',
      { tags: ['@JIRA-STORY:PO-1782', '@JIRA-EPIC:PO-2630', '@R1B'] },
      () => {
        let headerMock = structuredClone(createDefendantHeaderMockWithName('Robert', 'Thomson'));
        headerMock.debtor_type = 'Defendant';
        headerMock.account_status_reference.account_status_code = 'L';

        let enforcementMock = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);
        enforcementMock.last_enforcement_action!.enforcement_action.result_id = 'COLLO';
        enforcementMock.last_enforcement_action!.enforcement_action.result_title = 'Collection order';
        enforcementMock.next_enforcement_action_data = 'COLLO';

        const accountId = headerMock.defendant_account_party_id;

        interceptAuthenticatedUser();
        interceptUserState(USER_STATE_MOCK_PERMISSION_BU77);
        interceptDefendantHeader(accountId, headerMock, '123');
        interceptEnforcementStatus(accountId, enforcementMock, '123');
        interceptEnforcers();

        interceptAllFieldTypesResult();

        setupAddEnforcementActionDetailsRoute(
          accountId,
          `/fines/account/defendant/${accountId}/enforcement/action/add?resultId=COLLO`,
          USER_STATE_MOCK_PERMISSION_BU77,
          { welsh_speaking: 'N' },
          'CY',
        );

        cy.wait('@getAllFieldTypesCollectionOrderResult');

        cy.get(ENF_ACTION_ADD.addEnforcementActionButton).click();
        cy.get(ENF_ACTION_ADD.errorSummary).should('contain.text', 'Select a/an Collection type');
        cy.get(ENF_ACTION_ADD.collectionTypeError).should('contain.text', 'Select a/an Collection type');
      },
    );

    it(
      'AC9, AC9a If the user does not select whether to change payment terms or not a error is raised',
      { tags: ['@JIRA-STORY:PO-1782', '@JIRA-EPIC:PO-2630', '@R1B'] },
      () => {
        let headerMock = structuredClone(createDefendantHeaderMockWithName('Robert', 'Thomson'));
        headerMock.debtor_type = 'Defendant';
        headerMock.account_status_reference.account_status_code = 'L';

        let enforcementMock = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);
        enforcementMock.last_enforcement_action!.enforcement_action.result_id = 'COLLO';
        enforcementMock.last_enforcement_action!.enforcement_action.result_title = 'Collection order';
        enforcementMock.next_enforcement_action_data = 'COLLO';

        const accountId = headerMock.defendant_account_party_id;

        interceptAuthenticatedUser();
        interceptUserState(USER_STATE_MOCK_PERMISSION_BU77);
        interceptDefendantHeader(accountId, headerMock, '123');
        interceptEnforcementStatus(accountId, enforcementMock, '123');
        interceptEnforcers();

        interceptAllFieldTypesResult();

        setupAddEnforcementActionDetailsRoute(
          accountId,
          `/fines/account/defendant/${accountId}/enforcement/action/add?resultId=COLLO`,
          USER_STATE_MOCK_PERMISSION_BU77,
          { welsh_speaking: 'N' },
          'CY',
        );

        cy.wait('@getAllFieldTypesCollectionOrderResult');

        cy.get(ENF_ACTION_ADD.addEnforcementActionButton).click();
        cy.get(ENF_ACTION_ADD.errorSummary).should(
          'contain.text',
          'Select whether you want to change existing payment terms',
        );
        cy.get(ENF_ACTION_ADD.addPaymentTermsError).should(
          'contain.text',
          'Select whether you want to change existing payment terms',
        );
      },
    );

    it(
      'AC11, AC11a. Add enforcement action details screen cancel with no entered values returns to the Enforcement tab without confirmation',
      { tags: ['@JIRA-STORY:PO-1782', '@JIRA-EPIC:PO-2630', '@R1B'] },
      () => {
        let headerMock = structuredClone(createDefendantHeaderMockWithName('Robert', 'Thomson'));
        headerMock.debtor_type = 'Defendant';
        headerMock.account_status_reference.account_status_code = 'L';

        let enforcementMock = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);
        enforcementMock.last_enforcement_action!.enforcement_action.result_id = 'COLLO';
        enforcementMock.last_enforcement_action!.enforcement_action.result_title = 'Collection order';
        enforcementMock.next_enforcement_action_data = 'COLLO';

        const accountId = headerMock.defendant_account_party_id;

        interceptAuthenticatedUser();
        interceptUserState(USER_STATE_MOCK_PERMISSION_BU77);
        interceptDefendantHeader(accountId, headerMock, '123');
        interceptEnforcementStatus(accountId, enforcementMock, '123');
        interceptEnforcers();

        cy.intercept(
          {
            method: 'GET',
            pathname: '/opal-fines-service/results/COLLO',
          },
          {
            statusCode: 200,
            body: FINES_ACC_ENF_ACTION_ADD_RESULT_MOCK,
          },
        ).as('getCollectionOrderResult');

        setupAddEnforcementActionDetailsRoute(
          accountId,
          `/fines/account/defendant/${accountId}/enforcement/action/add?resultId=COLLO`,
        );

        cy.wait('@getCollectionOrderResult');

        cy.window().then((win) => {
          cy.stub(win, 'confirm').as('confirmLeave');
        });

        cy.get(ENF_ACTION_ADD.cancelLink).click();

        cy.get('@confirmLeave').should('not.have.been.called');
        cy.get('@routerNavigate').should('have.been.calledWithMatch', ['details']);
        cy.get(ENF.enforcementOverviewList).should('be.visible');
        cy.get(ENF.enforcementActionValue).should('contain.text', 'COLLO');
        cy.get(ENF.tabName).should('contain.text', 'Enforcement');
      },
    );

    it(
      'AC11, AC11b. Add enforcement action details screen cancel with entered values shows confirmation before navigating away',
      { tags: ['@JIRA-STORY:PO-1782', '@JIRA-EPIC:PO-2630', '@R1B'] },
      () => {
        let headerMock = structuredClone(createDefendantHeaderMockWithName('Robert', 'Thomson'));
        headerMock.debtor_type = 'Defendant';
        headerMock.account_status_reference.account_status_code = 'L';

        let enforcementMock = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);
        enforcementMock.last_enforcement_action!.enforcement_action.result_id = 'COLLO';
        enforcementMock.last_enforcement_action!.enforcement_action.result_title = 'Collection order';
        enforcementMock.next_enforcement_action_data = 'COLLO';

        const accountId = headerMock.defendant_account_party_id;

        interceptAuthenticatedUser();
        interceptUserState(USER_STATE_MOCK_PERMISSION_BU77);
        interceptDefendantHeader(accountId, headerMock, '123');
        interceptEnforcementStatus(accountId, enforcementMock, '123');
        interceptEnforcers();

        cy.intercept(
          {
            method: 'GET',
            pathname: '/opal-fines-service/results/COLLO',
          },
          {
            statusCode: 200,
            body: FINES_ACC_ENF_ACTION_ADD_RESULT_MOCK,
          },
        ).as('getCollectionOrderResult');

        setupAddEnforcementActionDetailsRoute(
          accountId,
          `/fines/account/defendant/${accountId}/enforcement/action/add?resultId=COLLO`,
        );

        cy.wait('@getCollectionOrderResult');

        cy.get(ENF_ACTION_ADD.reasonInput).type('Test reason');

        cy.window().then((win) => {
          cy.stub(win, 'confirm')
            .callsFake((message: string) => {
              expect(message.replace(/\s+/g, ' ')).to.equal(UNSAVED_CHANGES_WARNING);
              return true;
            })
            .as('confirmLeave');
        });

        cy.get(ENF_ACTION_ADD.cancelLink).click();

        cy.get('@confirmLeave').should('have.been.calledOnce');
        cy.get('@routerNavigate').should('have.been.calledWithMatch', ['details']);
        cy.get(ENF.enforcementOverviewList).should('be.visible');
        cy.get(ENF.enforcementActionValue).should('contain.text', 'COLLO');
      },
    );

    it(
      'AC1a, AC2a, AC2b, AC2ci, AC3a. Individual: displays the add new enforcement action prompt after adding an action that allows an additional action',
      {
        tags: [
          '@JIRA-STORY:PO-1786',
          '@JIRA-STORY:PO-1833',
          '@JIRA-STORY:PO-1843',
          '@JIRA-EPIC:PO-1674',
          '@R1B',
          '@JIRA-NFR:PO-2506',
        ],
      },
      () => {
        const headerMock = structuredClone(createDefendantHeaderMockWithName('Robert', 'Thomson'));
        headerMock.debtor_type = 'Defendant';
        headerMock.account_status_reference.account_status_code = 'L';

        const enforcementMock = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);
        enforcementMock.last_enforcement_action!.enforcement_action.result_id = 'WDN';
        enforcementMock.last_enforcement_action!.enforcement_action.result_title = 'Warrant of detention';
        enforcementMock.next_enforcement_action_data = 'COLLO';

        const accountId = headerMock.defendant_account_party_id;

        reachAddAnotherEnforcementActionPrompt(accountId, headerMock, enforcementMock);

        cy.get(ENF_ACTION_SELECT.newEnforcementActionPageTitle).should(
          'contain.text',
          'Do you want to add a new enforcement action?',
        );
        cy.get(ENF_ACTION_SELECT.newEnforcementActionAccountInfo).should('contain.text', '177A - Mr Robert THOMSON');
        cy.get(ENF_ACTION_SELECT.newEnforcementActionSuccessBanner).should('contain.text', 'Enforcement action added');

        cy.get(ENF_ACTION_SELECT.newEnforcementActionRadioGroup).should('contain.text', 'Yes');
        cy.get(ENF_ACTION_SELECT.newEnforcementActionRadioGroup).should('contain.text', 'No');
      },
    );

    it(
      'AC2b. Company: displays the add new enforcement action prompt and account identifier',
      { tags: ['@JIRA-STORY:PO-1843', '@JIRA-EPIC:PO-1674', '@R1B'] },
      () => {
        const headerMock = structuredClone(DEFENDANT_HEADER_ORG_MOCK);
        headerMock.debtor_type = 'company';
        headerMock.account_status_reference.account_status_code = 'L';

        const enforcementMock = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);
        enforcementMock.last_enforcement_action!.enforcement_action.result_id = 'WDN';
        enforcementMock.last_enforcement_action!.enforcement_action.result_title = 'Warrant of detention';
        enforcementMock.next_enforcement_action_data = 'COLLO';

        const accountId = headerMock.defendant_account_party_id;

        reachAddAnotherEnforcementActionPrompt(accountId, headerMock, enforcementMock, {
          party_type: 'Company',
          party_name: 'Sainsco',
        });

        cy.get(ENF_ACTION_SELECT.newEnforcementActionPageTitle).should(
          'contain.text',
          'Do you want to add a new enforcement action?',
        );
        cy.get(ENF_ACTION_SELECT.newEnforcementActionAccountInfo).should('contain.text', '177A - Sainsco');
        cy.get(ENF_ACTION_SELECT.newEnforcementActionSuccessBanner).should('contain.text', 'Enforcement action added');
      },
    );

    it(
      'AC3b. Continue without selecting an option shows validation',
      { tags: ['@JIRA-STORY:PO-1786', '@JIRA-STORY:PO-1833', '@JIRA-STORY:PO-1843', '@JIRA-EPIC:PO-1674', '@R1B'] },
      () => {
        const headerMock = structuredClone(createDefendantHeaderMockWithName('Robert', 'Thomson'));
        headerMock.debtor_type = 'Defendant';
        headerMock.account_status_reference.account_status_code = 'L';

        const enforcementMock = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);
        enforcementMock.last_enforcement_action!.enforcement_action.result_id = 'WDN';
        enforcementMock.last_enforcement_action!.enforcement_action.result_title = 'Warrant of detention';
        enforcementMock.next_enforcement_action_data = 'COLLO';

        const accountId = headerMock.defendant_account_party_id;

        reachAddAnotherEnforcementActionPrompt(accountId, headerMock, enforcementMock);

        cy.get(ENF_ACTION_SELECT.newEnforcementActionContinueButton).click();

        cy.get(ENF_ACTION_SELECT.errorSummary)
          .should('be.visible')
          .and('contain.text', 'Select whether you want to add a new enforcement action');

        cy.get(ENF_ACTION_SELECT.newEnforcementActionErrorMessage).should(
          'contain.text',
          'Select whether you want to add a new enforcement action',
        );
      },
    );

    it(
      'AC4a. Selecting Yes continues to the Select enforcement action screen',
      { tags: ['@JIRA-STORY:PO-1786', '@JIRA-STORY:PO-1833', '@JIRA-STORY:PO-1843', '@JIRA-EPIC:PO-1674', '@R1B'] },
      () => {
        const headerMock = structuredClone(createDefendantHeaderMockWithName('Robert', 'Thomson'));
        headerMock.debtor_type = 'Defendant';
        headerMock.account_status_reference.account_status_code = 'L';

        const enforcementMock = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);
        enforcementMock.last_enforcement_action!.enforcement_action.result_id = 'WDN';
        enforcementMock.last_enforcement_action!.enforcement_action.result_title = 'Warrant of detention';
        enforcementMock.next_enforcement_action_data = 'COLLO';

        const accountId = headerMock.defendant_account_party_id;

        interceptNextPermittedEnforcementActions(['COLLO']);

        reachAddAnotherEnforcementActionPrompt(accountId, headerMock, enforcementMock);

        cy.get(ENF_ACTION_SELECT.newEnforcementActionYesRadio).check({ force: true });
        cy.get(ENF_ACTION_SELECT.newEnforcementActionContinueButton).click();

        cy.get('@routerNavigate')
          .should('have.been.calledWithMatch', ['enforcement/action/select'])
          .its('lastCall.returnValue')
          .then((navigation) => navigation as Promise<boolean>)
          .should('equal', true);
        cy.get(ENF_ACTION_SELECT.pageTitle).should('contain.text', 'Add enforcement action');
        cy.get(ENF_ACTION_SELECT.actionDropdown).should('be.visible');
      },
    );

    it(
      'AC4b. Selecting No returns to the Enforcement tab',
      { tags: ['@JIRA-STORY:PO-1786', '@JIRA-STORY:PO-1833', '@JIRA-STORY:PO-1843', '@JIRA-EPIC:PO-1674', '@R1B'] },
      () => {
        const headerMock = structuredClone(createDefendantHeaderMockWithName('Robert', 'Thomson'));
        headerMock.debtor_type = 'Defendant';
        headerMock.account_status_reference.account_status_code = 'L';

        const enforcementMock = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);
        enforcementMock.last_enforcement_action!.enforcement_action.result_id = 'WDN';
        enforcementMock.last_enforcement_action!.enforcement_action.result_title = 'Warrant of detention';
        enforcementMock.next_enforcement_action_data = 'COLLO';

        const accountId = headerMock.defendant_account_party_id;

        reachAddAnotherEnforcementActionPrompt(accountId, headerMock, enforcementMock);

        cy.get(ENF_ACTION_SELECT.newEnforcementActionNoRadio).check({ force: true });
        cy.get(ENF_ACTION_SELECT.newEnforcementActionContinueButton).click();

        cy.get('@routerNavigate').should('have.been.calledWithMatch', ['details'], { fragment: 'enforcement' });
        cy.get(ENF.enforcementOverviewList).should('be.visible');
        cy.get(ENF.enforcementActionValue)
          .should('be.visible')
          .and('contain.text', 'Warrant of detention')
          .and('contain.text', '(WDN)');
        cy.get(ENF.addEnforcementActionLink).should('be.visible');
      },
    );
  },
);

describe(
  'Inactive enforcement actions',
  { tags: ['@JIRA-LABEL:Add_and_Remove_Defendant_Enforcement_Actions', '@R1B'] },
  () => {
    it(
      'excludes inactive PGPAY and NAWT when adding enforcement to an account without previous enforcement',
      { tags: ['@JIRA-STORY:PO-9761', '@JIRA-EPIC:PO-2821', '@R1B'] },
      () => {
        const headerMock = structuredClone(createDefendantHeaderMockWithName('Robert', 'Thomson'));
        const enforcementMock = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_ENFORCEMENT_TAB_REF_DATA_MOCK);
        enforcementMock.last_enforcement_action = null;
        enforcementMock.next_enforcement_action_data = null;
        const accountId = headerMock.defendant_account_party_id;

        interceptAuthenticatedUser();
        interceptUserState(USER_STATE_MOCK_PERMISSION_BU77);
        interceptDefendantHeader(accountId, headerMock, '123');
        interceptAddDefendantParty(accountId);
        interceptEnforcementStatus(accountId, enforcementMock, '123');
        interceptCourtsByBU(77);
        interceptEnforcers();

        const results = [
          ...OPAL_FINES_NEXT_PERMITTED_ENFORCEMENT_ACTIONS_MOCK.refData,
          ...INACTIVE_ENFORCEMENT_ACTIONS_MOCK,
        ];
        cy.intercept('GET', '/opal-fines-service/results?*', (req) => {
          const refData = req.query['active'] === 'true' ? results.filter((result) => result.active) : results;
          req.reply({ count: refData.length, refData });
        }).as('getActiveEnforcementActions');
        cy.intercept('GET', '/opal-fines-service/results/WOC', {
          ...FINES_ACC_ENF_ACTION_ADD_RESULT_MOCK,
          result_id: 'WOC',
          result_title: 'Warrant of Control',
          active: true,
          allow_payment_terms: false,
        }).as('getWarrantOfControlResult');

        setupAccountEnquiryComponent({ ...COMPONENT_PROPERTIES, accountId });
        cy.wait('@getDefendantHeaderSummary');
        cy.wait('@getEnforcementStatus').its('response.statusCode').should('eq', 200);
        cy.get(ENF.enforcementOverviewList).should('be.visible');
        cy.get(ENF.addEnforcementActionLink).click();

        cy.wait('@getActiveEnforcementActions').its('request.query').should('include', {
          active: 'true',
          enforcement: 'true',
          enforcement_override: 'false',
        });
        cy.get(ENF_ACTION_SELECT.actionDropdown).click();
        cy.get(ENF_ACTION_SELECT.actionDropdownOptions)
          .should('contain.text', 'Warrant of Control (WOC)')
          .and('contain.text', 'Warrant of Arrest (WOA)')
          .and('not.contain.text', 'PGPAY')
          .and('not.contain.text', 'NAWT');
        cy.get(ENF_ACTION_SELECT.actionDropdownOptions).contains('Warrant of Control').click();
        cy.get(ENF_ACTION_SELECT.continueButton).click();
        cy.wait('@getWarrantOfControlResult');
        cy.get(ENF_ACTION_SELECT.pageTitle).should('contain.text', 'Warrant of Control');
        cy.get(ENF_ACTION_ADD.reasonInput).should('be.visible');
      },
    );
  },
);

import { provideHttpClient } from '@angular/common/http';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { mount } from 'cypress/angular';
import { BehaviorSubject, NEVER } from 'rxjs';
import { AppComponent } from 'src/app/app.component';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { OPAL_USER_STATE_MOCK } from '@hmcts/opal-frontend-common/services/opal-user-service/mocks';
import { SessionService } from '@hmcts/opal-frontend-common/services/session-service';
import { AppInsightsService } from '@hmcts/opal-frontend-common/services/app-insights-service';
import { LaunchDarklyService } from '@hmcts/opal-frontend-common/services/launch-darkly-service';
import { PermissionsService } from '@hmcts/opal-frontend-common/services/permissions-service';
import { DashboardComponent } from 'src/app/pages/dashboard/dashboard.component';
import { PrimaryNavigationLocators as PrimaryNav } from '../../../shared/selectors/primary-navigation.locators';
import {
  RELEASE_1A_FEATURE_FLAG,
  RELEASE_1C_ADMINISTRATION_FEATURE_FLAG,
  RELEASE_1C_FINANCIAL_MOVEMENTS_FEATURE_FLAG,
  RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG,
  RELEASE_1C_AUTO_ENFORCEMENT_CONFIG_FEATURE_FLAG,
} from '@app/flows/fines/constants/release-feature-flags.constant';
import { FINES_PERMISSIONS } from 'src/app/constants/fines-permissions.constant';
import { FINES_DASHBOARD_ROUTING_PATHS } from 'src/app/flows/fines/constants/fines-dashboard-routing-paths.constant';
import { FINES_ROUTING_PATHS } from 'src/app/flows/fines/routing/constants/fines-routing-paths.constant';

const NAVIGATION_JIRA_LABEL = '@JIRA-LABEL:primary-nav-and-dashboards';
const RELEASE_1C_STORY_TAG = '@JIRA-STORY:PO-7266';
const RELEASE_1C_EPIC_TAG = '@JIRA-EPIC:PO-3685';
const AUTO_ENFORCEMENT_CONFIGURATION_LINK = '#autoEnforcementConfigurationLink';
const FIXED_PENALTY_UPLOADS_LINK = '#finesFpuLink';

type FeatureFlags = Record<string, boolean>;

const DEFAULT_RELEASE_FEATURE_FLAGS = {
  [RELEASE_1C_AUTO_ENFORCEMENT_CONFIG_FEATURE_FLAG]: true,
  [RELEASE_1C_ADMINISTRATION_FEATURE_FLAG]: true,
  [RELEASE_1C_FINANCIAL_MOVEMENTS_FEATURE_FLAG]: true,
};

const createUserState = () => {
  const userState = structuredClone(OPAL_USER_STATE_MOCK);

  userState.business_unit_users = userState.business_unit_users.map((businessUnitUser) => ({
    ...businessUnitUser,
    permissions: [
      {
        permission_id: FINES_PERMISSIONS['process-and-allocate-payments'],
        permission_name: 'Process and Allocate Payments',
      },
      {
        permission_id: FINES_PERMISSIONS['operational-report-by-enforcement'],
        permission_name: 'Permission',
      },
    ],
  }));

  return userState;
};

const setupAppComponent = (featureFlags: FeatureFlags) =>
  mount(AppComponent, {
    providers: [
      provideHttpClient(),
      provideRouter([]),
      {
        provide: GlobalStore,
        useFactory: () => {
          const store = new GlobalStore();
          store.setAuthenticated(true);
          store.setUserState(createUserState());
          store.setFeatureFlags({ ...DEFAULT_RELEASE_FEATURE_FLAGS, ...featureFlags });
          return store;
        },
      },
      {
        provide: SessionService,
        useValue: {
          getTokenExpiry: () => NEVER,
        },
      },
      {
        provide: AppInsightsService,
        useValue: {
          logPageView: () => null,
        },
      },
      {
        provide: LaunchDarklyService,
        useValue: {
          initializeLaunchDarklyClient: () => null,
          initializeLaunchDarklyFlags: () => Promise.resolve(),
          initializeLaunchDarklyChangeListener: () => null,
        },
      },
    ],
  });

const setupDashboardComponent = (
  dashboardType: string,
  featureFlags: FeatureFlags,
  permissionIds = [FINES_PERMISSIONS['operational-report-by-enforcement']],
) => {
  const dashboardTypeParamMapSubject = new BehaviorSubject(convertToParamMap({ dashboardType }));

  return mount(DashboardComponent, {
    providers: [
      provideRouter([]),
      {
        provide: ActivatedRoute,
        useValue: {
          paramMap: dashboardTypeParamMapSubject.asObservable(),
        },
      },
      {
        provide: PermissionsService,
        useValue: {
          getUniquePermissions: () => permissionIds,
        },
      },
      {
        provide: GlobalStore,
        useValue: {
          userState: () => null,
          featureFlags: () => ({ ...DEFAULT_RELEASE_FEATURE_FLAGS, ...featureFlags }),
        },
      },
    ],
  }).then(({ fixture }) => {
    const router = fixture.componentRef.injector.get(Router);
    cy.stub(router, 'navigateByUrl').callsFake(() => Promise.resolve(true));
    fixture.detectChanges();
  });
};

describe(
  'Release1cAdministrationAndFinancialMovements',
  { tags: [NAVIGATION_JIRA_LABEL, RELEASE_1C_STORY_TAG, RELEASE_1C_EPIC_TAG] },
  () => {
    it(
      'shows Administration and Finance in the primary navigation when both flags are enabled',
      { tags: ['@R1CAdministration', '@JIRA-TEST-KEY:PO-8351'] },
      () => {
        setupAppComponent({});

        cy.get(PrimaryNav.container).should('exist');
        cy.get(PrimaryNav.itemByText(PrimaryNav.labels.administration)).should('exist');
        cy.get(PrimaryNav.itemByText(PrimaryNav.labels.finance)).should('exist');
      },
    );

    it(
      'hides Administration and Finance from the primary navigation when both flags are disabled',
      { tags: ['@R1CAdministrationOff', '@JIRA-TEST-KEY:PO-8352'] },
      () => {
        setupAppComponent({
          [RELEASE_1C_ADMINISTRATION_FEATURE_FLAG]: false,
          [RELEASE_1C_FINANCIAL_MOVEMENTS_FEATURE_FLAG]: false,
        });

        cy.get(PrimaryNav.container).should('exist');
        cy.get(PrimaryNav.itemByText(PrimaryNav.labels.administration)).should('not.exist');
        cy.get(PrimaryNav.itemByText(PrimaryNav.labels.finance)).should('not.exist');
      },
    );

    it(
      'shows the Administration dashboard when release-1c-administration is enabled',
      { tags: ['@R1CAdministration', '@JIRA-TEST-KEY:PO-8353'] },
      () => {
        setupDashboardComponent(FINES_DASHBOARD_ROUTING_PATHS.children.administration, {}, [
          FINES_PERMISSIONS['auto-enforcement'],
        ]);

        cy.contains('h1', 'Administration').should('be.visible');
        cy.get(AUTO_ENFORCEMENT_CONFIGURATION_LINK).should('be.visible');
      },
    );

    it(
      'shows a single Auto-enforcement configuration link for users with Auto-enforcement permission',
      { tags: ['@R1CAdministration', '@JIRA-STORY:PO-2460'] },
      () => {
        setupDashboardComponent(FINES_DASHBOARD_ROUTING_PATHS.children.administration, {}, [
          FINES_PERMISSIONS['auto-enforcement'],
        ]);

        cy.get(AUTO_ENFORCEMENT_CONFIGURATION_LINK)
          .should('have.length', 1)
          .and('be.visible')
          .and('contain.text', 'Auto-enforcement configuration')
          .and(
            'have.attr',
            'href',
            `/${FINES_ROUTING_PATHS.root}/${FINES_ROUTING_PATHS.children.aec.root}/${FINES_ROUTING_PATHS.children.aec.children['config']}`,
          );
      },
    );

    it(
      'hides the Auto-enforcement configuration link when the user does not have Auto-enforcement permission',
      { tags: ['@R1CAdministration', '@JIRA-STORY:PO-2460'] },
      () => {
        setupDashboardComponent(FINES_DASHBOARD_ROUTING_PATHS.children.administration, {}, []);

        cy.get(AUTO_ENFORCEMENT_CONFIGURATION_LINK).should('not.exist');
        cy.contains('a', 'Auto-enforcement configuration').should('not.exist');
      },
    );

    it(
      'AC1, AC2, AC3. shows one Fixed Penalty Uploads link with the required permission',
      { tags: ['@R1CAdministration', '@JIRA-STORY:PO-9754', '@JIRA-EPIC:PO-7459'] },
      () => {
        setupDashboardComponent(
          FINES_DASHBOARD_ROUTING_PATHS.children.accounts,
          {
            [RELEASE_1A_FEATURE_FLAG]: true,
            [RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG]: true,
          },
          [FINES_PERMISSIONS['publish-fixed-penalty']],
        );

        cy.get(FIXED_PENALTY_UPLOADS_LINK)
          .should('have.length', 1)
          .and('be.visible')
          .and('contain.text', 'Fixed penalty uploads')
          .and('have.attr', 'href', '/fines/accounts/fixed-penalty-uploads');
      },
    );

    it(
      'AC3. hides the Fixed Penalty Uploads link when the required permission is missing',
      { tags: ['@R1CAdministration', '@JIRA-STORY:PO-9754', '@JIRA-EPIC:PO-7459'] },
      () => {
        setupDashboardComponent(
          FINES_DASHBOARD_ROUTING_PATHS.children.accounts,
          {
            [RELEASE_1A_FEATURE_FLAG]: true,
            [RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG]: true,
          },
          [],
        );

        cy.get(FIXED_PENALTY_UPLOADS_LINK).should('not.exist');
        cy.contains('a', 'Fixed penalty uploads').should('not.exist');
      },
    );

    it(
      'AC3. hides the Fixed Penalty Uploads link when banking interfaces are disabled',
      { tags: ['@R1CAdministration', '@JIRA-STORY:PO-9754', '@JIRA-EPIC:PO-7459'] },
      () => {
        setupDashboardComponent(
          FINES_DASHBOARD_ROUTING_PATHS.children.accounts,
          {
            [RELEASE_1A_FEATURE_FLAG]: true,
            [RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG]: false,
          },
          [FINES_PERMISSIONS['publish-fixed-penalty']],
        );

        cy.get(FIXED_PENALTY_UPLOADS_LINK).should('not.exist');
      },
    );

    it(
      'hides Administration dashboard content when release-1c-administration is disabled',
      { tags: ['@R1CAdministrationOff', '@JIRA-TEST-KEY:PO-8354'] },
      () => {
        setupDashboardComponent(
          FINES_DASHBOARD_ROUTING_PATHS.children.administration,
          { [RELEASE_1C_ADMINISTRATION_FEATURE_FLAG]: false },
          [FINES_PERMISSIONS['auto-enforcement']],
        );

        cy.contains('h1', 'Administration').should('be.visible');
        cy.get(AUTO_ENFORCEMENT_CONFIGURATION_LINK).should('not.exist');
      },
    );

    it(
      'shows the Finance dashboard content when release-1c-financial-movements is enabled',
      { tags: ['@R1CFinancialMovements', '@JIRA-TEST-KEY:PO-8355'] },
      () => {
        setupDashboardComponent(FINES_DASHBOARD_ROUTING_PATHS.children.finance, {}, [
          FINES_PERMISSIONS['process-and-allocate-payments'],
        ]);

        cy.contains('h1', 'Finance').should('be.visible');
        cy.contains('h2', 'Cash').should('be.visible');
        cy.get('#automaticCashInputLink').should('be.visible').and('contain.text', 'Automatic Cash Input');
      },
    );

    it(
      'hides Finance dashboard content when release-1c-financial-movements is disabled',
      { tags: ['@R1CFinancialMovementsOff', '@JIRA-TEST-KEY:PO-8356'] },
      () => {
        setupDashboardComponent(FINES_DASHBOARD_ROUTING_PATHS.children.finance, {
          [RELEASE_1C_FINANCIAL_MOVEMENTS_FEATURE_FLAG]: false,
        });

        cy.contains('h1', 'Finance').should('be.visible');
        cy.contains('h2', 'Cash').should('not.exist');
        cy.get('#automaticCashInputLink').should('not.exist');
      },
    );
  },
);

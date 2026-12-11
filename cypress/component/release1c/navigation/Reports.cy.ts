import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { mount } from 'cypress/angular';
import { PermissionsService } from '@hmcts/opal-frontend-common/services/permissions-service';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { BehaviorSubject, of } from 'rxjs';
import { OpalUserService } from '@hmcts/opal-frontend-common/services/opal-user-service';
import { FINES_PERMISSIONS } from 'src/app/constants/fines-permissions.constant';
import { OpalFines } from 'src/app/flows/fines/services/opal-fines-service/opal-fines.service';
import { FinesReportsSummaryListComponent } from 'src/app/flows/fines/fines-reports/fines-reports-summary-list/fines-reports-summary-list.component';
import { FinesReportsStore } from 'src/app/flows/fines/fines-reports/stores/fines-reports.store';
import { FINES_REPORTS_SUMMARY_LIST_ROUTING_PATHS } from 'src/app/flows/fines/fines-reports/fines-reports-summary-list/routing/constants/fines-reports-summary-list-routing-paths.constant';
import { FINES_REPORTS_ROUTING_PATHS } from 'src/app/flows/fines/fines-reports/routing/constants/fines-reports-routing-paths.constant';
import { FINES_DASHBOARD_ROUTING_PATHS } from 'src/app/flows/fines/constants/fines-dashboard-routing-paths.constant';
import { FINES_ROUTING_PATHS } from 'src/app/flows/fines/routing/constants/fines-routing-paths.constant';
import { DashboardComponent } from 'src/app/pages/dashboard/dashboard.component';
import { ReportsLocators as L } from '../../../shared/selectors/reports.locators';
import {
  RELEASE_1A_FEATURE_FLAG,
  RELEASE_1C_WRITE_OFF_FEATURE_FLAG,
  RELEASE_1C_ENFORCEMENT_OPERATIONAL_REPORTING_FEATURE_FLAG,
  RELEASE_1C_ADMINISTRATION_FEATURE_FLAG,
  RELEASE_1C_FINANCIAL_MOVEMENTS_FEATURE_FLAG,
} from 'src/app/flows/fines/constants/release-feature-flags.constant';

const REPORTS_JIRA_LABEL = '@JIRA-LABEL:primary-nav-and-dashboards';
const REPORTS_STORY_TAG = '@JIRA-STORY:PO-2613';
const REPORTS_EPIC_TAG = '@JIRA-EPIC:PO-2627';
const RELEASE_1C_STORY_TAG = '@JIRA-STORY:PO-3758';
const RELEASE_1C_EPIC_TAG = '@JIRA-EPIC:PO-3685';
const buildTags = (...tags: string[]) => [
  ...tags,
  ...(tags.includes('@R1CEnforcementOperationalReportingOff') ? [] : ['@R1CEnforcementOperationalReporting']),
];
const DEFAULT_RELEASE_FEATURE_FLAGS = {
  [RELEASE_1A_FEATURE_FLAG]: true,
  [RELEASE_1C_WRITE_OFF_FEATURE_FLAG]: true,
  [RELEASE_1C_ENFORCEMENT_OPERATIONAL_REPORTING_FEATURE_FLAG]: true,
  [RELEASE_1C_ADMINISTRATION_FEATURE_FLAG]: true,
  [RELEASE_1C_FINANCIAL_MOVEMENTS_FEATURE_FLAG]: true,
};

interface IComponentProperties {
  permissionIds: number[];
  dashboardType: string;
  featureFlags: Record<string, boolean>;
}

interface ISummaryListComponentProperties {
  reportId: string;
}

type MockActivatedRoute = {
  snapshot: {
    paramMap: ReturnType<typeof convertToParamMap>;
    data: typeof summaryListRouteData;
  };
  paramMap: BehaviorSubject<ReturnType<typeof convertToParamMap>>;
  data: BehaviorSubject<typeof summaryListRouteData>;
  parent: {
    snapshot: {
      paramMap: ReturnType<typeof convertToParamMap>;
    };
    paramMap: BehaviorSubject<ReturnType<typeof convertToParamMap>>;
  } | null;
};

const operationalReportPermissions = [
  FINES_PERMISSIONS['operational-report-by-enforcement'],
  FINES_PERMISSIONS['operational-report-by-payments'],
];

const componentProperties: IComponentProperties = {
  permissionIds: operationalReportPermissions,
  dashboardType: FINES_DASHBOARD_ROUTING_PATHS.children.reports,
  featureFlags: DEFAULT_RELEASE_FEATURE_FLAGS,
};

const summaryListComponentProperties: ISummaryListComponentProperties = {
  reportId: FINES_REPORTS_SUMMARY_LIST_ROUTING_PATHS.children.yourReports,
};

const summaryListRouteData = {
  businessUnits: {
    refData: [],
  },
  reportMetadata: {
    report_id: FINES_REPORTS_SUMMARY_LIST_ROUTING_PATHS.children.operationalReportsByEnforcement,
    report_title: 'Operational reports (by enforcement)',
    can_manually_create: true,
  },
  reportInstances: {
    report_instances: [],
    count: 0,
  },
};

const reportsSummaryListPath = (reportId: string) =>
  `/${FINES_ROUTING_PATHS.root}/${FINES_REPORTS_ROUTING_PATHS.root}/${reportId}/${FINES_REPORTS_ROUTING_PATHS.children.summaryList}`;

describe(
  'Reports dashboard navigation',
  {
    tags: [REPORTS_STORY_TAG, REPORTS_EPIC_TAG, RELEASE_1C_STORY_TAG, RELEASE_1C_EPIC_TAG, REPORTS_JIRA_LABEL],
  },
  () => {
    const setupDashboardComponent = (props: IComponentProperties = componentProperties) => {
      const dashboardTypeParamMapSubject = new BehaviorSubject(
        convertToParamMap({ dashboardType: props.dashboardType }),
      );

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
              getUniquePermissions: cy.stub().returns(props.permissionIds),
            },
          },
          {
            provide: GlobalStore,
            useValue: {
              userState: () => null,
              featureFlags: () => ({ ...DEFAULT_RELEASE_FEATURE_FLAGS, ...props.featureFlags }),
            },
          },
        ],
      }).then(({ fixture }) => {
        const router = fixture.componentRef.injector.get(Router);

        cy.stub(router, 'navigateByUrl')
          .callsFake(() => Promise.resolve(true))
          .as('routerNavigateByUrl');
        cy.wrap(router).as('router');

        fixture.detectChanges();
      });
    };

    const setupSummaryListComponent = (props: ISummaryListComponentProperties = summaryListComponentProperties) => {
      const activatedRoute: MockActivatedRoute = {
        snapshot: {
          paramMap: convertToParamMap({}),
          data: summaryListRouteData,
        },
        paramMap: new BehaviorSubject(convertToParamMap({})),
        data: new BehaviorSubject(summaryListRouteData),
        parent: {
          snapshot: {
            paramMap: convertToParamMap({ reportTypeId: props.reportId }),
          },
          paramMap: new BehaviorSubject(convertToParamMap({ reportTypeId: props.reportId })),
        },
      };

      return mount(FinesReportsSummaryListComponent, {
        providers: [
          provideRouter([]),
          FinesReportsStore,
          {
            provide: ActivatedRoute,
            useValue: activatedRoute,
          },
          {
            provide: OpalFines,
            useValue: {
              getReportInstances: cy.stub().returns(of(summaryListRouteData.reportInstances)),
            },
          },
          {
            provide: OpalUserService,
            useValue: {
              getLoggedInUserState: cy.stub().returns(of({ user_id: 123 })),
            },
          },
        ],
      });
    };

    const commonSetup = () => setupDashboardComponent();

    const setupDashboardWithPermissions = (permissionIds: number[]) =>
      setupDashboardComponent({
        ...componentProperties,
        permissionIds,
      });

    const featureFlagDisabledSetup = () =>
      setupDashboardComponent({
        ...componentProperties,
        featureFlags: {
          [RELEASE_1C_ENFORCEMENT_OPERATIONAL_REPORTING_FEATURE_FLAG]: false,
        },
      });

    const noOperationalPermissionsSetup = () => setupDashboardWithPermissions([]);

    const enforcementPermissionSetup = () =>
      setupDashboardWithPermissions([FINES_PERMISSIONS['operational-report-by-enforcement']]);

    const paymentsPermissionSetup = () =>
      setupDashboardWithPermissions([FINES_PERMISSIONS['operational-report-by-payments']]);

    const setupSummaryListForReport = (reportId: string) =>
      setupSummaryListComponent({
        ...summaryListComponentProperties,
        reportId,
      });

    const yourReportsSummaryListSetup = () =>
      setupSummaryListForReport(FINES_REPORTS_SUMMARY_LIST_ROUTING_PATHS.children.yourReports);

    const operationalReportsByEnforcementSummaryListSetup = () =>
      setupSummaryListForReport(FINES_REPORTS_SUMMARY_LIST_ROUTING_PATHS.children.operationalReportsByEnforcement);

    const operationalReportsByPaymentsSummaryListSetup = () =>
      setupSummaryListForReport(FINES_REPORTS_SUMMARY_LIST_ROUTING_PATHS.children.operationalReportsByPayments);

    const assertNavigationTarget = (expectedPath: string) => {
      cy.get('@routerNavigateByUrl').should('have.been.called');
      cy.get('@routerNavigateByUrl')
        .its('lastCall.args.0')
        .then((urlTree) => {
          cy.get('@router').then((router) => {
            const serialisedUrl =
              typeof urlTree === 'string' ? urlTree : (router as unknown as Router).serializeUrl(urlTree);

            expect(serialisedUrl).to.eq(expectedPath);
          });
        });
    };

    it(
      'AC1a AC1b AC1d AC2a AC2b AC2c AC2d shows the Your reports panel and Operational reports links in the correct order',
      { tags: buildTags('@JIRA-TEST-KEY:PO-5251') },
      () => {
        commonSetup();

        cy.contains(L.pageHeader, 'Reports').should('be.visible');
        cy.get(L.yourReportsLink).should('be.visible').and('contain.text', 'View all your reports');
        cy.contains(L.sectionHeading, 'Operational reports').should('be.visible');
        cy.get(L.operationalReportsByEnforcementLink)
          .should('be.visible')
          .and('contain.text', 'Operational reports (by enforcement)');
        cy.get(L.operationalReportsByPaymentsLink)
          .should('be.visible')
          .and('contain.text', 'Operational reports (by payments)');
        cy.get(`${L.operationalReportsByEnforcementLink}, ${L.operationalReportsByPaymentsLink}`).then(($links) => {
          const linkTexts = [...$links].map((link) => link.textContent?.trim());

          expect(linkTexts).to.deep.equal([
            'Operational reports (by enforcement)',
            'Operational reports (by payments)',
          ]);
        });
      },
    );

    it(
      'AC1c routes View all your reports to the Your reports summary list screen',
      { tags: buildTags('@JIRA-TEST-KEY:PO-5252') },
      () => {
        commonSetup();

        cy.get(L.yourReportsLink).click();

        assertNavigationTarget(reportsSummaryListPath(FINES_REPORTS_SUMMARY_LIST_ROUTING_PATHS.children.yourReports));
      },
    );

    it(
      'AC3a routes Operational reports by enforcement to the correct summary list screen',
      { tags: buildTags('@JIRA-TEST-KEY:PO-5253') },
      () => {
        commonSetup();

        cy.get(L.operationalReportsByEnforcementLink).click();

        assertNavigationTarget(
          reportsSummaryListPath(FINES_REPORTS_SUMMARY_LIST_ROUTING_PATHS.children.operationalReportsByEnforcement),
        );
      },
    );

    it(
      'AC3b routes Operational reports by payments to the correct summary list screen',
      { tags: buildTags('@JIRA-TEST-KEY:PO-5254') },
      () => {
        commonSetup();

        cy.get(L.operationalReportsByPaymentsLink).click();

        assertNavigationTarget(
          reportsSummaryListPath(FINES_REPORTS_SUMMARY_LIST_ROUTING_PATHS.children.operationalReportsByPayments),
        );
      },
    );

    it('AC1c renders the Your reports summary list heading', { tags: buildTags('@JIRA-TEST-KEY:PO-5255') }, () => {
      yourReportsSummaryListSetup();

      cy.contains(L.pageHeader, 'Your reports').should('be.visible');
    });

    it(
      'AC3a renders the Operational reports by enforcement summary list heading',
      { tags: buildTags('@JIRA-TEST-KEY:PO-5256') },
      () => {
        operationalReportsByEnforcementSummaryListSetup();

        cy.contains(L.pageHeader, 'Operational reports (by enforcement)').should('be.visible');
      },
    );

    it(
      'AC3b renders the Operational reports by payments summary list heading',
      { tags: buildTags('@JIRA-TEST-KEY:PO-5257') },
      () => {
        operationalReportsByPaymentsSummaryListSetup();

        cy.contains(L.pageHeader, 'Operational reports (by payments)').should('be.visible');
      },
    );

    it(
      'AC4d hides the Operational reports group when the user has no operational report permissions',
      { tags: buildTags('@JIRA-TEST-KEY:PO-5258') },
      () => {
        noOperationalPermissionsSetup();

        cy.contains(L.pageHeader, 'Reports').should('be.visible');
        cy.get(L.yourReportsLink).should('be.visible');
        cy.contains(L.sectionHeading, 'Operational reports').should('not.exist');
        cy.get(L.operationalReportsByEnforcementLink).should('not.exist');
        cy.get(L.operationalReportsByPaymentsLink).should('not.exist');
      },
    );

    it(
      'hides the Reports dashboard entry points when release-1c enforcement operational reporting is disabled',
      {
        tags: buildTags(
          '@JIRA-STORY:PO-3758',
          '@JIRA-EPIC:PO-3685',
          '@R1CEnforcementOperationalReportingOff',
          '@JIRA-TEST-KEY:PO-8680',
        ),
      },
      () => {
        featureFlagDisabledSetup();

        cy.contains(L.pageHeader, 'Reports').should('be.visible');
        cy.get(L.yourReportsLink).should('not.exist');
        cy.contains(L.sectionHeading, 'Operational reports').should('not.exist');
        cy.get(L.operationalReportsByEnforcementLink).should('not.exist');
        cy.get(L.operationalReportsByPaymentsLink).should('not.exist');
      },
    );

    it(
      'shows the Reports dashboard entry points when release-1c enforcement operational reporting is enabled',
      { tags: buildTags('@JIRA-TEST-KEY:PO-8681') },
      () => {
        commonSetup();

        cy.contains(L.pageHeader, 'Reports').should('be.visible');
        cy.get(L.yourReportsLink).should('be.visible').and('contain.text', 'View all your reports');
        cy.contains(L.sectionHeading, 'Operational reports').should('be.visible');
        cy.get(L.operationalReportsByEnforcementLink)
          .should('be.visible')
          .and('contain.text', 'Operational reports (by enforcement)');
        cy.get(L.operationalReportsByPaymentsLink)
          .should('be.visible')
          .and('contain.text', 'Operational reports (by payments)');
      },
    );

    it(
      'navigates to the operational reports by enforcement summary list when release-1c enforcement operational reporting is enabled',
      { tags: buildTags('@JIRA-TEST-KEY:PO-8682') },
      () => {
        commonSetup();

        cy.get(L.operationalReportsByEnforcementLink).click();
        assertNavigationTarget(
          reportsSummaryListPath(FINES_REPORTS_SUMMARY_LIST_ROUTING_PATHS.children.operationalReportsByEnforcement),
        );
      },
    );

    it(
      'navigates to the operational reports by payments summary list when release-1c enforcement operational reporting is enabled',
      { tags: buildTags('@JIRA-TEST-KEY:PO-8683') },
      () => {
        commonSetup();

        cy.get(L.operationalReportsByPaymentsLink).click();
        assertNavigationTarget(
          reportsSummaryListPath(FINES_REPORTS_SUMMARY_LIST_ROUTING_PATHS.children.operationalReportsByPayments),
        );
      },
    );

    it(
      'AC4a AC4c shows only the enforcement link and keeps the Operational reports heading visible',
      { tags: buildTags('@JIRA-TEST-KEY:PO-5259') },
      () => {
        enforcementPermissionSetup();

        cy.contains(L.sectionHeading, 'Operational reports').should('be.visible');
        cy.get(L.operationalReportsByEnforcementLink)
          .should('be.visible')
          .and('contain.text', 'Operational reports (by enforcement)');
        cy.get(L.operationalReportsByPaymentsLink).should('not.exist');
      },
    );

    it(
      'AC4b AC4c shows only the payments link and keeps the Operational reports heading visible',
      { tags: buildTags('@JIRA-TEST-KEY:PO-5260') },
      () => {
        paymentsPermissionSetup();

        cy.contains(L.sectionHeading, 'Operational reports').should('be.visible');
        cy.get(L.operationalReportsByPaymentsLink)
          .should('be.visible')
          .and('contain.text', 'Operational reports (by payments)');
        cy.get(L.operationalReportsByEnforcementLink).should('not.exist');
      },
    );
  },
);

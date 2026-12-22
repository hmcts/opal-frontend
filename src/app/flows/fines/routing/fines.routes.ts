import { Routes } from '@angular/router';
import { routing as macRouting } from '../fines-mac/routing/fines-mac.routes';
import { routing as draftRouting } from '../fines-draft/routing/fines-draft.routes';
import { routing as accRouting } from '../fines-acc/routing/fines-acc.routes';
import { routing as saRouting } from '../fines-sa/routing/fines-sa.routes';
import { routing as aecRouting } from '../fines-aec/routing/fines-aec.routes';
import { routing as consolidationRouting } from '../fines-con/routing/fines-con.routes';
import { routing as reportingRouting } from '../fines-reports/routing/fines-reports.routes';
import { routing as manualCashInputRouting } from '../fines-mci/routing/fines-mci.routes';
import { routing as autoPaymentInRouting } from '../fines-api/routing/fines-api.routes';
import { routing as financeRouting } from '../fines-finance/routing/fines-finance.routes';
import { routing as fixedPenaltyUploadsRouting } from '../fines-fpu/routing/fines-fpu.routes';
import { routing as suspenseItemRouting } from '../fines-suspense-item/routing/fines-suspense-item.routes';
import { FINES_ROUTING_PATHS } from '@routing/fines/constants/fines-routing-paths.constant';
import { authGuard } from '@hmcts/opal-frontend-common/guards/auth';
import { canDeactivateGuard } from '@hmcts/opal-frontend-common/guards/can-deactivate';
import { accountGuard } from '@hmcts/opal-frontend-common/guards/account';
import { featureFlagRedirectGuard } from '@hmcts/opal-frontend-common/guards/feature-flag';
import { routePermissionsGuard } from '@hmcts/opal-frontend-common/guards/route-permissions';
import { provideHttpClient, withFetch, withInterceptors, withInterceptorsFromDi } from '@angular/common/http';
import { contentDigestInterceptor } from '@hmcts/opal-frontend-common/interceptors/content-digest';
import { FINES_PERMISSIONS } from '@app/constants/fines-permissions.constant';
import { FINES_ROLE_MAPPING_UPLOAD_PATH } from '../fines-role-mapping-upload/constants/fines-role-mapping-upload-path.constant';
import { TitleResolver } from '@hmcts/opal-frontend-common/resolvers/title';
import { FINES_SA_ROUTING_TITLES } from '../fines-sa/routing/constants/fines-sa-routing-titles.constant';
import { FINES_SA_ROUTING_PATHS } from '../fines-sa/routing/constants/fines-sa-routing-paths.constant';
import { dashboardTypeGuard } from './guards/dashboard-type/dashboard-type.guard';
import { routing as searchRouting } from '../fines-sa/fines-sa-search/routing/fines-sa-search.routes';
import { FINES_DASHBOARD_ROUTING_PATHS } from '../constants/fines-dashboard-routing-paths.constant';
import { finesSaFlowStateGuard } from '../fines-sa/guards/fines-sa-flow-state/fines-sa-flow-state.guard';
import {
  finesSaCompanyDefendantAccountsResolver,
  finesSaIndividualDefendantAccountsResolver,
} from '../fines-sa/routing/resolvers/fines-sa-defendant-accounts/fines-sa-defendant-accounts.resolver';
import { finesSaMinorCreditorAccountsResolver } from '../fines-sa/routing/resolvers/fines-sa-minor-creditor-accounts/fines-sa-minor-creditor-accounts.resolver';
import { dashboardLandingGuard } from './guards/dashboard-landing/dashboard-landing.guard';
import { finesSectionPermissionsGuard } from './guards/fines-section-permissions/fines-section-permissions.guard';
import { PRIMARY_NAV_HIDDEN_ROUTE_DATA } from '@app/constants/route-data.constant';
import { IS_LEGACY_MODE_FEATURE_FLAG } from '../constants/environment-feature-flags.constant';
import {
  RELEASE_1A_FEATURE_FLAG,
  RELEASE_1A_1_3_FEATURE_FLAG,
  RELEASE_1B_FEATURE_FLAG,
  RELEASE_1C_WRITE_OFF_FEATURE_FLAG,
  RELEASE_1C_ENFORCEMENT_OPERATIONAL_REPORTING_FEATURE_FLAG,
  RELEASE_1C_PAYMENT_FEATURE_FLAG,
  RELEASE_1C_SUSPENSE_FEATURE_FLAG,
  RELEASE_1C_FINANCIAL_MOVEMENTS_FEATURE_FLAG,
  RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG,
} from '../constants/release-feature-flags.constant';

export const release1aFeatureFlagGuard = featureFlagRedirectGuard(RELEASE_1A_FEATURE_FLAG);
export const release1bFeatureFlagGuard = featureFlagRedirectGuard(RELEASE_1B_FEATURE_FLAG);
export const release1cWriteOffFeatureFlagGuard = featureFlagRedirectGuard(RELEASE_1C_WRITE_OFF_FEATURE_FLAG);
export const release1cEnforcementOperationalReportingFeatureFlagGuard = featureFlagRedirectGuard(
  RELEASE_1C_ENFORCEMENT_OPERATIONAL_REPORTING_FEATURE_FLAG,
);
export const release1cFinancialMovementsFeatureFlagGuard = featureFlagRedirectGuard(
  RELEASE_1C_FINANCIAL_MOVEMENTS_FEATURE_FLAG,
);
export const release1cPaymentFeatureFlagGuard = featureFlagRedirectGuard(RELEASE_1C_PAYMENT_FEATURE_FLAG);
export const release1cBankingInterfacesFeatureFlagGuard = featureFlagRedirectGuard(
  RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG,
);

export const release1cSuspenseFeatureFlagGuard = featureFlagRedirectGuard(RELEASE_1C_SUSPENSE_FEATURE_FLAG);

export const finesRouting: Routes = [
  {
    path: FINES_ROUTING_PATHS.root,
    redirectTo: `${FINES_ROUTING_PATHS.root}/${FINES_DASHBOARD_ROUTING_PATHS.root}`,
    pathMatch: 'full',
  },
  {
    path: FINES_ROUTING_PATHS.root,
    loadComponent: () => import('../fines.component').then((c) => c.FinesComponent),
    canActivateChild: [accountGuard],
    children: [
      {
        path: FINES_DASHBOARD_ROUTING_PATHS.root,
        loadComponent: () => import('../../../pages/dashboard/dashboard.component').then((c) => c.DashboardComponent),
        canActivate: [authGuard, dashboardLandingGuard],
        pathMatch: 'full',
      },
      {
        path: `${FINES_DASHBOARD_ROUTING_PATHS.root}/${FINES_DASHBOARD_ROUTING_PATHS.children.search}`,
        loadComponent: () => import('../fines-sa/fines-sa.component').then((c) => c.FinesSaComponent),
        children: [
          {
            path: FINES_SA_ROUTING_PATHS.children.results,
            loadComponent: () =>
              import('../fines-sa/fines-sa-results/fines-sa-results.component').then((c) => c.FinesSaResultsComponent),
            canActivate: [authGuard, finesSaFlowStateGuard],
            data: {
              title: FINES_SA_ROUTING_TITLES.children.results,
            },
            resolve: {
              title: TitleResolver,
              individualAccounts: finesSaIndividualDefendantAccountsResolver,
              companyAccounts: finesSaCompanyDefendantAccountsResolver,
              minorCreditorAccounts: finesSaMinorCreditorAccountsResolver,
            },
          },
          {
            path: '',
            loadComponent: () =>
              import('../fines-sa/fines-sa-search/fines-sa-search.component').then((c) => c.FinesSaSearchComponent),
            children: searchRouting,
            canActivate: [authGuard],
            canDeactivate: [canDeactivateGuard],
            data: {
              title: FINES_SA_ROUTING_TITLES.children.search,
            },
            resolve: {
              title: TitleResolver,
            },
          },
        ],
        canActivate: [authGuard, finesSectionPermissionsGuard],
        data: {
          sectionKey: FINES_DASHBOARD_ROUTING_PATHS.children.search,
        },
      },
      {
        path: `${FINES_DASHBOARD_ROUTING_PATHS.root}/:dashboardType`,
        loadComponent: () => import('../../../pages/dashboard/dashboard.component').then((c) => c.DashboardComponent),
        canActivate: [authGuard, dashboardTypeGuard, finesSectionPermissionsGuard],
      },
      {
        path: FINES_ROUTING_PATHS.children.mci.root,
        loadComponent: () => import('../fines-mci/fines-mci.component').then((c) => c.FinesMciComponent),
        children: manualCashInputRouting,
        canActivate: [authGuard, release1cFinancialMovementsFeatureFlagGuard, finesSectionPermissionsGuard],
        data: {
          sectionKey: FINES_DASHBOARD_ROUTING_PATHS.children.finance,
        },
      },
      {
        path: FINES_ROUTING_PATHS.children.suspenseItem.root,
        loadComponent: () =>
          import('../fines-suspense-item/fines-suspense-item.component').then((c) => c.FinesSuspenseItemComponent),
        children: suspenseItemRouting,
        canActivate: [authGuard, release1cSuspenseFeatureFlagGuard],
      },
      {
        path: FINES_ROUTING_PATHS.children.autoPaymentIn.root,
        loadComponent: () => import('../fines-api/fines-api.component').then((c) => c.FinesApiComponent),
        children: autoPaymentInRouting,
        canActivate: [
          authGuard,
          release1cPaymentFeatureFlagGuard,
          release1cFinancialMovementsFeatureFlagGuard,
          finesSectionPermissionsGuard,
        ],
        canActivateChild: [release1cPaymentFeatureFlagGuard],
        canDeactivate: [canDeactivateGuard],
        data: {
          sectionKey: FINES_DASHBOARD_ROUTING_PATHS.children.finance,
          ...PRIMARY_NAV_HIDDEN_ROUTE_DATA,
        },
      },
      {
        path: FINES_ROUTING_PATHS.children.mac.root,
        loadComponent: () => import('../fines-mac/fines-mac.component').then((c) => c.FinesMacComponent),
        children: macRouting,
        canActivate: [authGuard, release1aFeatureFlagGuard],
        canActivateChild: [release1aFeatureFlagGuard],
        canDeactivate: [canDeactivateGuard],
        data: {
          ...PRIMARY_NAV_HIDDEN_ROUTE_DATA,
        },
      },
      {
        path: FINES_ROUTING_PATHS.children.draft.root,
        loadComponent: () => import('../fines-draft/fines-draft.component').then((c) => c.FinesDraftComponent),
        children: draftRouting,
        canActivate: [authGuard, release1aFeatureFlagGuard, finesSectionPermissionsGuard],
        canActivateChild: [release1aFeatureFlagGuard],
        data: {
          sectionKey: FINES_DASHBOARD_ROUTING_PATHS.children.accounts,
        },
      },
      {
        path: FINES_ROUTING_PATHS.children.fpu.root,
        loadComponent: () => import('../fines-fpu/fines-fpu.component').then((c) => c.FinesFpuComponent),
        children: fixedPenaltyUploadsRouting,
        canActivate: [authGuard, finesSectionPermissionsGuard],
        canDeactivate: [canDeactivateGuard],
        data: {
          sectionKey: FINES_DASHBOARD_ROUTING_PATHS.children.accounts,
        },
      },
      {
        path: FINES_ROUTING_PATHS.children.acc.root,
        loadComponent: () => import('../fines-acc/fines-acc.component').then((c) => c.FinesAccComponent),
        children: accRouting,
        canActivate: [authGuard, release1bFeatureFlagGuard],
        canActivateChild: [release1bFeatureFlagGuard],
      },
      {
        path: FINES_ROUTING_PATHS.children.sa.root,
        loadComponent: () => import('../fines-sa/fines-sa.component').then((c) => c.FinesSaComponent),
        children: saRouting,
        canActivate: [authGuard, finesSectionPermissionsGuard],
        data: {
          sectionKey: FINES_DASHBOARD_ROUTING_PATHS.children.search,
        },
      },
      {
        path: FINES_ROUTING_PATHS.children.con.root,
        loadComponent: () => import('../fines-con/fines-con.component').then((c) => c.FinesConComponent),
        children: consolidationRouting,
        canActivate: [authGuard, release1cWriteOffFeatureFlagGuard, finesSectionPermissionsGuard],
        canActivateChild: [release1cWriteOffFeatureFlagGuard],
        data: {
          sectionKey: FINES_DASHBOARD_ROUTING_PATHS.children.accounts,
          ...PRIMARY_NAV_HIDDEN_ROUTE_DATA,
        },
      },
      {
        path: FINES_ROUTING_PATHS.children.reports.root,
        loadComponent: () => import('../fines-reports/fines-reports.component').then((c) => c.FinesReportsComponent),
        children: reportingRouting,
        canActivate: [
          authGuard,
          release1cEnforcementOperationalReportingFeatureFlagGuard,
          finesSectionPermissionsGuard,
        ],
        canActivateChild: [release1cEnforcementOperationalReportingFeatureFlagGuard],
        // Recheck section permissions when leaving Cash List for another report under this reused parent.
        runGuardsAndResolvers: 'always',
        data: {
          sectionKey: FINES_DASHBOARD_ROUTING_PATHS.children.reports,
        },
      },
      {
        path: FINES_ROUTING_PATHS.children.aec.root,
        loadComponent: () => import('../fines-aec/fines-aec.component').then((c) => c.FinesAecComponent),
        children: aecRouting,
        canActivate: [authGuard, finesSectionPermissionsGuard],
        data: {
          sectionKey: FINES_DASHBOARD_ROUTING_PATHS.children.administration,
        },
      },
      {
        path: FINES_ROLE_MAPPING_UPLOAD_PATH,
        loadComponent: () =>
          import('../fines-role-mapping-upload/fines-role-mapping-upload.component').then(
            (c) => c.FinesRoleMappingUploadComponent,
          ),
        canActivate: [
          authGuard,
          featureFlagRedirectGuard(RELEASE_1A_1_3_FEATURE_FLAG),
          featureFlagRedirectGuard(IS_LEGACY_MODE_FEATURE_FLAG),
          routePermissionsGuard,
        ],
        data: {
          ...PRIMARY_NAV_HIDDEN_ROUTE_DATA,
          routePermissionId: [FINES_PERMISSIONS['role-mapping']],
          title: 'Upload role mapping file',
        },
        resolve: { title: TitleResolver },
        // Keep upload errors on the form and avoid automatically retrying a write to Blob Storage.
        providers: [
          provideHttpClient(withFetch(), withInterceptors([contentDigestInterceptor]), withInterceptorsFromDi()),
        ],
      },
      {
        path: FINES_ROUTING_PATHS.children.finance.root,
        loadComponent: () => import('../fines-finance/fines-finance.component').then((c) => c.FinesFinanceComponent),
        children: financeRouting,
        canActivate: [authGuard, release1cBankingInterfacesFeatureFlagGuard, finesSectionPermissionsGuard],
        canActivateChild: [release1cBankingInterfacesFeatureFlagGuard],
        data: {
          sectionKey: FINES_DASHBOARD_ROUTING_PATHS.children.finance,
        },
      },
    ],
  },
];

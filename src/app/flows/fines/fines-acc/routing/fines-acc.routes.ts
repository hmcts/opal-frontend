import { Routes } from '@angular/router';
import { FINES_ACC_ROUTING_PATHS } from './constants/fines-acc-routing-paths.constant';
import { routePermissionsGuard } from '@hmcts/opal-frontend-common/guards/route-permissions';
import {
  BUSINESS_UNIT_ID_RESOLVER,
  businessUnitRoutePermissionsGuard,
} from '@hmcts/opal-frontend-common/guards/business-unit-route-permissions';
import { authGuard } from '@hmcts/opal-frontend-common/guards/auth';
import { featureFlagRedirectGuard } from '@hmcts/opal-frontend-common/guards/feature-flag';
import {
  RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG,
  RELEASE_1C_WRITE_OFF_FEATURE_FLAG,
} from '../../constants/release-feature-flags.constant';
import { FINES_PERMISSIONS } from '../../../../constants/fines-permissions.constant';
import { TitleResolver } from '@hmcts/opal-frontend-common/resolvers/title';
import { PAGES_ROUTING_PATHS } from '@routing/pages/constants/routing-paths.constant';
import { defendantAccountHeadingResolver } from './resolvers/defendant-account-heading.resolver';
import { defendantAccountAtAGlanceResolver } from './resolvers/defendant-account-at-a-glance.resolver';
import { finesAccStateGuard } from './guards/fines-acc-state-guard/fines-acc-state.guard';
import { canDeactivateGuard } from '@hmcts/opal-frontend-common/guards/can-deactivate';
import { FINES_ACC_DEFENDANT_ROUTING_PATHS } from './constants/fines-acc-defendant-routing-paths.constant';
import { FINES_ACC_DEFENDANT_ROUTING_TITLES } from './constants/fines-acc-defendant-routing-titles.constant';
import { FINES_ACC_MINOR_CREDITOR_ROUTING_PATHS } from './constants/fines-acc-minor-creditor-routing-paths.constant';
import { FINES_ACC_MINOR_CREDITOR_ROUTING_TITLES } from './constants/fines-acc-minor-creditor-routing-titles.constant';
import { FINES_ACC_MAJOR_CREDITOR_ROUTING_PATHS } from './constants/fines-acc-major-creditor-routing-paths.constant';
import { FINES_ACC_MAJOR_CREDITOR_ROUTING_TITLES } from './constants/fines-acc-major-creditor-routing-titles.constant';
import { defendantAccountPartyResolver } from './resolvers/defendant-account-party.resolver';
import { defendantAccountPaymentTermsLatestResolver } from './resolvers/defendant-account-payment-terms-latest.resolver';
import { minorCreditorAccountHeadingResolver } from './resolvers/defendant-minor-creditor-heading.resolver';
import { fetchResultsWithParamsResolver } from '../../routing/resolvers/fetch-results-with-params-resolver/fetch-results-with-params.resolver';
import { IOpalFinesResultsParams } from '../../services/opal-fines-service/interfaces/opal-fines-results-params.interface';
import { fetchLocalJusticeAreasResolver } from '../../routing/resolvers/fetch-results-with-params-resolver/fetch-ljas.resolver';
import { fetchEnforcersResolver } from '../../routing/resolvers/fetch-results-with-params-resolver/fetch-enforcers.resolver';
import { FINES_ACC_ENF_OVERRIDE_ADD_CHANGE_ROUTING_TITLES } from '../fines-acc-enf-override-add-change/constants/fines-acc-enf-override-add-change-routing-titles.constant';
import { FINES_ACC_ENF_OVERRIDE_ADD_CHANGE_ROUTING_PATHS } from '../fines-acc-enf-override-add-change/constants/fines-acc-enf-override-add-change-routing-paths.constant';
import { defendantAccountEnforcementStatusResolver } from './resolvers/defendant-account-enforcement-status.resolver';
import { FINES_ACC_ENF_COURT_CHANGE_ROUTING_PATHS } from '../fines-acc-enf-court-change/constants/fines-acc-enf-court-change-routing-paths.constant';
import { FINES_ACC_ENF_COURT_CHANGE_ROUTING_TITLES } from '../fines-acc-enf-court-change/constants/fines-acc-enf-court-change-routing-titles.constant';
import { fetchAccCourtsResolver } from './resolvers/fetch-acc-courts-resolver/fetch-acc-courts.resolver';
import { PRIMARY_NAV_HIDDEN_ROUTE_DATA } from '@app/constants/route-data.constant';
import { FINES_ACC_ENF_COLLO_CHANGE_ROUTING_TITLES } from '../fines-acc-enf-collo-change/constants/fines-acc-enf-collo-change-routing-titles.constant';
import { minorCreditorAccountAtAGlanceResolver } from './resolvers/defendant-minor-creditor-at-a-glance.resolver';
import { FINES_ACC_ENF_ACTION_ROUTING_PATHS } from '../fines-acc-enf-action-select/constants/fines-acc-enf-action-select-routing-paths.constant';
import { FINES_ACC_ENF_ACTION_ROUTING_TITLES } from '../fines-acc-enf-action-select/constants/fines-acc-enf-action-select-routing-titles.constant';
import { nextPermittedEnfActionsResolver } from './resolvers/defendant-account-next-permitted-enf-actions.resolver';
import { FINES_ACC_PAYMENT_HOLD_ROUTING_PATHS } from '../fines-acc-payment-hold-add-remove/constants/fines-acc-payment-hold-routing-paths.constant';
import { enforcementActionResultResolver } from './resolvers/fines-acc-enf-action-add/enforcement-action-result.resolver';
import { minorCreditorAccountCreditorResolver } from './resolvers/defendant-minor-creditor-creditor.resolver';
import { FINES_ACC_REMOVE_NON_PAYING_PG_ROUTING_PATHS } from '../fines-acc-remove-non-paying-pg/constants/fines-acc-remove-non-paying-pg-routing-paths.constant';
import { majorCreditorAccountHeadingResolver } from './resolvers/major-creditor-heading.resolver';
import { FINES_ACC_ENF_ACTION_DENIED_TYPES } from '../fines-acc-enf-action-denied/constants/fines-acc-enf-action-denied-types.constant';
import { FINES_ACC_MAJOR_CREDITOR_DETAILS_ROUTE_DATA_KEYS } from '../fines-acc-major-creditor-details/constants/fines-acc-major-creditor-details-route-data-keys.constant';
import { FINES_ACC_MINOR_CREDITOR_DETAILS_ROUTE_DATA_KEYS } from '../fines-acc-minor-creditor-details/constants/fines-acc-minor-creditor-details-route-data-keys.constant';
import { FinesAccBusinessUnitResolver } from './resolvers/fines-acc-business-unit.resolver';
import { FINES_ACCOUNT_ROUTE_TYPES } from './constants/fines-acc-route-types.constant';
import { FINES_ACC_APR_ROUTING_PATHS } from '../fines-acc-apr-manage/constants/fines-acc-apr-routing-paths.constant';
import { FINES_ACC_APR_ROUTING_TITLES } from '../fines-acc-apr-manage/constants/fines-acc-apr-routing-titles.constant';
import { finesAccAprResolver } from './resolvers/fines-acc-apr/fines-acc-apr.resolver';
import { finesAccAprAddChangeModeGuard } from './guards/fines-acc-apr-add-change-mode.guard';
import { finesAccAprAddChangeTitleResolver } from './resolvers/fines-acc-apr/fines-acc-apr-add-change-title.resolver';
import { FINES_ACC_WRITE_OFF_ROUTING_PATHS } from './constants/fines-acc-write-off-routing-paths.constant';
import { FINES_ACC_WRITE_OFF_ROUTING_TITLES } from './constants/fines-acc-write-off-routing-titles.constant';
import { finesAccWriteOffEligibilityResolver } from './resolvers/fines-acc-write-off-eligibility.resolver';
import { finesAccWriteOffImpositionsResolver } from './resolvers/fines-acc-write-off-impositions.resolver';
import { finesAccWriteOffAmountResolver } from './resolvers/fines-acc-write-off-amount.resolver';
import { finesAccWriteOffCodesResolver } from './resolvers/fines-acc-write-off-codes.resolver';
import { canDeactivateWriteOffAmountGuard } from './guards/fines-acc-write-off-amount.guard';
import { provideWriteOffAmountHttp } from './providers/fines-acc-write-off-amount-http.provider';

const accRootPermissionIds = FINES_PERMISSIONS;
const finesAccountBusinessUnitResolverProvider = {
  provide: BUSINESS_UNIT_ID_RESOLVER,
  useExisting: FinesAccBusinessUnitResolver,
};

export const release1cBankingInterfacesFeatureFlagGuard = featureFlagRedirectGuard(
  RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG,
);

/** Applies the Write Off release flag to navigation, including direct visits to a Write Off URL. */
const release1cWriteOffFeatureFlagGuard = featureFlagRedirectGuard(RELEASE_1C_WRITE_OFF_FEATURE_FLAG);

const loadWriteOffAmount = () =>
  import('../fines-acc-write-off/fines-acc-write-off-amount/fines-acc-write-off-amount.component').then(
    (c) => c.FinesAccWriteOffAmountComponent,
  );

export const routing: Routes = [
  {
    path: FINES_ACC_ROUTING_PATHS.root,
    redirectTo: PAGES_ROUTING_PATHS.children.dashboard, // Redirect to dashboard
    pathMatch: 'full',
    canActivateChild: [authGuard, routePermissionsGuard],
    data: {
      routePermissionId: [accRootPermissionIds['search-and-view-accounts']],
    },
  },
  {
    path: `${FINES_ACC_DEFENDANT_ROUTING_PATHS.root}/:accountId`,
    providers: [finesAccountBusinessUnitResolverProvider],
    canActivateChild: [authGuard, routePermissionsGuard],
    data: {
      accountType: FINES_ACCOUNT_ROUTE_TYPES.defendant,
      routePermissionId: [accRootPermissionIds['search-and-view-accounts']],
    },
    children: [
      {
        path: FINES_ACC_DEFENDANT_ROUTING_PATHS.children.details,

        loadComponent: () =>
          import('../fines-acc-defendant-details/fines-acc-defendant-details.component').then(
            (c) => c.FinesAccDefendantDetailsComponent,
          ),
        data: {
          title: FINES_ACC_DEFENDANT_ROUTING_TITLES.children.details,
        },
        resolve: {
          title: TitleResolver,
          defendantAccountHeadingData: defendantAccountHeadingResolver,
        },
      },
      {
        path: '',
        data: {
          ...PRIMARY_NAV_HIDDEN_ROUTE_DATA,
        },
        children: [
          {
            path: `${FINES_ACC_APR_ROUTING_PATHS.root}/${FINES_ACC_APR_ROUTING_PATHS.children.denied}`,
            loadComponent: () =>
              import('../fines-acc-apr-access-denied/fines-acc-apr-access-denied.component').then(
                (c) => c.FinesAccAprAccessDeniedComponent,
              ),
            canActivate: [finesAccStateGuard],
            data: {
              title: FINES_ACC_APR_ROUTING_TITLES.children.denied,
            },
            resolve: { title: TitleResolver },
          },
          {
            path: `${FINES_ACC_APR_ROUTING_PATHS.root}/${FINES_ACC_APR_ROUTING_PATHS.children.manage}`,
            loadComponent: () =>
              import('../fines-acc-apr-manage/fines-acc-apr-manage.component').then(
                (c) => c.FinesAccAprManageComponent,
              ),
            canActivate: [
              release1cBankingInterfacesFeatureFlagGuard,
              businessUnitRoutePermissionsGuard,
              finesAccStateGuard,
            ],
            data: {
              title: FINES_ACC_APR_ROUTING_TITLES.children.manage,
              routePermissionId: [FINES_PERMISSIONS['manage-alternate-payment-references']],
            },
            resolve: { title: TitleResolver, aprs: finesAccAprResolver },
          },
          {
            path: `${FINES_ACC_APR_ROUTING_PATHS.root}/${FINES_ACC_APR_ROUTING_PATHS.children.delete}`,
            loadComponent: () =>
              import('../fines-acc-apr-delete/fines-acc-apr-delete.component').then(
                (c) => c.FinesAccAprDeleteComponent,
              ),
            canActivate: [
              release1cBankingInterfacesFeatureFlagGuard,
              businessUnitRoutePermissionsGuard,
              finesAccStateGuard,
            ],
            data: {
              title: FINES_ACC_APR_ROUTING_TITLES.children.delete,
              routePermissionId: [FINES_PERMISSIONS['manage-alternate-payment-references']],
            },
            resolve: { title: TitleResolver, aprs: finesAccAprResolver },
          },
          {
            path: `${FINES_ACC_APR_ROUTING_PATHS.root}/:mode`,
            title: finesAccAprAddChangeTitleResolver,
            runGuardsAndResolvers: 'paramsOrQueryParamsChange',
            loadComponent: () =>
              import('../fines-acc-apr-add-change/fines-acc-apr-add-change.component').then(
                (c) => c.FinesAccAprAddChangeComponent,
              ),
            canActivate: [
              release1cBankingInterfacesFeatureFlagGuard,
              finesAccAprAddChangeModeGuard,
              businessUnitRoutePermissionsGuard,
              finesAccStateGuard,
            ],
            canDeactivate: [canDeactivateGuard],
            data: {
              routePermissionId: [FINES_PERMISSIONS['manage-alternate-payment-references']],
            },
            resolve: { aprs: finesAccAprResolver },
          },
          {
            path: `${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.convert}/:partyType`,

            loadComponent: () =>
              import('../fines-acc-convert/fines-acc-convert.component').then((c) => c.FinesAccConvertComponent),
            canActivate: [authGuard, businessUnitRoutePermissionsGuard, finesAccStateGuard],
            data: {
              routePermissionId: [accRootPermissionIds['account-maintenance']],
              title: FINES_ACC_DEFENDANT_ROUTING_TITLES.children.convert,
            },
            resolve: { title: TitleResolver, defendantAccountHeadingData: defendantAccountHeadingResolver },
          },
          {
            path: `${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.note}/add`,

            loadComponent: () =>
              import('../fines-acc-note-add/fines-acc-note-add.component').then((c) => c.FinesAccNoteAddComponent),
            canActivate: [authGuard, businessUnitRoutePermissionsGuard, finesAccStateGuard],
            canDeactivate: [canDeactivateGuard],
            data: {
              routePermissionId: [accRootPermissionIds['add-account-activity-notes']],
              title: FINES_ACC_DEFENDANT_ROUTING_TITLES.children.note,
            },
            resolve: { title: TitleResolver },
          },
          {
            path: `${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.comments}/add`,

            loadComponent: () =>
              import('../fines-acc-comments-add/fines-acc-comments-add.component').then(
                (c) => c.FinesAccCommentsAddComponent,
              ),
            canActivate: [businessUnitRoutePermissionsGuard, finesAccStateGuard],
            canDeactivate: [canDeactivateGuard],
            data: {
              routePermissionId: [accRootPermissionIds['account-maintenance']],
              title: FINES_ACC_DEFENDANT_ROUTING_TITLES.children.comments,
            },
            resolve: {
              title: TitleResolver,
              defendantAccountHeadingData: defendantAccountHeadingResolver,
              commentsFormData: defendantAccountAtAGlanceResolver,
            },
          },
          {
            path: `${FINES_ACC_DEFENDANT_ROUTING_PATHS.children['payment-terms']}/amend`,

            loadComponent: () =>
              import('../fines-acc-payment-terms-amend/fines-acc-payment-terms-amend.component').then(
                (c) => c.FinesAccPaymentTermsAmendComponent,
              ),
            canActivate: [businessUnitRoutePermissionsGuard, finesAccStateGuard],
            canDeactivate: [canDeactivateGuard],
            data: {
              routePermissionId: [accRootPermissionIds['amend-payment-terms']],
              title: FINES_ACC_DEFENDANT_ROUTING_TITLES.children['payment-terms'],
              accessDeniedPath: `${FINES_ACC_DEFENDANT_ROUTING_PATHS.children['payment-terms']}/denied/permission`,
            },
            resolve: {
              title: TitleResolver,
              paymentTermsFormData: defendantAccountPaymentTermsLatestResolver,
              defendantAccountHeadingData: defendantAccountHeadingResolver,
            },
          },
          {
            path: `${FINES_ACC_DEFENDANT_ROUTING_PATHS.children['payment-terms']}/denied/:type`,

            loadComponent: () =>
              import('../fines-acc-payment-terms-amend-denied/fines-acc-payment-terms-amend-denied.component').then(
                (c) => c.FinesAccPaymentTermsAmendDeniedComponent,
              ),
            canActivate: [routePermissionsGuard],
            data: {
              title: FINES_ACC_DEFENDANT_ROUTING_TITLES.children['payment-terms'],
            },
            resolve: {
              title: TitleResolver,
              defendantAccountHeadingData: defendantAccountHeadingResolver,
              defendantAccountPaymentTermsData: defendantAccountPaymentTermsLatestResolver,
            },
          },
          {
            path: `${FINES_ACC_DEFENDANT_ROUTING_PATHS.children['party']}/:partyType/:mode`,

            loadComponent: () =>
              import('../fines-acc-party-add-amend-convert/fines-acc-party-add-amend-convert.component').then(
                (c) => c.FinesAccPartyAddAmendConvert,
              ),
            canActivate: [businessUnitRoutePermissionsGuard, finesAccStateGuard],
            canDeactivate: [canDeactivateGuard],
            data: {
              routePermissionId: [accRootPermissionIds['account-maintenance']],
              title: FINES_ACC_DEFENDANT_ROUTING_TITLES.children.debtor,
            },
            resolve: {
              title: TitleResolver,
              partyAddAmendConvertData: defendantAccountPartyResolver,
            },
          },
          {
            path: `${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.remove}/${FINES_ACC_REMOVE_NON_PAYING_PG_ROUTING_PATHS.root}/${FINES_ACC_REMOVE_NON_PAYING_PG_ROUTING_PATHS.children.parentGuardian}`,

            loadComponent: () =>
              import('../fines-acc-remove-non-paying-pg/fines-acc-remove-non-paying-pg.component').then(
                (c) => c.FinesAccRemoveNonPayingPgComponent,
              ),
            canActivate: [businessUnitRoutePermissionsGuard, finesAccStateGuard],
            data: {
              routePermissionId: [accRootPermissionIds['account-maintenance']],
              title: FINES_ACC_DEFENDANT_ROUTING_TITLES.children.remove,
            },
            resolve: {
              title: TitleResolver,
            },
          },
          {
            path: `${FINES_ACC_DEFENDANT_ROUTING_PATHS.children['payment-card']}/request`,

            loadComponent: () =>
              import('../fines-acc-request-payment-card-submit/fines-acc-request-payment-card-submit.component').then(
                (c) => c.FinesAccRequestPaymentCardSubmitComponent,
              ),
            canActivate: [businessUnitRoutePermissionsGuard],
            data: {
              routePermissionId: [accRootPermissionIds['amend-payment-terms']],
              title: FINES_ACC_DEFENDANT_ROUTING_TITLES.children['payment-card'],
              accessDeniedPath: `${FINES_ACC_DEFENDANT_ROUTING_PATHS.children['payment-card']}/denied/permission`,
            },
            resolve: {
              title: TitleResolver,
            },
          },
          {
            path: `${FINES_ACC_DEFENDANT_ROUTING_PATHS.children['payment-card']}/denied/:type`,
            loadComponent: () =>
              import('../fines-acc-request-payment-card-access-denied/fines-acc-request-payment-card-access-denied.component').then(
                (c) => c.FinesAccRequestPaymentCardAccessDeniedComponent,
              ),
            canActivate: [routePermissionsGuard],
            data: {
              title: FINES_ACC_DEFENDANT_ROUTING_TITLES.children['payment-card'],
            },
            resolve: {
              title: TitleResolver,
              defendantAccountPaymentTermsData: defendantAccountPaymentTermsLatestResolver,
            },
          },
          {
            path: `${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.enforcement}/${FINES_ACC_ENF_OVERRIDE_ADD_CHANGE_ROUTING_PATHS.root}/${FINES_ACC_ENF_OVERRIDE_ADD_CHANGE_ROUTING_PATHS.children.add}`,
            loadComponent: () =>
              import('../fines-acc-enf-override-add-change/fines-acc-enf-override-add-change.component').then(
                (c) => c.FinesAccEnfOverrideAddChangeComponent,
              ),
            canActivate: [businessUnitRoutePermissionsGuard, finesAccStateGuard],
            canDeactivate: [canDeactivateGuard],
            data: {
              resultsParams: { enforcement_override: true } as IOpalFinesResultsParams,
              title: FINES_ACC_ENF_OVERRIDE_ADD_CHANGE_ROUTING_TITLES.children.add,
              routePermissionId: [accRootPermissionIds['account-maintenance']],
            },
            resolve: {
              titleResolver: TitleResolver,
              resultsRefData: fetchResultsWithParamsResolver,
              localJusticeAreasRefData: fetchLocalJusticeAreasResolver,
              enforcersRefData: fetchEnforcersResolver,
            },
          },
          {
            path: `${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.enforcement}/${FINES_ACC_ENF_OVERRIDE_ADD_CHANGE_ROUTING_PATHS.root}/${FINES_ACC_ENF_OVERRIDE_ADD_CHANGE_ROUTING_PATHS.children.change}`,
            loadComponent: () =>
              import('../fines-acc-enf-override-add-change/fines-acc-enf-override-add-change.component').then(
                (c) => c.FinesAccEnfOverrideAddChangeComponent,
              ),
            canActivate: [businessUnitRoutePermissionsGuard, finesAccStateGuard],
            canDeactivate: [canDeactivateGuard],
            data: {
              resultsParams: { enforcement_override: true } as IOpalFinesResultsParams,
              title: FINES_ACC_ENF_OVERRIDE_ADD_CHANGE_ROUTING_TITLES.children.change,
              routePermissionId: [accRootPermissionIds['account-maintenance']],
            },
            resolve: {
              titleResolver: TitleResolver,
              resultsRefData: fetchResultsWithParamsResolver,
              localJusticeAreasRefData: fetchLocalJusticeAreasResolver,
              enforcersRefData: fetchEnforcersResolver,
              enforcementStatus: defendantAccountEnforcementStatusResolver,
            },
          },
          {
            path: `${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.enforcement}/${FINES_ACC_ENF_OVERRIDE_ADD_CHANGE_ROUTING_PATHS.root}/${FINES_ACC_ENF_OVERRIDE_ADD_CHANGE_ROUTING_PATHS.children.remove}`,
            loadComponent: () =>
              import('../fines-acc-enf-override-remove/fines-acc-enf-override-remove.component').then(
                (c) => c.FinesAccEnfOverrideRemoveComponent,
              ),
            canActivate: [businessUnitRoutePermissionsGuard, finesAccStateGuard],
            data: {
              title: FINES_ACC_ENF_OVERRIDE_ADD_CHANGE_ROUTING_TITLES.children.remove,
              routePermissionId: [accRootPermissionIds['account-maintenance']],
            },
            resolve: {
              titleResolver: TitleResolver,
              enforcementStatus: defendantAccountEnforcementStatusResolver,
            },
          },
          {
            path: `${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.enforcement}/${FINES_ACC_ENF_ACTION_ROUTING_PATHS.root}/${FINES_ACC_ENF_ACTION_ROUTING_PATHS.children.select}`,
            loadComponent: () =>
              import('../fines-acc-enf-action-select/fines-acc-enf-action-select.component').then(
                (c) => c.FinesAccEnfActionSelectComponent,
              ),
            canActivate: [businessUnitRoutePermissionsGuard, finesAccStateGuard],
            canDeactivate: [canDeactivateGuard],
            data: {
              title: FINES_ACC_ENF_ACTION_ROUTING_TITLES.children.select,
              routePermissionId: [accRootPermissionIds['enter-enforcement']],
            },
            resolve: {
              title: TitleResolver,
              defendantAccountHeadingData: defendantAccountHeadingResolver,
              enforcementStatus: defendantAccountEnforcementStatusResolver,
              nextPermittedEnfActions: nextPermittedEnfActionsResolver,
            },
          },
          {
            path: `${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.enforcement}/${FINES_ACC_ENF_ACTION_ROUTING_PATHS.root}/${FINES_ACC_ENF_ACTION_ROUTING_PATHS.children.add}`,
            loadComponent: () =>
              import('../fines-acc-enf-action-add/fines-acc-enf-action-add.component').then(
                (c) => c.FinesAccEnfActionAddComponent,
              ),
            canActivate: [businessUnitRoutePermissionsGuard, finesAccStateGuard],
            canDeactivate: [canDeactivateGuard],
            data: {
              title: FINES_ACC_ENF_ACTION_ROUTING_TITLES.children.add,
              routePermissionId: [accRootPermissionIds['enter-enforcement']],
            },
            resolve: {
              title: TitleResolver,
              defendantAccountHeadingData: defendantAccountHeadingResolver,
              enforcementActionResult: enforcementActionResultResolver,
              enforcersRefData: fetchEnforcersResolver,
              courtsRefData: fetchAccCourtsResolver,
            },
          },
          {
            path: `${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.enforcement}/${FINES_ACC_ENF_ACTION_ROUTING_PATHS.root}/${FINES_ACC_ENF_ACTION_ROUTING_PATHS.children['add-new']}`,
            loadComponent: () =>
              import('../fines-acc-enf-action-add-new/fines-acc-enf-action-add-new.component').then(
                (c) => c.FinesAccEnfActionAddNewComponent,
              ),
            canActivate: [routePermissionsGuard, finesAccStateGuard],
            data: {
              title: FINES_ACC_ENF_ACTION_ROUTING_TITLES.children['add-new'],
              routePermissionId: [accRootPermissionIds['enter-enforcement']],
            },
            resolve: {
              title: TitleResolver,
              defendantAccountHeadingData: defendantAccountHeadingResolver,
            },
          },
          {
            path: `${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.enforcement}/${FINES_ACC_ENF_ACTION_ROUTING_PATHS.root}/${FINES_ACC_ENF_ACTION_ROUTING_PATHS.children.remove}`,
            loadComponent: () =>
              import('../fines-acc-enf-action-remove/fines-acc-enf-action-remove.component').then(
                (c) => c.FinesAccEnfActionRemoveComponent,
              ),
            canActivate: [routePermissionsGuard, finesAccStateGuard],
            canDeactivate: [canDeactivateGuard],
            data: {
              title: FINES_ACC_ENF_ACTION_ROUTING_TITLES.children.remove,
              routePermissionId: [accRootPermissionIds['enter-enforcement']],
            },
            resolve: {
              title: TitleResolver,
              defendantAccountHeadingData: defendantAccountHeadingResolver,
            },
          },
          {
            path: `${FINES_ACC_WRITE_OFF_ROUTING_PATHS.root}/${FINES_ACC_WRITE_OFF_ROUTING_PATHS.selectType}`,
            loadComponent: () =>
              import('../fines-acc-write-off/fines-acc-write-off-select-type/fines-acc-write-off-select-type.component').then(
                (c) => c.FinesAccWriteOffSelectTypeComponent,
              ),
            canActivate: [finesAccStateGuard, release1cWriteOffFeatureFlagGuard],
            canDeactivate: [canDeactivateGuard],
            title: `OPAL - ${FINES_ACC_WRITE_OFF_ROUTING_TITLES.children.selectType}`,
            data: { title: FINES_ACC_WRITE_OFF_ROUTING_TITLES.children.selectType },
            resolve: { writeOffEligibility: finesAccWriteOffEligibilityResolver('allowed') },
          },
          {
            path: `${FINES_ACC_WRITE_OFF_ROUTING_PATHS.root}/${FINES_ACC_WRITE_OFF_ROUTING_PATHS.amount.replace(':type', 'full')}`,
            loadComponent: loadWriteOffAmount,
            providers: [provideWriteOffAmountHttp()],
            canActivate: [finesAccStateGuard, release1cWriteOffFeatureFlagGuard],
            canDeactivate: [canDeactivateWriteOffAmountGuard],
            data: { title: FINES_ACC_WRITE_OFF_ROUTING_TITLES.children.fullAmount },
            resolve: {
              titleResolver: TitleResolver,
              writeOffAmount: finesAccWriteOffAmountResolver('full'),
              writeOffCodes: finesAccWriteOffCodesResolver,
            },
          },
          {
            path: `${FINES_ACC_WRITE_OFF_ROUTING_PATHS.root}/${FINES_ACC_WRITE_OFF_ROUTING_PATHS.selectImpositions}`,
            loadComponent: () =>
              import('../fines-acc-write-off/fines-acc-write-off-impositions/fines-acc-write-off-impositions.component').then(
                (c) => c.FinesAccWriteOffImpositionsComponent,
              ),
            canActivate: [finesAccStateGuard, release1cWriteOffFeatureFlagGuard],
            canDeactivate: [canDeactivateGuard],
            data: { title: FINES_ACC_WRITE_OFF_ROUTING_TITLES.children.selectImpositions },
            resolve: { titleResolver: TitleResolver, writeOffImpositions: finesAccWriteOffImpositionsResolver },
          },
          {
            path: `${FINES_ACC_WRITE_OFF_ROUTING_PATHS.root}/${FINES_ACC_WRITE_OFF_ROUTING_PATHS.amount.replace(':type', 'partial')}`,
            loadComponent: loadWriteOffAmount,
            providers: [provideWriteOffAmountHttp()],
            canActivate: [finesAccStateGuard, release1cWriteOffFeatureFlagGuard],
            canDeactivate: [canDeactivateWriteOffAmountGuard],
            data: {
              title: FINES_ACC_WRITE_OFF_ROUTING_TITLES.children.partialAmount,
            },
            resolve: {
              titleResolver: TitleResolver,
              writeOffAmount: finesAccWriteOffAmountResolver('partial'),
              writeOffCodes: finesAccWriteOffCodesResolver,
            },
          },
          {
            path: `${FINES_ACC_WRITE_OFF_ROUTING_PATHS.root}/${FINES_ACC_WRITE_OFF_ROUTING_PATHS.denied}`,
            loadComponent: () =>
              import('../fines-acc-write-off-denied/fines-acc-write-off-denied.component').then(
                (c) => c.FinesAccWriteOffDeniedComponent,
              ),
            canActivate: [finesAccStateGuard, release1cWriteOffFeatureFlagGuard],
            title: `OPAL - ${FINES_ACC_WRITE_OFF_ROUTING_TITLES.children.denied}`,
            resolve: { writeOffEligibility: finesAccWriteOffEligibilityResolver('denied') },
          },
          {
            path: `${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.enforcement}/${FINES_ACC_ENF_ACTION_ROUTING_PATHS.root}/${FINES_ACC_ENF_ACTION_ROUTING_PATHS.children.denied}/${FINES_ACC_ENF_ACTION_DENIED_TYPES.employmentData}`,
            loadComponent: () =>
              import('../fines-acc-enf-action-denied/fines-acc-enf-action-denied.component').then(
                (c) => c.FinesAccEnfActionDeniedComponent,
              ),
            canActivate: [routePermissionsGuard, finesAccStateGuard],
            data: {
              title: FINES_ACC_ENF_ACTION_ROUTING_TITLES.children.denied,
              deniedType: FINES_ACC_ENF_ACTION_DENIED_TYPES.employmentData,
            },
            resolve: {
              title: TitleResolver,
              defendantAccountHeadingData: defendantAccountHeadingResolver,
              enforcementStatus: defendantAccountEnforcementStatusResolver,
              enforcementActionResult: enforcementActionResultResolver,
            },
          },
          {
            path: `${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.enforcement}/${FINES_ACC_ENF_ACTION_ROUTING_PATHS.root}/${FINES_ACC_ENF_ACTION_ROUTING_PATHS.children.denied}/:type`,
            loadComponent: () =>
              import('../fines-acc-enf-action-denied/fines-acc-enf-action-denied.component').then(
                (c) => c.FinesAccEnfActionDeniedComponent,
              ),
            canActivate: [routePermissionsGuard, finesAccStateGuard],
            data: {
              title: FINES_ACC_ENF_ACTION_ROUTING_TITLES.children.denied,
            },
            resolve: {
              title: TitleResolver,
              defendantAccountHeadingData: defendantAccountHeadingResolver,
              enforcementStatus: defendantAccountEnforcementStatusResolver,
            },
          },
          {
            path: `${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.enforcement}/${FINES_ACC_ENF_COURT_CHANGE_ROUTING_PATHS.root}/${FINES_ACC_ENF_COURT_CHANGE_ROUTING_PATHS.children.change}`,
            loadComponent: () =>
              import('../fines-acc-enf-court-change/fines-acc-enf-court-change.component').then(
                (c) => c.FinesAccEnfCourtChangeComponent,
              ),
            canActivate: [businessUnitRoutePermissionsGuard, finesAccStateGuard],
            canDeactivate: [canDeactivateGuard],
            data: {
              title: FINES_ACC_ENF_COURT_CHANGE_ROUTING_TITLES.children.change,
              routePermissionId: [accRootPermissionIds['account-maintenance']],
            },
            resolve: {
              title: TitleResolver,
              courtsRefData: fetchAccCourtsResolver,
            },
          },
          {
            path: `${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.enforcement}/collection-order/change`,
            loadComponent: () =>
              import('../fines-acc-enf-collo-change/fines-acc-enf-collo-change.component').then(
                (c) => c.FinesAccEnfColloChangeComponent,
              ),
            canActivate: [businessUnitRoutePermissionsGuard, finesAccStateGuard],
            canDeactivate: [canDeactivateGuard],
            data: {
              routePermissionId: [accRootPermissionIds['account-maintenance']],
              title: FINES_ACC_ENF_COLLO_CHANGE_ROUTING_TITLES.children.change,
            },
            resolve: {
              title: TitleResolver,
            },
          },
        ],
      },
    ],
  },
  {
    path: `${FINES_ACC_MAJOR_CREDITOR_ROUTING_PATHS.root}/:accountId`,
    canActivateChild: [authGuard, routePermissionsGuard],
    data: {
      routePermissionId: [accRootPermissionIds['search-and-view-accounts']],
    },
    children: [
      {
        path: FINES_ACC_MAJOR_CREDITOR_ROUTING_PATHS.children.details,

        loadComponent: () =>
          import('../fines-acc-major-creditor-details/fines-acc-major-creditor-details.component').then(
            (c) => c.FinesAccMajorCreditorDetailsComponent,
          ),
        data: {
          title: FINES_ACC_MAJOR_CREDITOR_ROUTING_TITLES.children.details,
        },
        resolve: {
          title: TitleResolver,
          [FINES_ACC_MAJOR_CREDITOR_DETAILS_ROUTE_DATA_KEYS.headingData]: majorCreditorAccountHeadingResolver,
        },
      },
    ],
  },
  {
    path: `${FINES_ACC_MINOR_CREDITOR_ROUTING_PATHS.root}/:accountId`,
    providers: [finesAccountBusinessUnitResolverProvider],
    canActivateChild: [authGuard, routePermissionsGuard],
    data: {
      accountType: FINES_ACCOUNT_ROUTE_TYPES.minorCreditor,
      routePermissionId: [accRootPermissionIds['search-and-view-accounts']],
    },
    children: [
      {
        path: FINES_ACC_MINOR_CREDITOR_ROUTING_PATHS.children.details,

        loadComponent: () =>
          import('../fines-acc-minor-creditor-details/fines-acc-minor-creditor-details.component').then(
            (c) => c.FinesAccMinorCreditorDetailsComponent,
          ),
        data: {
          title: FINES_ACC_MINOR_CREDITOR_ROUTING_TITLES.children.details,
        },
        resolve: {
          title: TitleResolver,
          [FINES_ACC_MINOR_CREDITOR_DETAILS_ROUTE_DATA_KEYS.headingData]: minorCreditorAccountHeadingResolver,
        },
      },
      {
        path: '',
        data: {
          ...PRIMARY_NAV_HIDDEN_ROUTE_DATA,
        },
        children: [
          {
            path: `${FINES_ACC_MINOR_CREDITOR_ROUTING_PATHS.children.note}/add`,

            loadComponent: () =>
              import('../fines-acc-note-add/fines-acc-note-add.component').then((c) => c.FinesAccNoteAddComponent),
            canActivate: [authGuard, businessUnitRoutePermissionsGuard, finesAccStateGuard],
            canDeactivate: [canDeactivateGuard],
            data: {
              routePermissionId: [accRootPermissionIds['add-account-activity-notes']],
              title: FINES_ACC_MINOR_CREDITOR_ROUTING_TITLES.children.note,
            },
            resolve: { title: TitleResolver },
          },
        ],
      },
      {
        path: `${FINES_ACC_MINOR_CREDITOR_ROUTING_PATHS.children['payment-hold']}/${FINES_ACC_PAYMENT_HOLD_ROUTING_PATHS.children.add}`,

        loadComponent: () =>
          import('../fines-acc-payment-hold-add-remove/fines-acc-payment-hold-add-remove.component').then(
            (c) => c.FinesAccPaymentHoldAddRemoveComponent,
          ),
        canActivate: [authGuard, businessUnitRoutePermissionsGuard, finesAccStateGuard],
        data: {
          title: FINES_ACC_MINOR_CREDITOR_ROUTING_TITLES.children['payment-hold'],
          routePermissionId: [accRootPermissionIds['add-remove-payment-hold']],
          accessDeniedPath: `${FINES_ACC_MINOR_CREDITOR_ROUTING_PATHS.children['payment-hold']}/${FINES_ACC_PAYMENT_HOLD_ROUTING_PATHS.children.denied}`,
          paymentHoldAction: 'add',
        },
        resolve: { title: TitleResolver, minorCreditorAccountAtAGlance: minorCreditorAccountAtAGlanceResolver },
      },
      {
        path: `${FINES_ACC_MINOR_CREDITOR_ROUTING_PATHS.children['payment-hold']}/${FINES_ACC_PAYMENT_HOLD_ROUTING_PATHS.children.remove}`,

        loadComponent: () =>
          import('../fines-acc-payment-hold-add-remove/fines-acc-payment-hold-add-remove.component').then(
            (c) => c.FinesAccPaymentHoldAddRemoveComponent,
          ),
        canActivate: [authGuard, businessUnitRoutePermissionsGuard, finesAccStateGuard],
        data: {
          title: FINES_ACC_MINOR_CREDITOR_ROUTING_TITLES.children['payment-hold'],
          routePermissionId: [accRootPermissionIds['add-remove-payment-hold']],
          accessDeniedPath: `${FINES_ACC_MINOR_CREDITOR_ROUTING_PATHS.children['payment-hold']}/${FINES_ACC_PAYMENT_HOLD_ROUTING_PATHS.children.denied}`,
          paymentHoldAction: 'remove',
        },
        resolve: { title: TitleResolver, minorCreditorAccountAtAGlance: minorCreditorAccountAtAGlanceResolver },
      },
      {
        path: `${FINES_ACC_MINOR_CREDITOR_ROUTING_PATHS.children['payment-hold']}/${FINES_ACC_PAYMENT_HOLD_ROUTING_PATHS.children.denied}`,

        loadComponent: () =>
          import('../fines-acc-add-remove-payment-hold-access-denied/fines-acc-add-remove-payment-hold-access-denied.component').then(
            (c) => c.FinesAccAddRemovePaymentHoldAccessDeniedComponent,
          ),
        canActivate: [authGuard, finesAccStateGuard],
        data: {
          title: FINES_ACC_MINOR_CREDITOR_ROUTING_TITLES.children['payment-hold'],
        },
        resolve: { title: TitleResolver },
      },
      {
        path: `${FINES_ACC_MINOR_CREDITOR_ROUTING_PATHS.children.amend}`,

        loadComponent: () =>
          import('../fines-acc-minor-creditor-add-amend-convert/fines-acc-minor-creditor-add-amend-convert.component').then(
            (c) => c.FinesAccMinorCreditorAddAmendConvertComponent,
          ),
        canActivate: [authGuard, businessUnitRoutePermissionsGuard, finesAccStateGuard],
        canDeactivate: [canDeactivateGuard],
        data: {
          routePermissionId: [accRootPermissionIds['account-maintenance-minor-creditor']],
          title: FINES_ACC_MINOR_CREDITOR_ROUTING_TITLES.children.amend,
        },
        resolve: {
          title: TitleResolver,
          minorCreditorAccountCreditor: minorCreditorAccountCreditorResolver,
        },
      },
    ],
  },
];

import { FINES_ACC_APR_ROUTING_TITLES } from '../fines-acc-apr-manage/constants/fines-acc-apr-routing-titles.constant';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRoute,
  ActivatedRouteSnapshot,
  provideRouter,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Title } from '@angular/platform-browser';
import { TitleResolver } from '@hmcts/opal-frontend-common/resolvers/title';
import { OPAL_USER_STATE_MOCK } from '@hmcts/opal-frontend-common/services/opal-user-service/mocks';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { release1cBankingInterfacesFeatureFlagGuard, routing } from './fines-acc.routes';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { LaunchDarklyService } from '@hmcts/opal-frontend-common/services/launch-darkly-service';
import {
  RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG,
  RELEASE_1C_WRITE_OFF_FEATURE_FLAG,
} from '../../constants/release-feature-flags.constant';
import {
  BUSINESS_UNIT_ID_RESOLVER,
  businessUnitRoutePermissionsGuard,
} from '@hmcts/opal-frontend-common/guards/business-unit-route-permissions';
import { authGuard } from '@hmcts/opal-frontend-common/guards/auth';
import { FINES_ACC_DEFENDANT_ROUTING_PATHS } from './constants/fines-acc-defendant-routing-paths.constant';
import { FINES_ACC_MINOR_CREDITOR_ROUTING_PATHS } from './constants/fines-acc-minor-creditor-routing-paths.constant';
import { FINES_ACC_MAJOR_CREDITOR_ROUTING_PATHS } from './constants/fines-acc-major-creditor-routing-paths.constant';
import { FINES_ACC_MAJOR_CREDITOR_ROUTING_TITLES } from './constants/fines-acc-major-creditor-routing-titles.constant';
import { FINES_ACC_MAJOR_CREDITOR_DETAILS_ROUTE_DATA_KEYS } from '../fines-acc-major-creditor-details/constants/fines-acc-major-creditor-details-route-data-keys.constant';
import { FINES_ACC_ENF_COURT_CHANGE_ROUTING_PATHS } from '../fines-acc-enf-court-change/constants/fines-acc-enf-court-change-routing-paths.constant';
import { FINES_ACC_ENF_OVERRIDE_ADD_CHANGE_ROUTING_PATHS } from '../fines-acc-enf-override-add-change/constants/fines-acc-enf-override-add-change-routing-paths.constant';
import { HIDE_PRIMARY_NAV_ROUTE_DATA_KEY } from '@app/constants/route-data.constant';
import { minorCreditorAccountCreditorResolver } from './resolvers/defendant-minor-creditor-creditor.resolver';
import { majorCreditorAccountHeadingResolver } from './resolvers/major-creditor-heading.resolver';
import { canDeactivateGuard } from '@hmcts/opal-frontend-common/guards/can-deactivate';
import { FINES_ACC_ENF_ACTION_ROUTING_PATHS } from '../fines-acc-enf-action-select/constants/fines-acc-enf-action-select-routing-paths.constant';
import { FinesAccountStore } from '../stores/fines-acc.store';
import { FinesAccPayloadService } from '../services/fines-acc-payload.service';
import { FinesAccEnfActionAddService } from '../fines-acc-enf-action-add/services/fines-acc-enf-action-add.service';
import { OpalFines } from '../../services/opal-fines-service/opal-fines.service';
import { createFinesAccEnfActionAddActivatedRouteMock } from '../fines-acc-enf-action-add/mocks/fines-acc-enf-action-add-activated-route.mock';
import { FINES_ACC_ENF_ACTION_ADD_STORE_MOCK } from '../fines-acc-enf-action-add/mocks/fines-acc-enf-action-add-store.mock';
import { FINES_ACC_ENF_ACTION_ADD_PAYLOAD_SERVICE_MOCK } from '../fines-acc-enf-action-add/mocks/fines-acc-enf-action-add-payload-service.mock';
import { FINES_ACC_ENF_ACTION_ADD_SERVICE_MOCK } from '../fines-acc-enf-action-add/mocks/fines-acc-enf-action-add-service.mock';
import { FINES_ACC_ENF_ACTION_ADD_OPAL_FINES_SERVICE_MOCK } from '../fines-acc-enf-action-add/mocks/fines-acc-enf-action-add-opal-fines-service.mock';
import { FINES_ACC_ENF_ACTION_ADD_ACCOUNT_STATE_MOCK } from '../fines-acc-enf-action-add/mocks/fines-acc-enf-action-add-account-state.mock';
import { FINES_ACC_REMOVE_NON_PAYING_PG_ROUTING_PATHS } from '../fines-acc-remove-non-paying-pg/constants/fines-acc-remove-non-paying-pg-routing-paths.constant';
import { finesAccStateGuard } from './guards/fines-acc-state-guard/fines-acc-state.guard';
import { FinesAccBusinessUnitResolver } from './resolvers/fines-acc-business-unit.resolver';
import { FINES_ACCOUNT_ROUTE_TYPES } from './constants/fines-acc-route-types.constant';
import { FINES_PERMISSIONS } from '../../../../constants/fines-permissions.constant';
import { fetchAccCourtsResolver } from './resolvers/fetch-acc-courts-resolver/fetch-acc-courts.resolver';
import { FINES_ACC_APR_ROUTING_PATHS } from '../fines-acc-apr-manage/constants/fines-acc-apr-routing-paths.constant';
import { FinesAccAprAddChangeComponent } from '../fines-acc-apr-add-change/fines-acc-apr-add-change.component';
import { finesAccAprAddChangeModeGuard } from './guards/fines-acc-apr-add-change-mode.guard';
import { finesAccAprAddChangeTitleResolver } from './resolvers/fines-acc-apr/fines-acc-apr-add-change-title.resolver';
import { finesAccAprResolver } from './resolvers/fines-acc-apr/fines-acc-apr.resolver';
import { FINES_ACCOUNT_STATE } from '../constants/fines-acc-state.constant';
import { FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK } from '../fines-acc-defendant-details/mocks/fines-acc-defendant-details-header.mock';

@Component({ template: '' })
class TestNavigationDestinationComponent {}

describe('fines acc routes', () => {
  const defendantRoute = routing.find((route) => route.path === `${FINES_ACC_DEFENDANT_ROUTING_PATHS.root}/:accountId`);
  const defendantJourneyGroup = defendantRoute?.children?.find(
    (route) => route.path === '' && route.data?.[HIDE_PRIMARY_NAV_ROUTE_DATA_KEY] === true,
  );

  const minorCreditorRoute = routing.find(
    (route) => route.path === `${FINES_ACC_MINOR_CREDITOR_ROUTING_PATHS.root}/:accountId`,
  );
  const minorCreditorJourneyGroup = minorCreditorRoute?.children?.find(
    (route) => route.path === '' && route.data?.[HIDE_PRIMARY_NAV_ROUTE_DATA_KEY] === true,
  );
  const majorCreditorRoute = routing.find(
    (route) => route.path === `${FINES_ACC_MAJOR_CREDITOR_ROUTING_PATHS.root}/:accountId`,
  );

  describe('Write Off Denied', () => {
    const deniedUrl = '/fines/account/defendant/77/write-off/denied';
    const detailsUrl = '/fines/account/defendant/77/details';
    const deniedRoutes = defendantJourneyGroup?.children?.filter((route) => route.path === 'write-off/denied') ?? [];
    const writeOffPermissionId = 29;
    const heading = {
      ...FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK,
      defendant_account_id: '77',
      allow_writeoffs: true,
      version: '"6"',
      payment_state_summary: { ...FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK.payment_state_summary, account_balance: -10 },
    };

    function setupRouter(flagEnabled: boolean, accountId: number | null): void {
      TestBed.configureTestingModule({
        providers: [
          provideRouter([
            {
              path: 'fines/account/defendant/:accountId',
              children: [
                { path: 'details', component: TestNavigationDestinationComponent },
                { path: '', children: deniedRoutes },
              ],
            },
            { path: 'access-denied', component: TestNavigationDestinationComponent },
          ]),
          { provide: LaunchDarklyService, useValue: {} },
          { provide: OpalFines, useValue: { getDefendantAccountHeadingData: vi.fn().mockReturnValue(of(heading)) } },
        ],
      });
      const globalStore = TestBed.inject(GlobalStore);
      globalStore.setFeatureFlags({ [RELEASE_1C_WRITE_OFF_FEATURE_FLAG]: flagEnabled });
      globalStore.setUserState({
        ...OPAL_USER_STATE_MOCK,
        business_unit_users: [
          {
            business_unit_id: Number(heading.business_unit_summary.business_unit_id) + 1,
            business_unit_user_id: '1',
            permissions: [{ permission_id: writeOffPermissionId, permission_name: 'Write Off' }],
          },
        ],
      });
      TestBed.inject(FinesAccountStore).setAccountState({
        ...FINES_ACCOUNT_STATE,
        account_id: accountId,
        account_number: 'TEST-77',
        party_name: 'Example defendant',
        base_version: heading.version,
      });
    }

    it('registers one lazy destination that inherits account access and rechecks Write Off denial', () => {
      expect(deniedRoutes).toHaveLength(1);
      expect(deniedRoutes[0]?.loadComponent).toBeTypeOf('function');
      expect(deniedRoutes[0]?.title).toBe('OPAL - You cannot write off this account');
      expect(deniedRoutes[0]?.resolve?.['writeOffEligibility']).toBeTypeOf('function');
      expect(deniedRoutes[0]?.data?.['routePermissionId']).toBeUndefined();
      expect(defendantRoute?.data?.['routePermissionId']).toEqual([FINES_PERMISSIONS['search-and-view-accounts']]);
    });

    it('opens the denial for matching account state with the flag enabled and returns to its Impositions tab', async () => {
      setupRouter(true, 77);
      const harness = await RouterTestingHarness.create(deniedUrl);
      const router = TestBed.inject(Router);

      expect(router.url).toBe(deniedUrl);
      expect(harness.routeNativeElement?.tagName).toBe('APP-FINES-ACC-WRITE-OFF-DENIED');
      expect(harness.routeNativeElement?.textContent).toContain('TEST-77 - Example defendant');
      expect(TestBed.inject(Title).getTitle()).toBe('OPAL - You cannot write off this account');

      const returnLink = harness.routeNativeElement?.querySelector('a');
      expect(returnLink?.textContent).toBe('Go back');
      expect(returnLink?.getAttribute('href')).toBe(`${detailsUrl}#impositions`);
      returnLink?.click();
      await harness.fixture.whenStable();

      expect(router.url).toBe(`${detailsUrl}#impositions`);
    });

    it('returns to Impositions without comparing the ETag of a different account', async () => {
      setupRouter(true, 77);
      vi.mocked(TestBed.inject(OpalFines).getDefendantAccountHeadingData).mockReturnValue(
        of({ ...heading, defendant_account_id: '88', version: '"7"' }),
      );

      await RouterTestingHarness.create(deniedUrl);

      expect(TestBed.inject(Router).url).toBe(`${detailsUrl}#impositions`);
      expect(TestBed.inject(FinesAccountStore).hasVersionMismatch()).toBe(false);
    });

    it.each([
      { flagEnabled: true, accountId: null, destination: detailsUrl },
      { flagEnabled: true, accountId: 88, destination: detailsUrl },
      { flagEnabled: false, accountId: 77, destination: '/access-denied' },
      { flagEnabled: false, accountId: 88, destination: detailsUrl },
    ])(
      'redirects to $destination when the flag is $flagEnabled and the stored account is $accountId',
      async ({ flagEnabled, accountId, destination }) => {
        setupRouter(flagEnabled, accountId);
        const harness = await RouterTestingHarness.create(deniedUrl);

        expect(TestBed.inject(Router).url).toBe(destination);
        expect(harness.routeNativeElement?.textContent).not.toContain('You cannot write off this account');
        expect(TestBed.inject(OpalFines).getDefendantAccountHeadingData).not.toHaveBeenCalled();
      },
    );
  });

  it('should keep primary navigation visible on defendant details browse routes', () => {
    const detailsRoute = defendantRoute?.children?.find(
      (route) => route.path === FINES_ACC_DEFENDANT_ROUTING_PATHS.children.details,
    );

    expect(detailsRoute?.data?.[HIDE_PRIMARY_NAV_ROUTE_DATA_KEY]).toBeUndefined();
  });

  it('should mark the defendant and minor creditor account routes with their account types', () => {
    expect(defendantRoute?.data?.['accountType']).toBe(FINES_ACCOUNT_ROUTE_TYPES.defendant);
    expect(minorCreditorRoute?.data?.['accountType']).toBe(FINES_ACCOUNT_ROUTE_TYPES.minorCreditor);
  });

  it('should scope the business unit resolver provider to account routes that use business unit permissions', () => {
    const businessUnitResolverProvider = {
      provide: BUSINESS_UNIT_ID_RESOLVER,
      useExisting: FinesAccBusinessUnitResolver,
    };

    expect(defendantRoute?.providers).toEqual([businessUnitResolverProvider]);
    expect(minorCreditorRoute?.providers).toEqual([businessUnitResolverProvider]);
    expect(majorCreditorRoute?.providers).toBeUndefined();
  });

  it('should hide primary navigation for defendant account maintenance journeys', () => {
    const defendantJourneyPaths = (defendantJourneyGroup?.children ?? []).map((route) => route.path);

    expect(defendantJourneyGroup?.data?.[HIDE_PRIMARY_NAV_ROUTE_DATA_KEY]).toBe(true);
    expect(defendantJourneyPaths).toEqual(
      expect.arrayContaining([
        `${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.convert}/:partyType`,
        `${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.note}/add`,
        `${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.comments}/add`,
        `${FINES_ACC_DEFENDANT_ROUTING_PATHS.children['payment-terms']}/amend`,
        `${FINES_ACC_DEFENDANT_ROUTING_PATHS.children['payment-terms']}/denied/:type`,
        `${FINES_ACC_DEFENDANT_ROUTING_PATHS.children['party']}/:partyType/:mode`,
        `${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.remove}/${FINES_ACC_REMOVE_NON_PAYING_PG_ROUTING_PATHS.root}/${FINES_ACC_REMOVE_NON_PAYING_PG_ROUTING_PATHS.children.parentGuardian}`,
        `${FINES_ACC_DEFENDANT_ROUTING_PATHS.children['payment-card']}/request`,
        `${FINES_ACC_DEFENDANT_ROUTING_PATHS.children['payment-card']}/denied/:type`,
        `${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.enforcement}/${FINES_ACC_ENF_OVERRIDE_ADD_CHANGE_ROUTING_PATHS.root}/${FINES_ACC_ENF_OVERRIDE_ADD_CHANGE_ROUTING_PATHS.children.add}`,
        `${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.enforcement}/${FINES_ACC_ENF_ACTION_ROUTING_PATHS.root}/${FINES_ACC_ENF_ACTION_ROUTING_PATHS.children.select}`,
        `${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.enforcement}/${FINES_ACC_ENF_ACTION_ROUTING_PATHS.root}/${FINES_ACC_ENF_ACTION_ROUTING_PATHS.children['add-new']}`,
        `${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.enforcement}/${FINES_ACC_ENF_ACTION_ROUTING_PATHS.root}/${FINES_ACC_ENF_ACTION_ROUTING_PATHS.children.remove}`,
        `${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.enforcement}/${FINES_ACC_ENF_ACTION_ROUTING_PATHS.root}/${FINES_ACC_ENF_ACTION_ROUTING_PATHS.children.denied}/:type`,
        `${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.enforcement}/${FINES_ACC_ENF_COURT_CHANGE_ROUTING_PATHS.root}/${FINES_ACC_ENF_COURT_CHANGE_ROUTING_PATHS.children.change}`,
      ]),
    );
  });

  it('should hide primary navigation for minor creditor note journeys', () => {
    const minorCreditorJourneyPaths = (minorCreditorJourneyGroup?.children ?? []).map((route) => route.path);

    expect(minorCreditorJourneyGroup?.data?.[HIDE_PRIMARY_NAV_ROUTE_DATA_KEY]).toBe(true);
    expect(minorCreditorJourneyPaths).toEqual(
      expect.arrayContaining([`${FINES_ACC_MINOR_CREDITOR_ROUTING_PATHS.children.note}/add`]),
    );
  });

  it('registers the Manage APR destination with the standard account and feature guards', () => {
    const manageRoutes = defendantJourneyGroup?.children?.filter(
      (route) => route.path === `${FINES_ACC_APR_ROUTING_PATHS.root}/${FINES_ACC_APR_ROUTING_PATHS.children.manage}`,
    );
    expect(manageRoutes).toHaveLength(1);
    const manageRoute = manageRoutes?.[0];

    expect(manageRoute?.loadComponent).toBeTypeOf('function');
    expect(manageRoute?.canActivate).toEqual([
      release1cBankingInterfacesFeatureFlagGuard,
      businessUnitRoutePermissionsGuard,
      finesAccStateGuard,
    ]);
    expect(manageRoute?.data?.['routePermissionId']).toEqual([
      FINES_PERMISSIONS['manage-alternate-payment-references'],
    ]);
    expect(manageRoute?.resolve?.['title']).toBe(TitleResolver);
    expect(manageRoute?.data?.['accessDeniedPath']).toBeUndefined();
  });

  it('registers the APR denied page before action routes with feature and account-state guards', () => {
    const deniedRoute = defendantJourneyGroup?.children?.find(
      (route) => route.path === `${FINES_ACC_APR_ROUTING_PATHS.root}/${FINES_ACC_APR_ROUTING_PATHS.children.denied}`,
    );

    expect(deniedRoute?.loadComponent).toBeTypeOf('function');
    expect(deniedRoute?.canActivate).toEqual([release1cBankingInterfacesFeatureFlagGuard, finesAccStateGuard]);
    expect(deniedRoute?.data?.['title']).toBe(FINES_ACC_APR_ROUTING_TITLES.children.denied);
    expect(deniedRoute?.data?.['routePermissionId']).toBeUndefined();
    expect(deniedRoute?.resolve).toEqual({ title: TitleResolver });
    expect(defendantJourneyGroup?.children?.[0]).toBe(deniedRoute);
  });

  it('protects APR pages with the standard account guards and shared permission denial', () => {
    const aprRoutes = (defendantJourneyGroup?.children ?? []).filter(
      (route) =>
        route.path?.startsWith(`${FINES_ACC_APR_ROUTING_PATHS.root}/`) &&
        route.path !== `${FINES_ACC_APR_ROUTING_PATHS.root}/${FINES_ACC_APR_ROUTING_PATHS.children.denied}`,
    );
    expect(aprRoutes.length).toBeGreaterThan(0);
    for (const route of aprRoutes) {
      expect(route.canActivate).toContain(release1cBankingInterfacesFeatureFlagGuard);
      expect(route.canActivate?.slice(-2)).toEqual([businessUnitRoutePermissionsGuard, finesAccStateGuard]);
      expect(route.data?.['routePermissionId']).toEqual([FINES_PERMISSIONS['manage-alternate-payment-references']]);
      expect(route.data?.['accessDeniedPath']).toBeUndefined();
    }
    expect(aprRoutes.some((route) => route.path?.endsWith('/denied'))).toBe(false);
  });

  it.each(['add', 'change', 'delete'])('registers an APR %s destination with selection resolution', (action) => {
    const routes = defendantJourneyGroup?.children ?? [];
    const actionRoute =
      routes.find((route) => route.path === `${FINES_ACC_APR_ROUTING_PATHS.root}/${action}`) ??
      routes.find((route) => route.path === `${FINES_ACC_APR_ROUTING_PATHS.root}/:mode`);

    expect(actionRoute?.loadComponent).toBeTypeOf('function');
    expect(actionRoute?.resolve?.['aprs']).toBeTypeOf('function');
    expect(actionRoute?.canActivate).toContain(release1cBankingInterfacesFeatureFlagGuard);
    expect(actionRoute?.canActivate?.slice(-2)).toEqual([businessUnitRoutePermissionsGuard, finesAccStateGuard]);
  });

  it('should load the add enforcement action component through the lazy route factory', async () => {
    vi.clearAllMocks();
    FINES_ACC_ENF_ACTION_ADD_PAYLOAD_SERVICE_MOCK.transformDefendantAccountHeaderForStore.mockReturnValue(
      FINES_ACC_ENF_ACTION_ADD_ACCOUNT_STATE_MOCK,
    );
    TestBed.configureTestingModule({
      providers: [
        { provide: ActivatedRoute, useValue: createFinesAccEnfActionAddActivatedRouteMock() },
        { provide: Router, useValue: { navigate: vi.fn() } },
        { provide: FinesAccountStore, useValue: FINES_ACC_ENF_ACTION_ADD_STORE_MOCK },
        { provide: FinesAccPayloadService, useValue: FINES_ACC_ENF_ACTION_ADD_PAYLOAD_SERVICE_MOCK },
        { provide: FinesAccEnfActionAddService, useValue: FINES_ACC_ENF_ACTION_ADD_SERVICE_MOCK },
        { provide: OpalFines, useValue: FINES_ACC_ENF_ACTION_ADD_OPAL_FINES_SERVICE_MOCK },
      ],
    });
    const addRoute = (defendantJourneyGroup?.children ?? []).find(
      (route) =>
        route.path ===
        `${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.enforcement}/${FINES_ACC_ENF_ACTION_ROUTING_PATHS.root}/${FINES_ACC_ENF_ACTION_ROUTING_PATHS.children.add}`,
    );
    const componentType = (await addRoute?.loadComponent?.()) as unknown as { ɵfac: () => unknown };

    expect(addRoute?.resolve?.['courtsRefData']).toBe(fetchAccCourtsResolver);

    const componentInstance = TestBed.runInInjectionContext(() => componentType.ɵfac());

    expect(componentInstance).toBeInstanceOf(componentType);
  });

  it('should resolve creditor data for the minor creditor amend journey', () => {
    const amendRoute = minorCreditorRoute?.children?.find(
      (route) => route.path === FINES_ACC_MINOR_CREDITOR_ROUTING_PATHS.children.amend,
    );

    expect(amendRoute?.canActivate).toEqual([authGuard, businessUnitRoutePermissionsGuard, finesAccStateGuard]);
    expect(amendRoute?.data?.['routePermissionId']).toEqual([FINES_PERMISSIONS['account-maintenance-minor-creditor']]);
    expect(amendRoute?.resolve?.['minorCreditorAccountCreditor']).toBe(minorCreditorAccountCreditorResolver);
  });

  it('should protect the minor creditor amend journey from losing unsaved changes', () => {
    const amendRoute = minorCreditorRoute?.children?.find(
      (route) => route.path === FINES_ACC_MINOR_CREDITOR_ROUTING_PATHS.children.amend,
    );

    expect(amendRoute?.canDeactivate).toContain(canDeactivateGuard);
  });

  it('should route to the major creditor details placeholder page', () => {
    const detailsRoute = majorCreditorRoute?.children?.find(
      (route) => route.path === FINES_ACC_MAJOR_CREDITOR_ROUTING_PATHS.children.details,
    );

    expect(detailsRoute?.data?.['title']).toBe(FINES_ACC_MAJOR_CREDITOR_ROUTING_TITLES.children.details);
    expect(detailsRoute?.resolve?.['title']).toBe(TitleResolver);
    expect(detailsRoute?.resolve?.[FINES_ACC_MAJOR_CREDITOR_DETAILS_ROUTE_DATA_KEYS.headingData]).toBe(
      majorCreditorAccountHeadingResolver,
    );
  });
});

describe('APR Add/Change route', () => {
  const aprRouting = routing
    .flatMap((route) => route.children ?? [])
    .flatMap((route) => route.children ?? [])
    .filter((route) => route.path?.startsWith(`${FINES_ACC_APR_ROUTING_PATHS.root}/`));

  const route = aprRouting.find((route) => route.path === `${FINES_ACC_APR_ROUTING_PATHS.root}/:mode`);

  it('uses one mode parameter after every static APR page', () => {
    expect(aprRouting.filter((entry) => entry.path === `${FINES_ACC_APR_ROUTING_PATHS.root}/:mode`)).toHaveLength(1);
    expect(aprRouting.at(-1)).toBe(route);
    expect(
      aprRouting.some((entry) =>
        [`${FINES_ACC_APR_ROUTING_PATHS.root}/add`, `${FINES_ACC_APR_ROUTING_PATHS.root}/change`].includes(
          entry.path ?? '',
        ),
      ),
    ).toBe(false);
    expect(aprRouting.slice(0, -1).map((entry) => entry.path)).toEqual(
      expect.arrayContaining([`${FINES_ACC_APR_ROUTING_PATHS.root}/manage`]),
    );
  });

  it('validates the mode and current-business-unit permission before resolving fresh account APR data', () => {
    expect(route?.canActivate).toEqual([
      release1cBankingInterfacesFeatureFlagGuard,
      finesAccAprAddChangeModeGuard,
      businessUnitRoutePermissionsGuard,
      finesAccStateGuard,
    ]);
    expect(route?.canDeactivate).toEqual([canDeactivateGuard]);
    expect(route?.data).toEqual({
      routePermissionId: [FINES_PERMISSIONS['manage-alternate-payment-references']],
    });
    expect(route?.resolve?.['aprs']).toBe(finesAccAprResolver);
  });

  it('uses the mode-specific Angular page-title resolver', () => {
    expect(route?.title).toBe(finesAccAprAddChangeTitleResolver);
  });

  it('lazy loads the shared Add/Change page', async () => {
    expect(await route?.loadComponent?.()).toBe(FinesAccAprAddChangeComponent);
  });
});

describe('account banking interfaces feature flag', () => {
  let featureFlags: Record<string, boolean>;

  beforeEach(() => {
    featureFlags = {};
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: GlobalStore, useValue: { featureFlags: () => featureFlags } },
        {
          provide: LaunchDarklyService,
          useValue: { initializeLaunchDarklyFlags: vi.fn(), initializeLaunchDarklyClient: vi.fn() },
        },
      ],
    });
  });

  it.each([false, undefined])('uses the shared access-denied redirect when the flag is %s', async (enabled) => {
    if (enabled !== undefined) featureFlags[RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG] = enabled;

    const result = await TestBed.runInInjectionContext(() =>
      release1cBankingInterfacesFeatureFlagGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );

    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/access-denied');
  });

  it('allows the APR journey when banking interfaces is enabled', async () => {
    featureFlags[RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG] = true;

    const result = await TestBed.runInInjectionContext(() =>
      release1cBankingInterfacesFeatureFlagGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );

    expect(result).toBe(true);
  });
});

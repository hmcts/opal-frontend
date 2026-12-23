import { createAppConfig } from './app.config';
import { AbstractFormParentBaseComponent } from '@hmcts/opal-frontend-common/components/abstract/abstract-form-parent-base';
import { FinesAccComponent } from './flows/fines/fines-acc/fines-acc.component';
import { FINES_PERMISSIONS } from './constants/fines-permissions.constant';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AppComponent } from './app.component';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, RouterModule, Routes, provideRouter } from '@angular/router';
import { HttpClient, provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { DateTime } from 'luxon';
import { By } from '@angular/platform-browser';
import { GovukFooterComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-footer';
import {
  MojHeaderComponent,
  MojHeaderNavigationItemComponent,
} from '@hmcts/opal-frontend-common/components/moj/moj-header';
import { MojPrimaryNavigationComponent } from '@hmcts/opal-frontend-common/components/moj/moj-primary-navigation';
import { Observable, Subject, of } from 'rxjs';
import { Component, DOCUMENT, PLATFORM_ID } from '@angular/core';
import { DateService } from '@hmcts/opal-frontend-common/services/date-service';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { GlobalStoreType } from '@hmcts/opal-frontend-common/stores/global/types';
import { ISessionTokenExpiry } from '@hmcts/opal-frontend-common/services/session-service/interfaces';
import { SSO_ENDPOINTS } from '@hmcts/opal-frontend-common/services/auth-service/constants';
import { SESSION_TOKEN_EXPIRY_MOCK } from '@hmcts/opal-frontend-common/services/session-service/mocks';
import { IOpalUserState } from '@hmcts/opal-frontend-common/services/opal-user-service/interfaces';
import { OPAL_USER_STATE_MOCK } from '@hmcts/opal-frontend-common/services/opal-user-service/mocks';
import { MojAlertComponent } from '@hmcts/opal-frontend-common/components/moj/moj-alert';
import { LaunchDarklyService } from '@hmcts/opal-frontend-common/services/launch-darkly-service';
import { CustomDeferredLiveRegionAnnouncement } from '@hmcts/opal-frontend-common/components/custom/custom-deferred-live-region-announcement';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createSpyObj } from './testing/create-spy-obj.helper';
import { FINES_DASHBOARD_ROUTING_PATHS } from './flows/fines/constants/fines-dashboard-routing-paths.constant';
import { FINES_ROUTING_PATHS } from './flows/fines/routing/constants/fines-routing-paths.constant';
import { FINES_DRAFT_ROUTING_PATHS } from './flows/fines/fines-draft/routing/constants/fines-draft-routing-paths.constant';
import { ACCOUNTS_PERMISSIONS } from './flows/fines/constants/accounts-permissions.constant';
import { REPORTS_PERMISSIONS } from './flows/fines/constants/reports-permissions.constant';
import { SEARCH_PERMISSIONS } from './flows/fines/constants/search-permissions.constant';
import {
  RELEASE_1A_FEATURE_FLAG,
  RELEASE_1A_1_2_FEATURE_FLAG,
  RELEASE_1C_ADMINISTRATION_FEATURE_FLAG,
  RELEASE_1B_FEATURE_FLAG,
  RELEASE_1C_WRITE_OFF_FEATURE_FLAG,
  RELEASE_1C_ENFORCEMENT_OPERATIONAL_REPORTING_FEATURE_FLAG,
  RELEASE_1C_FINANCIAL_MOVEMENTS_FEATURE_FLAG,
  RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG,
} from './flows/fines/constants/release-feature-flags.constant';
import { HIDE_PRIMARY_NAV_ROUTE_DATA_KEY } from './constants/route-data.constant';
import { FINES_ACC_WRITE_OFF_ROUTING_PATHS } from './flows/fines/fines-acc/routing/constants/fines-acc-write-off-routing-paths.constant';
import { FINES_ACC_ROUTING_PATHS } from './flows/fines/fines-acc/routing/constants/fines-acc-routing-paths.constant';
import { FINES_ACC_DEFENDANT_ROUTING_PATHS } from './flows/fines/fines-acc/routing/constants/fines-acc-defendant-routing-paths.constant';
import { FINES_ACC_MINOR_CREDITOR_ROUTING_PATHS } from './flows/fines/fines-acc/routing/constants/fines-acc-minor-creditor-routing-paths.constant';
import { FinesApiStore } from './flows/fines/fines-api/stores/fines-api.store';
import { FINES_CON_ROUTING_PATHS } from './flows/fines/fines-con/routing/constants/fines-con-routing-paths.constant';
import { FINES_MAC_ROUTING_PATHS } from './flows/fines/fines-mac/routing/constants/fines-mac-routing-paths.constant';
const mockTokenExpiry: ISessionTokenExpiry = SESSION_TOKEN_EXPIRY_MOCK;
const DEFAULT_RELEASE_FEATURE_FLAGS = {
  [RELEASE_1A_FEATURE_FLAG]: true,
  [RELEASE_1B_FEATURE_FLAG]: true,
  [RELEASE_1C_WRITE_OFF_FEATURE_FLAG]: true,
  [RELEASE_1C_ENFORCEMENT_OPERATIONAL_REPORTING_FEATURE_FLAG]: true,
  [RELEASE_1C_ADMINISTRATION_FEATURE_FLAG]: true,
  [RELEASE_1C_FINANCIAL_MOVEMENTS_FEATURE_FLAG]: true,
};

@Component({
  standalone: true,
  template: '',
})
class DummyDashboardRouteComponent {}

const createUserStateWithPermissions = (permissionIds: readonly number[]): IOpalUserState => {
  const userState = structuredClone(OPAL_USER_STATE_MOCK);
  const [firstBusinessUnit, secondBusinessUnit] = userState.business_unit_users;

  userState.business_unit_users = [
    {
      ...firstBusinessUnit,
      permissions: [],
    },
    {
      ...secondBusinessUnit,
      permissions: permissionIds.map((permissionId) => ({
        permission_id: permissionId,
        permission_name: `Permission ${permissionId}`,
      })),
    },
  ];

  return userState;
};

const getPrimaryNavigationTexts = (fixture: ComponentFixture<AppComponent>): string[] =>
  Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('.moj-primary-navigation__link')).map(
    (link) => link.textContent?.trim() ?? '',
  );

const hasPrimaryNavigation = (fixture: ComponentFixture<AppComponent>): boolean =>
  fixture.debugElement.query(By.directive(MojPrimaryNavigationComponent)) !== null;

const navigateToUrl = async (fixture: ComponentFixture<AppComponent>, router: Router, url: string): Promise<void> => {
  await fixture.ngZone!.run(async () => {
    await router.navigateByUrl(url);
  });
  fixture.detectChanges();
};

const callAppComponentMethod = <T>(methodName: string, context: object, ...args: unknown[]): T =>
  (AppComponent.prototype as unknown as Record<string, (...methodArgs: unknown[]) => T>)[methodName].call(
    context,
    ...args,
  );

const getDefendantAccountRoutes = (): Routes => [
  {
    path: `${FINES_ROUTING_PATHS.root}/${FINES_ACC_ROUTING_PATHS.root}/${FINES_ACC_DEFENDANT_ROUTING_PATHS.root}/:accountId`,
    children: [
      {
        path: FINES_ACC_DEFENDANT_ROUTING_PATHS.children.details,
        component: DummyDashboardRouteComponent,
      },
      {
        path: '',
        data: {
          [HIDE_PRIMARY_NAV_ROUTE_DATA_KEY]: true,
        },
        children: [
          {
            path: `${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.note}/add`,
            component: DummyDashboardRouteComponent,
          },
        ],
      },
    ],
  },
];
describe('AppComponent - browser', () => {
  const mockDocumentLocation = {
    location: {
      href: '',
    },
  };
  let globalStore: GlobalStoreType;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let dateService: any;

  beforeEach(() => {
    const dateServiceSpy = createSpyObj(DateService, [
      'convertMillisecondsToMinutes',
      'calculateMinutesDifference',
      'getFromIso',
      'getDateNow',
    ]);

    TestBed.configureTestingModule({
      imports: [
        AppComponent,
        MojHeaderComponent,
        MojHeaderNavigationItemComponent,
        GovukFooterComponent,
        MojAlertComponent,
        MojPrimaryNavigationComponent,
        RouterModule.forRoot([]),
      ],
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
        { provide: DateService, useValue: dateServiceSpy },
        { provide: PLATFORM_ID, useValue: 'browser' },
      ],
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    dateService = TestBed.inject(DateService) as any;
    globalStore = TestBed.inject(GlobalStore);
  });

  beforeEach(() => {
    globalStore.setTokenExpiry(mockTokenExpiry);
    globalStore.setUserState(OPAL_USER_STATE_MOCK);
    globalStore.setFeatureFlags(DEFAULT_RELEASE_FEATURE_FLAGS);
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render a GOV.UK skip link before the page content', () => {
    globalStore.setFeatureFlags({ ...DEFAULT_RELEASE_FEATURE_FLAGS, [RELEASE_1A_1_2_FEATURE_FLAG]: true });
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();

    const skipLinkComponent = fixture.nativeElement.querySelector('opal-lib-govuk-skip-link') as HTMLElement;
    const skipLink = fixture.nativeElement.querySelector('.govuk-skip-link') as HTMLAnchorElement;

    expect(skipLinkComponent).toBe(fixture.nativeElement.firstElementChild);
    expect(skipLink).toBe(skipLinkComponent.firstElementChild);
    expect(skipLink.textContent?.trim()).toBe('Skip to main content');
    expect(skipLink.getAttribute('href')).toBe(`${window.location.pathname}#main-content`);
    expect(skipLink.dataset['module']).toBe('govuk-skip-link');
    expect(fixture.nativeElement.querySelector(skipLink.hash)?.id).toBe('main-content');
  });

  it('should not render a GOV.UK skip link when release-1a-1-2 is disabled', () => {
    globalStore.setFeatureFlags({ ...DEFAULT_RELEASE_FEATURE_FLAGS, [RELEASE_1A_1_2_FEATURE_FLAG]: false });
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('opal-lib-govuk-skip-link')).toBeNull();
  });

  it('should initialize launchDarklyFlags and subscribe to launchDarklyFlags$', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn<any, any>(app['launchDarklyService'], 'initializeLaunchDarklyFlags').mockReturnValue(Promise.resolve());

    fixture.detectChanges();

    expect(app['launchDarklyService'].initializeLaunchDarklyFlags).toHaveBeenCalled();
  });

  it('should test handle authentication when authenticated is false', () => {
    globalStore.setAuthenticated(false);

    const fixture = TestBed.createComponent(AppComponent);
    const component = fixture.componentInstance;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const spy = vi.spyOn<any, any>(component, 'handleRedirect').mockImplementation(() => {
      mockDocumentLocation.location.href = SSO_ENDPOINTS.login;
    });

    component.handleAuthentication();

    expect(spy).toHaveBeenCalledExactlyOnceWith(SSO_ENDPOINTS.login);
    expect(mockDocumentLocation.location.href).toBe(SSO_ENDPOINTS.login);
  });

  it('should test handle authentication when authenticated is true', () => {
    globalStore.setAuthenticated(true);

    const fixture = TestBed.createComponent(AppComponent);
    const component = fixture.componentInstance;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const spy = vi.spyOn<any, any>(component, 'handleRedirect').mockImplementation(() => {
      mockDocumentLocation.location.href = SSO_ENDPOINTS.logout;
    });

    component.handleAuthentication();

    expect(spy).toHaveBeenCalledExactlyOnceWith(SSO_ENDPOINTS.logout);
    expect(mockDocumentLocation.location.href).toBe(SSO_ENDPOINTS.logout);
  });

  it.each(['business units', 'files'] as const)(
    'should request logout without application confirmation when ACI has selected %s',
    (selection) => {
      globalStore.setAuthenticated(true);
      const finesApiStore = TestBed.inject(FinesApiStore);
      finesApiStore.setSelectedBusinessUnitIds([77]);
      if (selection === 'files') {
        finesApiStore.setSelectedFileIds(['123']);
      }
      expect(finesApiStore.unsavedChanges()).toBe(true);

      const fixture = TestBed.createComponent(AppComponent);
      const component = fixture.componentInstance;
      const redirectSpy = vi.spyOn(component, 'handleRedirect').mockImplementation(() => {});
      const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);

      component.handleAuthentication();

      expect(redirectSpy).toHaveBeenCalledExactlyOnceWith(SSO_ENDPOINTS.logout);
      expect(confirmSpy).not.toHaveBeenCalled();
      confirmSpy.mockRestore();
    },
  );

  it('should unsubscribe from the timeout interval subscription', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const component = fixture.componentInstance;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn<any, any>(component['ngUnsubscribe'], 'next');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn<any, any>(component['ngUnsubscribe'], 'complete');

    component.ngOnDestroy();

    expect(component['ngUnsubscribe'].next).toHaveBeenCalled();
    expect(component['ngUnsubscribe'].complete).toHaveBeenCalled();
  });

  it('should show expired warning when remaining minutes is zero', () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(AppComponent);
    const component = fixture.componentInstance;
    const expiryTime = DateTime.now().toISO();
    globalStore.setTokenExpiry({ expiry: expiryTime, warningThresholdInMilliseconds: 300000 }); // 5 minutes
    dateService.convertMillisecondsToMinutes.mockReturnValue(5);
    dateService.calculateMinutesDifference.mockReturnValue(0);

    component.showExpiredWarning = true;

    fixture.detectChanges();

    expect(component.showExpiredWarning).toBe(true);

    vi.runOnlyPendingTimers();
    vi.useRealTimers();
  });

  it('should return early when token expiry is not available', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const component = fixture.componentInstance;
    globalStore.setTokenExpiry(null as never);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const setupTimerSubSpy = vi.spyOn<any, any>(component, 'setupTimerSub');

    component['initializeTimeoutInterval']();

    expect(dateService.convertMillisecondsToMinutes).not.toHaveBeenCalled();
    expect(setupTimerSubSpy).not.toHaveBeenCalled();
  });

  it('should handle no expiry case correctly', () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(AppComponent);
    const component = fixture.componentInstance;

    globalStore.setTokenExpiry({ expiry: null, warningThresholdInMilliseconds: 300000 }); // 5 minutes
    dateService.convertMillisecondsToMinutes.mockReturnValue(5);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const setupTimerSubSpy = vi.spyOn<any, any>(
      component as unknown as {
        setupTimerSub: (expiry: string) => void;
      },
      'setupTimerSub',
    );

    component.ngOnInit();
    component['initializeTimeoutInterval']();

    // No timer should be set
    expect(setupTimerSubSpy).not.toHaveBeenCalled();

    vi.runOnlyPendingTimers();
    vi.useRealTimers();
  });

  it('should convert warningThresholdInMilliseconds to minutes', () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(AppComponent);
    const component = fixture.componentInstance;
    const expiryTime = DateTime.now().plus({ minutes: 10 }).toISO();
    globalStore.setTokenExpiry({ expiry: expiryTime, warningThresholdInMilliseconds: null });
    dateService.convertMillisecondsToMinutes.mockReturnValue(0);

    component.ngOnInit();
    component['initializeTimeoutInterval']();

    expect(dateService.convertMillisecondsToMinutes).toHaveBeenCalledWith(0);
    expect(component.thresholdInMinutes).toBe(0);

    // Clean up pending timers
    vi.advanceTimersByTime(component['POLL_INTERVAL'] * 1000);
    vi.runOnlyPendingTimers();
    vi.useRealTimers();
  });

  it('requests the session expiry on startup for a stub login', () => {
    globalStore.setSsoEnabled(false);
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();

    const http = TestBed.inject(HttpTestingController);
    const expiry = { expiry: new Date(Date.now() + 600000).toISOString(), warningThresholdInMilliseconds: 300000 };
    http.expectOne({ method: 'GET', url: '/session/expiry' }).flush(expiry);
    expect(globalStore.tokenExpiry()).toEqual(expiry);
  });

  it('should not set up token expiry if sessionService.getTokenExpiry does not emit', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const component = fixture.componentInstance;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn<any, any>(component['sessionService'], 'getTokenExpiry').mockReturnValue(new Observable());

    component['setupTokenExpiry']();

    expect(component['sessionService'].getTokenExpiry).toHaveBeenCalled();
  });

  it('should use a dedicated live announcement for the session expiry warning', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const component = fixture.componentInstance;

    component.thresholdInMinutes = 10;
    component.minutesRemaining$ = of(10);

    fixture.detectChanges();

    const liveRegionDebugElement = fixture.debugElement.query(By.directive(CustomDeferredLiveRegionAnnouncement));
    const alertDebugElement = fixture.debugElement.query(By.directive(MojAlertComponent));

    expect(liveRegionDebugElement).toBeTruthy();
    expect(alertDebugElement).toBeTruthy();

    const liveRegion = liveRegionDebugElement.componentInstance as CustomDeferredLiveRegionAnnouncement;
    const alert = alertDebugElement.componentInstance as MojAlertComponent;

    expect(liveRegion.message).toBe(
      'Warning: Your session will expire soon. Please save your work and log out, then log back in to continue.',
    );
    expect(liveRegion.role).toBe('alert');
    expect(alert.enableLiveAnnouncement).toBe(false);
  });

  it('should keep the same live announcement when the session expiry countdown changes', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const component = fixture.componentInstance;
    const minutesRemaining = new Subject<number>();

    component.thresholdInMinutes = 10;
    component.minutesRemaining$ = minutesRemaining.asObservable();

    fixture.detectChanges();

    minutesRemaining.next(10);
    fixture.detectChanges();

    const initialLiveRegion = fixture.debugElement.query(By.directive(CustomDeferredLiveRegionAnnouncement));

    expect(initialLiveRegion).toBeTruthy();

    const initialLiveRegionInstance = initialLiveRegion.componentInstance;

    minutesRemaining.next(9);
    fixture.detectChanges();

    const updatedLiveRegion = fixture.debugElement.query(By.directive(CustomDeferredLiveRegionAnnouncement));

    expect(updatedLiveRegion).toBeTruthy();
    expect(updatedLiveRegion.componentInstance).toBe(initialLiveRegionInstance);
  });

  it('should not render the session expiry live announcement outside the warning threshold', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const component = fixture.componentInstance;

    component.thresholdInMinutes = 10;
    component.minutesRemaining$ = of(11);

    fixture.detectChanges();

    const liveRegion = fixture.debugElement.query(By.directive(CustomDeferredLiveRegionAnnouncement));

    expect(liveRegion).toBeNull();
  });

  it('should include the banner error title and message in the alert aria-label', () => {
    globalStore.setAuthenticated(true);
    globalStore.setBannerError({
      error: true,
      title: 'Something went wrong',
      message: 'Unable to load case details',
      operationId: '123456',
    });

    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();

    const alertDebugElement = fixture.debugElement.query(By.directive(MojAlertComponent));

    expect(alertDebugElement).toBeTruthy();

    const alert = alertDebugElement.componentInstance as MojAlertComponent;

    expect(alert.ariaLabel).toBe('Something went wrong. Unable to load case details');
  });

  it('should track page views on navigation end', () => {
    globalStore.setAuthenticated(true);

    const router = TestBed.inject(Router);
    router.resetConfig([{ path: 'test', component: DummyDashboardRouteComponent }]);

    const fixture = TestBed.createComponent(AppComponent);
    const component = fixture.componentInstance;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn<any, any>(component['appInsightsService'], 'logPageView');

    fixture.detectChanges();

    return navigateToUrl(fixture, router, '/test').then(() => {
      expect(component['appInsightsService'].logPageView).toHaveBeenCalledWith('test', '/test');
    });
  });

  it('should fall back to "unknown" when a navigation event has no trailing page segment', () => {
    const logPageView = vi.fn();

    callAppComponentMethod<void>('trackPageViews', {
      platformId: 'browser',
      navigationEnd$: of({
        url: { split: () => ['/test'] },
        urlAfterRedirects: {
          split: () => ({
            pop: () => undefined,
          }),
        },
      }),
      ngUnsubscribe: new Subject<void>(),
      appInsightsService: { logPageView },
    });

    expect(logPageView).toHaveBeenCalledWith('unknown', '/test');
  });

  it('should resolve Search as the active item for the default landing route', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const component = fixture.componentInstance;

    expect(
      component['getDashboardTypeFromUrl'](
        `${FINES_ROUTING_PATHS.root}/${FINES_DASHBOARD_ROUTING_PATHS.root}/${FINES_DASHBOARD_ROUTING_PATHS.children.search}`,
      ),
    ).toBe('search');
  });

  it('should resolve Search as the active item when dashboard type segment is missing', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const component = fixture.componentInstance;

    expect(
      component['getDashboardTypeFromUrl'](`${FINES_ROUTING_PATHS.root}/${FINES_DASHBOARD_ROUTING_PATHS.root}`),
    ).toBe('search');
  });

  it('should not set an active top-level tab for non-dashboard routes', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const component = fixture.componentInstance;

    expect(
      component['getDashboardTypeFromUrl'](
        `${FINES_ROUTING_PATHS.root}/${FINES_DRAFT_ROUTING_PATHS.root}/${FINES_DRAFT_ROUTING_PATHS.children.createAndManage}`,
      ),
    ).toBe('');
  });

  it('should not set an active top-level tab for unknown dashboard types', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const component = fixture.componentInstance;

    expect(
      component['getDashboardTypeFromUrl'](`${FINES_ROUTING_PATHS.root}/${FINES_DASHBOARD_ROUTING_PATHS.root}/unknown`),
    ).toBe('');
  });

  it('should configure primary navigation to use path-driven mode', () => {
    globalStore.setAuthenticated(true);
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();

    const primaryNavigation = fixture.debugElement.query(By.directive(MojPrimaryNavigationComponent))
      .componentInstance as MojPrimaryNavigationComponent;

    expect(primaryNavigation.useFragmentNavigation).toBe(false);
  });

  it.each([
    {
      description: 'hide Reports in primary navigation when the user lacks all report permissions',
      permissions: [],
      featureFlags: DEFAULT_RELEASE_FEATURE_FLAGS,
      expectedReportsVisible: false,
    },
    {
      description: 'show Reports in primary navigation when the user has a report permission in any business unit',
      permissions: [REPORTS_PERMISSIONS[0]],
      featureFlags: DEFAULT_RELEASE_FEATURE_FLAGS,
      expectedReportsVisible: true,
    },
    {
      description: 'hide Reports in primary navigation when release-1c enforcement operational reporting is disabled',
      permissions: [REPORTS_PERMISSIONS[0]],
      featureFlags: {
        ...DEFAULT_RELEASE_FEATURE_FLAGS,
        [RELEASE_1C_ENFORCEMENT_OPERATIONAL_REPORTING_FEATURE_FLAG]: false,
      },
      expectedReportsVisible: false,
    },
  ])('should $description', ({ permissions, featureFlags, expectedReportsVisible }) => {
    globalStore.setAuthenticated(true);
    globalStore.setFeatureFlags(featureFlags);
    globalStore.setUserState(createUserStateWithPermissions(permissions));

    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();

    if (expectedReportsVisible) {
      expect(getPrimaryNavigationTexts(fixture)).toContain('Reports');
    } else {
      expect(getPrimaryNavigationTexts(fixture)).not.toContain('Reports');
    }
  });

  it('should hide Search in primary navigation when the user lacks all search permissions', () => {
    globalStore.setAuthenticated(true);
    globalStore.setUserState(createUserStateWithPermissions([]));

    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();

    expect(getPrimaryNavigationTexts(fixture)).not.toContain('Search');
  });

  it('should show Search in primary navigation when the user has a search permission in any business unit', () => {
    globalStore.setAuthenticated(true);
    globalStore.setUserState(createUserStateWithPermissions([SEARCH_PERMISSIONS[0]]));

    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();

    expect(getPrimaryNavigationTexts(fixture)).toContain('Search');
  });

  it('should hide Search in primary navigation when release-1b is disabled and the user has a search permission', () => {
    globalStore.setAuthenticated(true);
    globalStore.setFeatureFlags({ 'release-1a': true, 'release-1b': false });
    globalStore.setUserState(createUserStateWithPermissions([SEARCH_PERMISSIONS[0]]));

    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();

    expect(getPrimaryNavigationTexts(fixture)).not.toContain('Search');
  });

  it('should hide Accounts in primary navigation when the user lacks all accounts permissions', () => {
    globalStore.setAuthenticated(true);
    globalStore.setUserState(createUserStateWithPermissions([]));

    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();

    expect(getPrimaryNavigationTexts(fixture)).not.toContain('Accounts');
  });

  it('should show Accounts in primary navigation when the user has an accounts permission in any business unit', () => {
    globalStore.setAuthenticated(true);
    globalStore.setUserState(createUserStateWithPermissions([ACCOUNTS_PERMISSIONS[1]]));

    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();

    expect(getPrimaryNavigationTexts(fixture)).toContain('Accounts');
  });

  it('should hide Accounts in primary navigation when release-1a is disabled and the user only has draft accounts permission', () => {
    globalStore.setAuthenticated(true);
    globalStore.setFeatureFlags({
      ...DEFAULT_RELEASE_FEATURE_FLAGS,
      [RELEASE_1A_FEATURE_FLAG]: false,
    });
    globalStore.setUserState(createUserStateWithPermissions([ACCOUNTS_PERMISSIONS[1]]));

    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();

    expect(getPrimaryNavigationTexts(fixture)).not.toContain('Accounts');
  });

  it('should show Accounts in primary navigation when release-1c-write-off is enabled and the user has consolidation permission', () => {
    globalStore.setAuthenticated(true);
    globalStore.setFeatureFlags({
      ...DEFAULT_RELEASE_FEATURE_FLAGS,
      [RELEASE_1A_FEATURE_FLAG]: false,
    });
    globalStore.setUserState(createUserStateWithPermissions([ACCOUNTS_PERMISSIONS[2]]));

    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();

    expect(getPrimaryNavigationTexts(fixture)).toContain('Accounts');
  });

  it('should hide Accounts in primary navigation when release-1c-write-off is disabled and the user only has consolidation permission', () => {
    globalStore.setAuthenticated(true);
    globalStore.setFeatureFlags({ 'release-1a': true, 'release-1c-write-off': false });
    globalStore.setUserState(createUserStateWithPermissions([ACCOUNTS_PERMISSIONS[2]]));

    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();

    expect(getPrimaryNavigationTexts(fixture)).not.toContain('Accounts');
  });

  it('should show Administration in primary navigation when release-1c-administration is enabled', () => {
    globalStore.setAuthenticated(true);
    globalStore.setUserState(createUserStateWithPermissions([]));

    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();

    expect(getPrimaryNavigationTexts(fixture)).toContain('Administration');
  });

  it('should hide Administration in primary navigation when release-1c-administration is disabled', () => {
    globalStore.setAuthenticated(true);
    globalStore.setFeatureFlags({
      ...DEFAULT_RELEASE_FEATURE_FLAGS,
      [RELEASE_1C_ADMINISTRATION_FEATURE_FLAG]: false,
    });
    globalStore.setUserState(createUserStateWithPermissions([]));

    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();

    expect(getPrimaryNavigationTexts(fixture)).not.toContain('Administration');
  });

  it.each([
    {
      name: 'payment permission and Cash enabled',
      permissions: [FINES_PERMISSIONS['process-and-allocate-payments']],
      cash: true,
      banking: false,
      visible: true,
    },
    {
      name: 'banking permission with Cash disabled',
      permissions: [FINES_PERMISSIONS['view-interface-files']],
      cash: false,
      banking: true,
      visible: true,
    },
    {
      name: 'payment permission with Cash disabled',
      permissions: [FINES_PERMISSIONS['process-and-allocate-payments']],
      cash: false,
      banking: true,
      visible: false,
    },
    { name: 'no permissions', permissions: [], cash: true, banking: true, visible: false },
    {
      name: 'no enabled features',
      permissions: [FINES_PERMISSIONS['view-interface-files']],
      cash: false,
      banking: false,
      visible: false,
    },
  ])('renders the Finance tab according to $name', ({ permissions, cash, banking, visible }) => {
    globalStore.setAuthenticated(true);
    globalStore.setFeatureFlags({
      ...DEFAULT_RELEASE_FEATURE_FLAGS,
      [RELEASE_1C_FINANCIAL_MOVEMENTS_FEATURE_FLAG]: cash,
      [RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG]: banking,
    });
    globalStore.setUserState(createUserStateWithPermissions(permissions));
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    expect(getPrimaryNavigationTexts(fixture).includes('Finance')).toBe(visible);
  });

  it('should show the primary navigation on browse routes', async () => {
    globalStore.setAuthenticated(true);

    const router = TestBed.inject(Router);
    const browseRoute = `/${FINES_ROUTING_PATHS.root}/${FINES_DASHBOARD_ROUTING_PATHS.root}/${FINES_DASHBOARD_ROUTING_PATHS.children.accounts}`;

    router.resetConfig([
      {
        path: `${FINES_ROUTING_PATHS.root}/${FINES_DASHBOARD_ROUTING_PATHS.root}/${FINES_DASHBOARD_ROUTING_PATHS.children.accounts}`,
        component: DummyDashboardRouteComponent,
      },
    ]);

    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();

    await navigateToUrl(fixture, router, browseRoute);

    expect(hasPrimaryNavigation(fixture)).toBe(true);
  });

  it('should hide the primary navigation on journey routes such as Create account', async () => {
    globalStore.setAuthenticated(true);

    const router = TestBed.inject(Router);
    const createAccountRoute = `/${FINES_ROUTING_PATHS.root}/${FINES_MAC_ROUTING_PATHS.root}/${FINES_MAC_ROUTING_PATHS.children.createAccount}`;

    router.resetConfig([
      {
        path: `${FINES_ROUTING_PATHS.root}/${FINES_MAC_ROUTING_PATHS.root}/${FINES_MAC_ROUTING_PATHS.children.createAccount}`,
        component: DummyDashboardRouteComponent,
        data: {
          [HIDE_PRIMARY_NAV_ROUTE_DATA_KEY]: true,
        },
      },
    ]);

    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();

    await navigateToUrl(fixture, router, createAccountRoute);

    expect(hasPrimaryNavigation(fixture)).toBe(false);
  });

  it('should hide the primary navigation on the first render for deep-linked account journeys', async () => {
    globalStore.setAuthenticated(true);

    const router = TestBed.inject(Router);
    const addAccountNoteRoute = `/${FINES_ROUTING_PATHS.root}/${FINES_ACC_ROUTING_PATHS.root}/${FINES_ACC_DEFENDANT_ROUTING_PATHS.root}/123/${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.note}/add`;
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;

    router.resetConfig(getDefendantAccountRoutes());
    window.history.replaceState({}, '', addAccountNoteRoute);

    try {
      const fixture = TestBed.createComponent(AppComponent);
      fixture.detectChanges();

      expect(hasPrimaryNavigation(fixture)).toBe(false);

      await fixture.whenStable();
      fixture.detectChanges();

      expect(hasPrimaryNavigation(fixture)).toBe(false);
    } finally {
      window.history.replaceState({}, '', currentUrl);
    }
  });

  it('should keep the primary navigation visible on the first render for deep-linked browse routes', async () => {
    globalStore.setAuthenticated(true);

    const router = TestBed.inject(Router);
    const browseRoute = `/${FINES_ROUTING_PATHS.root}/${FINES_ACC_ROUTING_PATHS.root}/${FINES_ACC_DEFENDANT_ROUTING_PATHS.root}/123/${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.details}`;
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;

    router.resetConfig(getDefendantAccountRoutes());
    window.history.replaceState({}, '', browseRoute);

    try {
      const fixture = TestBed.createComponent(AppComponent);
      fixture.detectChanges();

      expect(hasPrimaryNavigation(fixture)).toBe(true);

      await fixture.whenStable();
      fixture.detectChanges();

      expect(hasPrimaryNavigation(fixture)).toBe(true);
    } finally {
      window.history.replaceState({}, '', currentUrl);
    }
  });

  it('should hide the primary navigation for nested account journeys such as Add Account Note', async () => {
    globalStore.setAuthenticated(true);

    const router = TestBed.inject(Router);
    const addAccountNoteRoute = `/${FINES_ROUTING_PATHS.root}/${FINES_ACC_ROUTING_PATHS.root}/${FINES_ACC_DEFENDANT_ROUTING_PATHS.root}/123/${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.note}/add`;
    router.resetConfig(getDefendantAccountRoutes());

    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();

    await navigateToUrl(fixture, router, addAccountNoteRoute);

    expect(hasPrimaryNavigation(fixture)).toBe(false);
  });

  it('should hide the primary navigation when entering a journey and show it again when returning to browse mode', async () => {
    globalStore.setAuthenticated(true);

    const router = TestBed.inject(Router);
    const browseRoute = `/${FINES_ROUTING_PATHS.root}/${FINES_ACC_ROUTING_PATHS.root}/${FINES_ACC_DEFENDANT_ROUTING_PATHS.root}/123/${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.details}`;
    const addAccountNoteRoute = `/${FINES_ROUTING_PATHS.root}/${FINES_ACC_ROUTING_PATHS.root}/${FINES_ACC_DEFENDANT_ROUTING_PATHS.root}/123/${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.note}/add`;

    router.resetConfig(getDefendantAccountRoutes());

    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();

    await navigateToUrl(fixture, router, browseRoute);
    expect(hasPrimaryNavigation(fixture)).toBe(true);

    await navigateToUrl(fixture, router, addAccountNoteRoute);
    expect(hasPrimaryNavigation(fixture)).toBe(false);

    await navigateToUrl(fixture, router, browseRoute);
    expect(hasPrimaryNavigation(fixture)).toBe(true);
  });
  it('should navigate to the selected dashboard type from primary navigation', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const component = fixture.componentInstance;
    const navigateSpy = vi.spyOn(component['router'], 'navigate').mockResolvedValue(true);

    component.onPrimaryNavSelected('reports');

    expect(navigateSpy).toHaveBeenCalledWith([
      '/',
      FINES_ROUTING_PATHS.root,
      FINES_DASHBOARD_ROUTING_PATHS.root,
      'reports',
    ]);
  });

  it('should route when primary nav emits navigationItemSelected in path-driven mode', () => {
    globalStore.setAuthenticated(true);
    const fixture = TestBed.createComponent(AppComponent);
    const component = fixture.componentInstance;
    const navigateSpy = vi.spyOn(component['router'], 'navigate').mockResolvedValue(true);
    fixture.detectChanges();

    const primaryNavigation = fixture.debugElement.query(By.directive(MojPrimaryNavigationComponent))
      .componentInstance as MojPrimaryNavigationComponent;
    primaryNavigation.navigationItemSelected.emit('accounts');

    expect(navigateSpy).toHaveBeenCalledWith([
      '/',
      FINES_ROUTING_PATHS.root,
      FINES_DASHBOARD_ROUTING_PATHS.root,
      'accounts',
    ]);
  });

  it('should ignore invalid primary navigation selection values', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const component = fixture.componentInstance;
    const navigateSpy = vi.spyOn(component['router'], 'navigate').mockResolvedValue(true);

    component.onPrimaryNavSelected('unknown');

    expect(navigateSpy).not.toHaveBeenCalled();
  });

  it('should not perform top-level navigation for search tab fragments', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const component = fixture.componentInstance;
    const navigateSpy = vi.spyOn(component['router'], 'navigate').mockResolvedValue(true);

    component.onPrimaryNavSelected('individuals');

    expect(navigateSpy).not.toHaveBeenCalled();
  });

  it('should keep Search active for search fragments and still allow top-level nav switching', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const component = fixture.componentInstance;
    const navigateSpy = vi.spyOn(component['router'], 'navigate').mockResolvedValue(true);

    expect(
      component['getDashboardTypeFromUrl'](
        `${FINES_ROUTING_PATHS.root}/${FINES_DASHBOARD_ROUTING_PATHS.root}/${FINES_DASHBOARD_ROUTING_PATHS.children.search}#individuals`,
      ),
    ).toBe('search');

    component.onPrimaryNavSelected('finance');

    expect(navigateSpy).toHaveBeenCalledWith([
      '/',
      FINES_ROUTING_PATHS.root,
      FINES_DASHBOARD_ROUTING_PATHS.root,
      'finance',
    ]);
  });

  it('should use the router snapshot when computing initial primary nav visibility after navigation', () => {
    const isPrimaryNavigationHiddenSpy = vi.fn().mockReturnValue(true);
    const getCurrentUrlBeforeInitialNavigationSpy = vi.fn();

    const result = callAppComponentMethod<boolean>('getInitialPrimaryNavigationHidden', {
      router: {
        navigated: true,
        routerState: {
          snapshot: {
            root: 'snapshot-root',
          },
        },
      },
      isPrimaryNavigationHidden: isPrimaryNavigationHiddenSpy,
      getCurrentUrlBeforeInitialNavigation: getCurrentUrlBeforeInitialNavigationSpy,
      isPrimaryNavigationHiddenForInitialUrl: vi.fn(),
    });

    expect(result).toBe(true);
    expect(isPrimaryNavigationHiddenSpy).toHaveBeenCalledWith('snapshot-root');
    expect(getCurrentUrlBeforeInitialNavigationSpy).not.toHaveBeenCalled();
  });

  it('should prefer Location.path when determining the current URL before initial navigation', () => {
    const pathSpy = vi.fn().mockReturnValue('/from-location?tab=search#summary');

    const result = callAppComponentMethod<string>('getCurrentUrlBeforeInitialNavigation', {
      location: { path: pathSpy },
      document: {
        location: {
          pathname: '/from-document',
          search: '?from=document',
          hash: '#fragment',
        },
      },
      router: { url: '/from-router' },
    });

    expect(result).toBe('/from-location?tab=search#summary');
    expect(pathSpy).toHaveBeenCalledWith(true);
  });

  it('should fall back to router.url when browser location is unavailable before initial navigation', () => {
    const result = callAppComponentMethod<string>('getCurrentUrlBeforeInitialNavigation', {
      location: { path: vi.fn().mockReturnValue('') },
      document: { location: null },
      router: { url: '/from-router' },
    });

    expect(result).toBe('/from-router');
  });

  it('should hide the primary navigation for MAC and consolidation initial deep links', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const component = fixture.componentInstance;

    expect(
      component['isPrimaryNavigationHiddenForInitialUrl'](
        `/${FINES_ROUTING_PATHS.root}/${FINES_MAC_ROUTING_PATHS.root}/${FINES_MAC_ROUTING_PATHS.children.createAccount}`,
      ),
    ).toBe(true);
    expect(
      component['isPrimaryNavigationHiddenForInitialUrl'](
        `/${FINES_ROUTING_PATHS.root}/${FINES_CON_ROUTING_PATHS.root}/${FINES_CON_ROUTING_PATHS.children.selectBusinessUnit}`,
      ),
    ).toBe(true);
  });

  it('should only hide the primary navigation for supported account journey deep links', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const component = fixture.componentInstance;

    expect(
      component['isPrimaryNavigationHiddenForInitialUrl'](
        `/${FINES_ROUTING_PATHS.root}/${FINES_ACC_ROUTING_PATHS.root}/${FINES_ACC_MINOR_CREDITOR_ROUTING_PATHS.root}/123/${FINES_ACC_MINOR_CREDITOR_ROUTING_PATHS.children.note}/add`,
      ),
    ).toBe(true);
    expect(
      component['isPrimaryNavigationHiddenForInitialUrl'](
        `/${FINES_ROUTING_PATHS.root}/${FINES_ACC_ROUTING_PATHS.root}/${FINES_ACC_MINOR_CREDITOR_ROUTING_PATHS.root}/123/${FINES_ACC_MINOR_CREDITOR_ROUTING_PATHS.children.details}`,
      ),
    ).toBe(false);
    expect(
      component['isPrimaryNavigationHiddenForInitialUrl'](
        `/${FINES_ROUTING_PATHS.root}/${FINES_DASHBOARD_ROUTING_PATHS.root}/${FINES_DASHBOARD_ROUTING_PATHS.children.finance}`,
      ),
    ).toBe(false);
    expect(
      component['isPrimaryNavigationHiddenForInitialUrl'](
        `/${FINES_ROUTING_PATHS.root}/${FINES_ACC_ROUTING_PATHS.root}/unknown/123/note/add`,
      ),
    ).toBe(false);
  });

  it.each([FINES_ACC_WRITE_OFF_ROUTING_PATHS.selectType, FINES_ACC_WRITE_OFF_ROUTING_PATHS.denied])(
    'should hide primary navigation for the initial Write Off %s URL',
    (path) => {
      const component = TestBed.createComponent(AppComponent).componentInstance;

      expect(
        component['isPrimaryNavigationHiddenForInitialUrl'](
          `/${FINES_ROUTING_PATHS.root}/${FINES_ACC_ROUTING_PATHS.root}/${FINES_ACC_DEFENDANT_ROUTING_PATHS.root}/123/${FINES_ACC_WRITE_OFF_ROUTING_PATHS.root}/${path}`,
        ),
      ).toBe(true);
    },
  );

  it('should update document location when handling a redirect', () => {
    const documentLocation = { href: '' };

    callAppComponentMethod<void>('handleRedirect', { document: { location: documentLocation } }, SSO_ENDPOINTS.logout);

    expect(documentLocation.href).toBe(SSO_ENDPOINTS.logout);
  });
  it('should update the active navigation item when the router navigates between dashboard tabs', async () => {
    globalStore.setAuthenticated(true);

    const router = TestBed.inject(Router);
    router.resetConfig([
      {
        path: `${FINES_ROUTING_PATHS.root}/${FINES_DASHBOARD_ROUTING_PATHS.root}/:dashboardType`,
        component: DummyDashboardRouteComponent,
      },
    ]);

    const fixture = TestBed.createComponent(AppComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    await fixture.ngZone!.run(async () => {
      await router.navigateByUrl(
        `/${FINES_ROUTING_PATHS.root}/${FINES_DASHBOARD_ROUTING_PATHS.root}/${FINES_DASHBOARD_ROUTING_PATHS.children.reports}`,
      );
    });
    fixture.detectChanges();

    expect(component.activeNavigationItem()).toBe(FINES_DASHBOARD_ROUTING_PATHS.children.reports);
  });
});

describe('AppComponent - server', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        AppComponent,
        MojHeaderComponent,
        MojHeaderNavigationItemComponent,
        GovukFooterComponent,
        MojAlertComponent,
        RouterModule.forRoot([]),
      ],
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
        { provide: PLATFORM_ID, useValue: 'server' },
      ],
    });
  });

  beforeEach(() => {
    mockTokenExpiry.expiry = '2023-07-03T12:30:00Z';
  });

  it('should not initialize LaunchDarkly on server', () => {
    const launchDarklyService = TestBed.inject(LaunchDarklyService);
    const initializeLaunchDarklyClientSpy = vi
      .spyOn(launchDarklyService, 'initializeLaunchDarklyClient')
      .mockImplementation(() => undefined);
    const initializeLaunchDarklyFlagsSpy = vi
      .spyOn(launchDarklyService, 'initializeLaunchDarklyFlags')
      .mockResolvedValue(undefined);
    const initializeLaunchDarklyChangeListenerSpy = vi
      .spyOn(launchDarklyService, 'initializeLaunchDarklyChangeListener')
      .mockImplementation(() => undefined);

    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();

    expect(initializeLaunchDarklyClientSpy).not.toHaveBeenCalled();
    expect(initializeLaunchDarklyFlagsSpy).not.toHaveBeenCalled();
    expect(initializeLaunchDarklyChangeListenerSpy).not.toHaveBeenCalled();
  });

  it('should not call getTokenExpiry as on server ', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const component = fixture.componentInstance;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn<any, any>(component['sessionService'], 'getTokenExpiry').mockReturnValue(new Observable());

    component['setupTokenExpiry']();

    expect(component['sessionService'].getTokenExpiry).not.toHaveBeenCalled();
  });

  it('should not track page views on server', () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(AppComponent);
    const component = fixture.componentInstance;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn<any, any>(component['appInsightsService'], 'logPageView');

    component.ngOnInit();
    vi.runOnlyPendingTimers();

    expect(component['appInsightsService'].logPageView).not.toHaveBeenCalled();
    vi.useRealTimers();
  });
});

@Component({ selector: 'app-test-dirty-form', template: '' })
class DirtyFormComponent extends AbstractFormParentBaseComponent {}

it('removes the dirty account editor before navigating to sign in', async () => {
  const canLeave = () => window.dispatchEvent(new Event('beforeunload', { cancelable: true }));
  const replace = vi.fn(canLeave);
  const browser = new Proxy(document, {
    get(target, key) {
      if (key === 'location') return { ...target.location, replace };
      const value = Reflect.get(target, key);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
  TestBed.configureTestingModule({
    providers: [
      ...createAppConfig([
        { path: 'edit', component: FinesAccComponent, children: [{ path: '', component: DirtyFormComponent }] },
      ]).providers,
      provideHttpClientTesting(),
      { provide: DOCUMENT, useValue: browser },
    ],
  });
  const store = TestBed.inject(GlobalStore);
  store.setSsoEnabled(true);
  store.setAuthenticated(true);
  const fixture = TestBed.createComponent(AppComponent);
  fixture.detectChanges();
  await TestBed.inject(Router).navigateByUrl('/edit');
  fixture.detectChanges();
  fixture.debugElement.query(By.directive(DirtyFormComponent)).componentInstance.stateUnsavedChanges = true;
  expect(canLeave()).toBe(false);
  const url = '/opal-fines-service/save';
  const http = TestBed.inject(HttpTestingController);
  http.expectNone('/session/expiry');
  const client = TestBed.inject(HttpClient);
  const error = vi.fn();
  client.post(url, {}).subscribe({ error });
  const save = await vi.waitFor(() => http.expectOne({ method: 'POST', url }));
  expect(save.request.headers.has('Content-Digest')).toBe(true);
  save.flush(null, { status: 401, statusText: 'Unauthorized', headers: { 'X-Opal-Session': 'sign-in' } });
  expect(error).toHaveBeenCalledOnce();
  fixture.detectChanges();
  TestBed.tick();
  expect(replace).toHaveBeenCalledExactlyOnceWith('/sso/login');
  expect(replace).toHaveReturnedWith(true);
  expect(fixture.nativeElement.querySelector('router-outlet')).toBeNull();
  http.verify();
});

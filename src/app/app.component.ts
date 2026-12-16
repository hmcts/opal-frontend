import {
  ChangeDetectorRef,
  Component,
  NgZone,
  OnDestroy,
  OnInit,
  PLATFORM_ID,
  computed,
  inject,
  DOCUMENT,
} from '@angular/core';
import {
  EMPTY,
  Observable,
  Subject,
  Subscription,
  catchError,
  filter,
  finalize,
  from,
  fromEvent,
  map,
  merge,
  of,
  startWith,
  takeUntil,
  takeWhile,
  tap,
  timer,
} from 'rxjs';
import { CommonModule, Location, isPlatformBrowser } from '@angular/common';
import {
  ActivatedRouteSnapshot,
  NavigationCancel,
  NavigationEnd,
  NavigationError,
  Router,
  RouterOutlet,
  RoutesRecognized,
} from '@angular/router';
import {
  MojHeaderComponent,
  MojHeaderNavigationItemComponent,
} from '@hmcts/opal-frontend-common/components/moj/moj-header';
import {
  MojAlertComponent,
  MojAlertContentComponent,
  MojAlertTextComponent,
  MojAlertIconComponent,
  MojAlertHeadingComponent,
} from '@hmcts/opal-frontend-common/components/moj/moj-alert';
import {
  MojPrimaryNavigationComponent,
  MojPrimaryNavigationItemComponent,
} from '@hmcts/opal-frontend-common/components/moj/moj-primary-navigation';
import { CustomDeferredLiveRegionAnnouncement } from '@hmcts/opal-frontend-common/components/custom/custom-deferred-live-region-announcement';
import { GovukFooterComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-footer';
import { HEADER_LINKS, FOOTER_LINKS } from '@hmcts/opal-frontend-common/constants';
import { SSO_ENDPOINTS } from '@hmcts/opal-frontend-common/services/auth-service/constants';
import { DateService } from '@hmcts/opal-frontend-common/services/date-service';
import { SessionService } from '@hmcts/opal-frontend-common/services/session-service';
import type { ISessionTokenExpiry } from '@hmcts/opal-frontend-common/services/session-service/interfaces';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { AppInsightsService } from '@hmcts/opal-frontend-common/services/app-insights-service';
import { LaunchDarklyService } from '@hmcts/opal-frontend-common/services/launch-darkly-service';
import { NAVIGATION_BAR_CONFIGURATION } from '@constants/navigation-bar-configuration.constant';
import { toSignal } from '@angular/core/rxjs-interop';
import { FINES_ROUTING_PATHS } from '@routing/fines/constants/fines-routing-paths.constant';
import { DASHBOARD_PAGE_DEFAULT_TAB } from './pages/dashboard/constants/dashboard-config-default-tab.constant';
import { DashboardPageType } from './pages/dashboard/types/dashboard.type';
import { isDashboardPageType } from './pages/dashboard/constants/dashboard-config.constant';
import { FINES_DASHBOARD_ROUTING_PATHS } from './flows/fines/constants/fines-dashboard-routing-paths.constant';
import { GovukSkipLinkComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-skip-link';
import {
  getAccessiblePrimaryNavigationItems,
  getFeatureFlagReleaseState,
} from './flows/fines/utils/fines-section-permissions.utils';
import { RELEASE_1A_1_2_FEATURE_FLAG } from './flows/fines/constants/release-feature-flags.constant';
import { HIDE_PRIMARY_NAV_ROUTE_DATA_KEY } from '@constants/route-data.constant';
import { FINES_ACC_ROUTING_PATHS } from './flows/fines/fines-acc/routing/constants/fines-acc-routing-paths.constant';
import { FINES_ACC_DEFENDANT_ROUTING_PATHS } from './flows/fines/fines-acc/routing/constants/fines-acc-defendant-routing-paths.constant';
import { FINES_ACC_MINOR_CREDITOR_ROUTING_PATHS } from './flows/fines/fines-acc/routing/constants/fines-acc-minor-creditor-routing-paths.constant';
import { SessionRenewalService } from './services/session-renewal.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    MojHeaderComponent,
    MojHeaderNavigationItemComponent,
    MojAlertComponent,
    MojAlertContentComponent,
    MojAlertTextComponent,
    MojAlertIconComponent,
    MojAlertHeadingComponent,
    GovukFooterComponent,
    GovukSkipLinkComponent,
    MojPrimaryNavigationComponent,
    MojPrimaryNavigationItemComponent,
    CustomDeferredLiveRegionAnnouncement,
  ],
  templateUrl: './app.component.html',
})
export class AppComponent implements OnInit, OnDestroy {
  private readonly document = inject(DOCUMENT);
  private readonly location = inject(Location);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly ngZone = inject(NgZone);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly ngUnsubscribe = new Subject<void>();
  private expiryTimerSubscription?: Subscription;
  private silentRenewalTimerSubscription?: Subscription;
  private absoluteSessionExpiryTimerSubscription?: Subscription;
  private silentRenewalLeadTimeInMilliseconds = 5 * 60 * 1000;
  private silentRenewalFallbackLeadTimeInMilliseconds = 60 * 1000;
  private readonly SILENT_RENEWAL_RETRY_DELAY_IN_MILLISECONDS = 30 * 1000;
  private readonly MAX_SILENT_RENEWAL_RETRY_DELAY_IN_MILLISECONDS = 5 * 60 * 1000;
  private silentRenewalScheduledExpiry?: string;
  private silentRenewalLeadTimeForExpiry?: { expiry: string; leadTimeInMilliseconds: number };
  private silentRenewalRequestExpiry?: string;
  private silentRenewalAttemptCount = 0;
  private silentRenewalRetryAfter = 0;
  private isSilentRenewalInProgress = false;
  private readonly appInsightsService = inject(AppInsightsService);
  private readonly launchDarklyService = inject(LaunchDarklyService);
  private readonly sessionRenewalService = inject(SessionRenewalService);
  private readonly router = inject(Router);
  private readonly navigationEnd$ = this.router.events.pipe(
    filter((event): event is NavigationEnd => event instanceof NavigationEnd),
  );
  private readonly primaryNavigationRouteEvents$ = this.router.events.pipe(
    filter(
      (event): event is RoutesRecognized | NavigationEnd | NavigationCancel | NavigationError =>
        event instanceof RoutesRecognized ||
        event instanceof NavigationEnd ||
        event instanceof NavigationCancel ||
        event instanceof NavigationError,
    ),
  );
  private readonly POLL_INTERVAL = 60;
  private readonly dashboardRouteByType: Record<DashboardPageType, string[]> = {
    search: [
      '/',
      FINES_ROUTING_PATHS.root,
      FINES_DASHBOARD_ROUTING_PATHS.root,
      FINES_DASHBOARD_ROUTING_PATHS.children.search,
    ],
    accounts: [
      '/',
      FINES_ROUTING_PATHS.root,
      FINES_DASHBOARD_ROUTING_PATHS.root,
      FINES_DASHBOARD_ROUTING_PATHS.children.accounts,
    ],
    finance: [
      '/',
      FINES_ROUTING_PATHS.root,
      FINES_DASHBOARD_ROUTING_PATHS.root,
      FINES_DASHBOARD_ROUTING_PATHS.children.finance,
    ],
    reports: [
      '/',
      FINES_ROUTING_PATHS.root,
      FINES_DASHBOARD_ROUTING_PATHS.root,
      FINES_DASHBOARD_ROUTING_PATHS.children.reports,
    ],
    administration: [
      '/',
      FINES_ROUTING_PATHS.root,
      FINES_DASHBOARD_ROUTING_PATHS.root,
      FINES_DASHBOARD_ROUTING_PATHS.children.administration,
    ],
  };

  protected readonly headerLinks = HEADER_LINKS;
  protected readonly footerLinks = FOOTER_LINKS;

  public dateService = inject(DateService);
  public minutesRemaining$!: Observable<number>;
  public thresholdInMinutes!: number;
  public showExpiredWarning = false;
  public readonly sessionService = inject(SessionService);
  public readonly globalStore = inject(GlobalStore);
  public readonly showSkipLink = computed(
    () => getFeatureFlagReleaseState(this.globalStore.featureFlags())[RELEASE_1A_1_2_FEATURE_FLAG] === true,
  );
  public readonly navigationItems = computed(() =>
    getAccessiblePrimaryNavigationItems(
      NAVIGATION_BAR_CONFIGURATION,
      this.globalStore.userState(),
      getFeatureFlagReleaseState(this.globalStore.featureFlags()),
    ),
  );
  public readonly primaryNavigationHidden = toSignal(
    this.primaryNavigationRouteEvents$.pipe(map((event) => this.getPrimaryNavigationHiddenFromRouterEvent(event))),
    {
      initialValue: this.getInitialPrimaryNavigationHidden(),
    },
  );
  public readonly showPrimaryNavigation = computed(
    () =>
      this.globalStore.authenticated() &&
      this.globalStore.userState().status === 'active' &&
      !this.primaryNavigationHidden(),
  );

  public readonly activeNavigationItem = toSignal(
    this.navigationEnd$.pipe(
      map((event) => this.getDashboardTypeFromUrl(event.urlAfterRedirects)),
      startWith(this.getDashboardTypeFromUrl(this.router.url)),
    ),
    { initialValue: '' },
  );

  constructor() {
    // There is something odd with the launch darkly lib that requires us to run it outside of the angular zone to initialize
    // https://angular.io/errors/NG0506
    if (isPlatformBrowser(this.platformId)) {
      this.ngZone.runOutsideAngular(() => {
        this.launchDarklyService.initializeLaunchDarklyClient();
      });
    }
  }

  /** Starts the logout countdown and schedules access token renewal from their respective deadlines. */
  private initializeTimeoutInterval(): void {
    if (!this.globalStore.tokenExpiry()) {
      this.logSilentRenewal('Cannot schedule renewal because session expiry has not been loaded.');
      return;
    }

    const { expiry, warningThresholdInMilliseconds } = this.globalStore.tokenExpiry();
    this.thresholdInMinutes = this.dateService.convertMillisecondsToMinutes(warningThresholdInMilliseconds ?? 0);

    const absoluteExpiry = this.getAbsoluteSessionExpiry();
    if (absoluteExpiry && Number.isFinite(Date.parse(absoluteExpiry))) {
      this.setupTimerSub(absoluteExpiry);
    }

    if (!expiry) {
      this.logSilentRenewal('Cannot schedule renewal because the loaded session has no expiry.');
      return;
    }

    this.scheduleSilentRenewal(expiry);
  }

  /**
   * Sets up a timer subscription to calculate the remaining minutes until the specified expiry time.
   * @param expiry - The expiry time in ISO format.
   */
  private setupTimerSub(expiry: string) {
    this.expiryTimerSubscription?.unsubscribe();
    const expiryTime = this.dateService.getFromIso(expiry);
    this.expiryTimerSubscription = timer(0, this.POLL_INTERVAL * 1000)
      .pipe(
        map(() => this.dateService.calculateMinutesDifference(this.dateService.getDateNow(), expiryTime)),
        tap((remainingMinutes) => {
          this.minutesRemaining$ = of(remainingMinutes);
          this.showExpiredWarning = remainingMinutes === 0;
          this.changeDetector.markForCheck();
        }),
        takeWhile((remainingMinutes) => remainingMinutes > 0, true),
        takeUntil(this.ngUnsubscribe),
      )
      .subscribe();
  }

  /** Schedules one renewal attempt shortly before expiry; the timer is rechecked when a suspended page resumes. */
  private scheduleSilentRenewal(expiry: string): void {
    const expiryTime = Date.parse(expiry);
    if (!Number.isFinite(expiryTime)) {
      this.logSilentRenewal('Cannot schedule renewal because the expiry is invalid.');
      return;
    }

    if (this.silentRenewalScheduledExpiry !== expiry) {
      this.silentRenewalScheduledExpiry = expiry;
      this.silentRenewalRequestExpiry = undefined;
      this.silentRenewalAttemptCount = 0;
      this.silentRenewalRetryAfter = 0;
    }

    this.silentRenewalTimerSubscription?.unsubscribe();
    const leadTimeInMilliseconds = this.getSilentRenewalLeadTime(expiry);
    const renewalDelay = Math.max(0, expiryTime - Date.now() - leadTimeInMilliseconds);
    this.logSilentRenewal('Renewal scheduled.', {
      configuredLeadTimeInMilliseconds: this.silentRenewalLeadTimeInMilliseconds,
      effectiveLeadTimeInMilliseconds: leadTimeInMilliseconds,
      delayInMilliseconds: renewalDelay,
    });

    this.silentRenewalTimerSubscription = timer(renewalDelay)
      .pipe(takeUntil(this.ngUnsubscribe))
      .subscribe(() => this.attemptSilentRenewal(expiry));
  }

  /** Rechecks the absolute expiry after browser timer throttling, sleep, or back-forward cache restoration. */
  private checkSilentRenewalDue(): void {
    if (this.isAbsoluteSessionExpiryReached()) {
      this.logSilentRenewal('Absolute session lifetime reached; redirecting to logout.');
      this.handleRedirect(SSO_ENDPOINTS.logout);
      return;
    }

    const expiry = this.globalStore.tokenExpiry()?.expiry;
    if (!expiry) {
      this.logSilentRenewal('Page resumed, but no session expiry is available.');
      return;
    }

    const expiryTime = Date.parse(expiry);
    const leadTimeInMilliseconds = this.getSilentRenewalLeadTime(expiry);
    const isDue = Number.isFinite(expiryTime) && Date.now() >= expiryTime - leadTimeInMilliseconds;
    this.logSilentRenewal(isDue ? 'Page resumed and renewal is due.' : 'Page resumed and renewal is not due yet.');
    if (isDue) {
      this.attemptSilentRenewal(expiry);
    }
  }

  /** Retries transient failures with capped backoff until renewal succeeds or the session expires. */
  private attemptSilentRenewal(expiry: string): void {
    if (!this.globalStore.ssoEnabled()) {
      this.logSilentRenewal('Renewal skipped because SSO is disabled.');
      return;
    }
    if (this.isSilentRenewalInProgress) {
      this.logSilentRenewal('Renewal skipped because another request is in progress.');
      return;
    }

    if (this.silentRenewalScheduledExpiry !== expiry) {
      this.scheduleSilentRenewal(expiry);
    }

    const expiryTime = Date.parse(expiry);
    if (!Number.isFinite(expiryTime) || expiryTime <= Date.now()) {
      if (this.isAbsoluteSessionExpiryReached()) {
        this.logSilentRenewal('Absolute session lifetime reached; redirecting to logout.');
        this.handleRedirect(SSO_ENDPOINTS.logout);
        return;
      }
      this.logSilentRenewal('Session expired before renewal succeeded; redirecting to login.');
      this.handleRedirect(SSO_ENDPOINTS.login);
      return;
    }

    if (this.silentRenewalRequestExpiry === expiry || Date.now() < this.silentRenewalRetryAfter) {
      this.logSilentRenewal('Renewal skipped by duplicate or retry delay.', {
        attemptCount: this.silentRenewalAttemptCount,
      });
      return;
    }

    this.silentRenewalRequestExpiry = expiry;
    this.silentRenewalAttemptCount += 1;
    this.silentRenewalRetryAfter = 0;
    this.silentRenewalTimerSubscription?.unsubscribe();
    this.isSilentRenewalInProgress = true;
    this.logSilentRenewal('Sending silent renewal request.', { attempt: this.silentRenewalAttemptCount });

    this.sessionRenewalService
      .renew()
      .pipe(
        tap((response) =>
          this.ngZone.run(() => {
            if (response.status === 'interaction-required') {
              this.logSilentRenewal('Identity provider requires interaction; redirecting to login.');
              this.handleRedirect(SSO_ENDPOINTS.login);
              return;
            }
            if (response.status === 'session-expired') {
              this.logSilentRenewal('Absolute session lifetime reached; redirecting to logout.');
              this.handleRedirect(SSO_ENDPOINTS.logout);
              return;
            }

            const renewedExpiryTime = Date.parse(response.expiry);
            if (!Number.isFinite(renewedExpiryTime) || renewedExpiryTime <= Date.now()) {
              this.logSilentRenewal('Renewal response did not contain a valid future expiry.');
              throw new Error('Silent renewal did not return a future token expiry');
            }

            const warningThresholdInMilliseconds = this.globalStore.tokenExpiry()?.warningThresholdInMilliseconds ?? 0;
            const absoluteExpiry = response.absoluteExpiry ?? this.getAbsoluteSessionExpiry();
            this.globalStore.setTokenExpiry({
              expiry: response.expiry,
              absoluteExpiry,
              warningThresholdInMilliseconds,
            } as ISessionTokenExpiry & { absoluteExpiry?: string | null });
            this.scheduleAbsoluteSessionLogout(absoluteExpiry);
            this.silentRenewalAttemptCount = 0;
            this.silentRenewalRetryAfter = 0;
            this.silentRenewalScheduledExpiry = response.expiry;
            this.silentRenewalRequestExpiry = undefined;
            const remainingExpiryTime = renewedExpiryTime - Date.now();
            const renewedExpiryIsAlreadyWithinLeadTime =
              remainingExpiryTime <= this.silentRenewalLeadTimeInMilliseconds;
            if (renewedExpiryIsAlreadyWithinLeadTime) {
              const fallbackLeadTime = Math.min(
                this.silentRenewalFallbackLeadTimeInMilliseconds,
                Math.floor(remainingExpiryTime / 2),
              );
              this.silentRenewalLeadTimeForExpiry = {
                expiry: response.expiry,
                leadTimeInMilliseconds: fallbackLeadTime,
              };
              this.logSilentRenewal(
                'Renewal succeeded, but the returned expiry is inside the configured lead time; using a shorter lead time for this expiry to avoid an immediate repeat.',
                { remainingMilliseconds: remainingExpiryTime, effectiveLeadTimeInMilliseconds: fallbackLeadTime },
              );
            } else {
              this.silentRenewalLeadTimeForExpiry = undefined;
            }
            this.logSilentRenewal('Silent renewal succeeded; next expiry was received.');
            this.ngZone.runOutsideAngular(() => this.initializeTimeoutInterval());
          }),
        ),
        catchError((error: unknown) => {
          const status = typeof error === 'object' && error !== null && 'status' in error ? error.status : undefined;
          this.logSilentRenewal('Silent renewal request failed.', { status });
          if (status === 401 || status === 403) {
            this.logSilentRenewal('Renewal request is unauthorized; redirecting to login.');
            this.handleRedirect(SSO_ENDPOINTS.login);
            return EMPTY;
          }
          this.silentRenewalRequestExpiry = undefined;
          const retryDelay = Math.min(
            this.SILENT_RENEWAL_RETRY_DELAY_IN_MILLISECONDS * 2 ** (this.silentRenewalAttemptCount - 1),
            this.MAX_SILENT_RENEWAL_RETRY_DELAY_IN_MILLISECONDS,
          );
          this.silentRenewalRetryAfter = Date.now() + retryDelay;
          this.scheduleSilentRenewalRetry(expiry);
          return EMPTY;
        }),
        finalize(() => {
          this.isSilentRenewalInProgress = false;
        }),
        takeUntil(this.ngUnsubscribe),
      )
      .subscribe();
  }

  private scheduleSilentRenewalRetry(expiry: string): void {
    this.logSilentRenewal('Retry scheduled.', {
      delayInMilliseconds: Math.max(0, this.silentRenewalRetryAfter - Date.now()),
      attempt: this.silentRenewalAttemptCount + 1,
    });
    this.silentRenewalTimerSubscription?.unsubscribe();
    this.silentRenewalTimerSubscription = timer(Math.max(0, this.silentRenewalRetryAfter - Date.now()))
      .pipe(takeUntil(this.ngUnsubscribe))
      .subscribe(() => this.attemptSilentRenewal(expiry));
  }

  private getSilentRenewalLeadTime(expiry: string): number {
    return this.silentRenewalLeadTimeForExpiry?.expiry === expiry
      ? this.silentRenewalLeadTimeForExpiry.leadTimeInMilliseconds
      : this.silentRenewalLeadTimeInMilliseconds;
  }

  private monitorPageResume(): void {
    const browserWindow = this.document.defaultView;
    if (!browserWindow) {
      return;
    }

    merge(
      fromEvent(this.document, 'visibilitychange').pipe(filter(() => this.document.visibilityState === 'visible')),
      fromEvent(browserWindow, 'focus'),
      fromEvent(browserWindow, 'pageshow'),
    )
      .pipe(takeUntil(this.ngUnsubscribe))
      .subscribe(() => this.checkSilentRenewalDue());
  }

  private getAbsoluteSessionExpiry(): string | null {
    const tokenExpiry = this.globalStore.tokenExpiry() as
      | (ISessionTokenExpiry & { absoluteExpiry?: string | null })
      | null;
    return tokenExpiry?.absoluteExpiry ?? null;
  }

  private isAbsoluteSessionExpiryReached(): boolean {
    const absoluteExpiry = this.getAbsoluteSessionExpiry();
    if (!absoluteExpiry) {
      return false;
    }

    const expiryTime = Date.parse(absoluteExpiry);
    return !Number.isFinite(expiryTime) || Date.now() >= expiryTime;
  }

  private scheduleAbsoluteSessionLogout(absoluteExpiry: string | null | undefined): void {
    this.absoluteSessionExpiryTimerSubscription?.unsubscribe();
    if (!absoluteExpiry) {
      return;
    }

    const expiryTime = Date.parse(absoluteExpiry);
    if (!Number.isFinite(expiryTime)) {
      this.handleRedirect(SSO_ENDPOINTS.logout);
      return;
    }

    this.absoluteSessionExpiryTimerSubscription = timer(Math.max(0, expiryTime - Date.now()))
      .pipe(takeUntil(this.ngUnsubscribe))
      .subscribe(() => this.handleRedirect(SSO_ENDPOINTS.logout));
  }

  private logSilentRenewal(message: string, details?: Record<string, unknown>): void {
    console.info('[silent-renew]', message, details ?? '');
  }

  /**
   * Sets up the token expiry mechanism by subscribing to the token expiry observable.
   * When the token expiry event is triggered, it runs the timeout initialization logic outside of Angular's zone.
   * This helps in avoiding unnecessary change detection cycles.
   *
   * @private
   * @returns {void}
   */
  private setupTokenExpiry(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    this.sessionService
      .getTokenExpiry()
      .pipe(takeUntil(this.ngUnsubscribe))
      .subscribe((expiryResponse) => {
        const absoluteExpiry = (expiryResponse as ISessionTokenExpiry & { absoluteExpiry?: string | null })
          .absoluteExpiry;
        this.scheduleAbsoluteSessionLogout(absoluteExpiry);
        this.ngZone.runOutsideAngular(() => {
          this.initializeTimeoutInterval();
        });
      });
  }

  /**
   * Tracks page views and logs them using the AppInsights service.
   * This method sets up a subscription to the router events and listens for `NavigationEnd` events.
   * It prevents execution on the server-side rendering (SSR) by checking the platform ID.
   * When a navigation ends, it extracts the current URL and the page name, then logs the page view.
   *
   * @private
   * @returns {void}
   */
  private trackPageViews(): void {
    if (!isPlatformBrowser(this.platformId)) return; // Prevent SSR execution

    this.navigationEnd$.pipe(takeUntil(this.ngUnsubscribe)).subscribe((event: NavigationEnd) => {
      const currentUrl = event.url.split('#')[0];
      const pageName = event.urlAfterRedirects.split('/').pop() ?? 'unknown';
      this.appInsightsService.logPageView(pageName, currentUrl);
    });
  }

  /**
   * Reads the dashboard type from `/fines/dashboard/:dashboardType`.
   * Only falls back to the default tab when `/fines/dashboard` has no type segment.
   * Returns no active tab for non-dashboard routes.
   */
  private getDashboardTypeFromUrl(url: string): DashboardPageType | '' {
    const urlWithoutQueryAndFragment = url.split('#')[0].split('?')[0];
    const segments = urlWithoutQueryAndFragment.split('/').filter(Boolean);

    const finesRootIndex = segments.indexOf(FINES_ROUTING_PATHS.root);
    const isDashboardRoute = finesRootIndex >= 0 && segments[finesRootIndex + 1] === 'dashboard';

    if (!isDashboardRoute) {
      return '';
    }

    const dashboardType = segments[finesRootIndex + 2];

    if (!dashboardType) {
      return DASHBOARD_PAGE_DEFAULT_TAB;
    }

    if (isDashboardPageType(dashboardType)) {
      return dashboardType;
    }

    return '';
  }

  /**
   * Returns true when any active route in the current tree marks the primary navigation as hidden.
   */
  private isPrimaryNavigationHidden(snapshot: ActivatedRouteSnapshot): boolean {
    if (snapshot.data[HIDE_PRIMARY_NAV_ROUTE_DATA_KEY] === true) {
      return true;
    }

    return snapshot.children.some((child) => this.isPrimaryNavigationHidden(child));
  }

  /**
   * Uses route data as soon as Angular has a recognized or activated route tree during navigation.
   */
  private getPrimaryNavigationHiddenFromRouterEvent(
    event: RoutesRecognized | NavigationEnd | NavigationCancel | NavigationError,
  ): boolean {
    if (event instanceof RoutesRecognized) {
      return this.isPrimaryNavigationHidden(event.state.root);
    }

    return this.isPrimaryNavigationHidden(this.router.routerState.snapshot.root);
  }

  /**
   * Falls back to the current URL before the first route tree exists in non-blocking initial navigation.
   */
  private getInitialPrimaryNavigationHidden(): boolean {
    if (this.router.navigated) {
      return this.isPrimaryNavigationHidden(this.router.routerState.snapshot.root);
    }

    return this.isPrimaryNavigationHiddenForInitialUrl(this.getCurrentUrlBeforeInitialNavigation());
  }

  /**
   * Reads the current browser URL before the router has produced an activated route tree.
   */
  private getCurrentUrlBeforeInitialNavigation(): string {
    const locationPath = this.location.path(true);

    if (locationPath) {
      return locationPath;
    }

    const documentLocation = this.document.location;

    if (!documentLocation) {
      return this.router.url;
    }

    return `${documentLocation.pathname}${documentLocation.search}${documentLocation.hash}`;
  }

  /**
   * Uses a narrow, constant-based URL fallback so journey deep links start with the correct shell state
   * before route data is available from the activated router tree.
   */
  private isPrimaryNavigationHiddenForInitialUrl(url: string): boolean {
    const segments = url.split('#')[0].split('?')[0].split('/').filter(Boolean);

    if (segments[0] !== FINES_ROUTING_PATHS.root) {
      return false;
    }

    const featureRoot = segments[1];

    if (
      featureRoot === FINES_ROUTING_PATHS.children.mac.root ||
      featureRoot === FINES_ROUTING_PATHS.children.con.root
    ) {
      return true;
    }

    if (featureRoot !== FINES_ACC_ROUTING_PATHS.root) {
      return false;
    }

    const accountType = segments[2];
    const accountChildRoute = segments[4];

    if (accountType === FINES_ACC_DEFENDANT_ROUTING_PATHS.root) {
      return !!accountChildRoute && accountChildRoute !== FINES_ACC_DEFENDANT_ROUTING_PATHS.children.details;
    }

    if (accountType === FINES_ACC_MINOR_CREDITOR_ROUTING_PATHS.root) {
      return accountChildRoute === FINES_ACC_MINOR_CREDITOR_ROUTING_PATHS.children.note;
    }

    return false;
  }

  /**
   * Initializes the component after Angular has initialized all data-bound properties.
   * This method is called once after the first `ngOnChanges` method is called.
   */
  public ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.logSilentRenewal('Browser app initialized.', {
        ssoEnabled: this.globalStore.ssoEnabled(),
        sessionExpiryAvailable: Boolean(this.globalStore.tokenExpiry()?.expiry),
      });
      from(this.launchDarklyService.initializeLaunchDarklyFlags())
        .pipe(
          tap(() => this.launchDarklyService.initializeLaunchDarklyChangeListener()),
          takeUntil(this.ngUnsubscribe),
        )
        .subscribe();
      this.monitorPageResume();
      if (this.globalStore.ssoEnabled()) {
        this.sessionRenewalService
          .getTimingConfiguration()
          .pipe(takeUntil(this.ngUnsubscribe))
          .subscribe((configuration) => {
            this.silentRenewalLeadTimeInMilliseconds = configuration.silentRenewalLeadTimeInMilliseconds;
            this.silentRenewalFallbackLeadTimeInMilliseconds =
              configuration.silentRenewalFallbackLeadTimeInMilliseconds;
            this.logSilentRenewal('Renewal timing configuration loaded.', { ...configuration });
            const expiry = this.globalStore.tokenExpiry()?.expiry;
            if (expiry) {
              this.scheduleSilentRenewal(expiry);
            }
          });
      }
    }
    this.setupTokenExpiry();
    this.trackPageViews();
  }

  public ngOnDestroy(): void {
    this.expiryTimerSubscription?.unsubscribe();
    this.silentRenewalTimerSubscription?.unsubscribe();
    this.absoluteSessionExpiryTimerSubscription?.unsubscribe();
    this.ngUnsubscribe.next();
    this.ngUnsubscribe.complete();
  }

  /**
   * Handles the redirect
   */
  public handleRedirect(ssoEndpoint: string): void {
    this.document.location.href = ssoEndpoint;
  }

  /**
   * Handles the authentication dependent on whether the user is already authenticated
   */
  public handleAuthentication(): void {
    if (this.globalStore.authenticated()) {
      this.handleRedirect(SSO_ENDPOINTS.logout);
    } else {
      this.handleRedirect(SSO_ENDPOINTS.login);
    }
  }

  /**
   * Handles selection changes from the primary navigation component and routes
   * to the corresponding dashboard URL segment.
   */
  public onPrimaryNavSelected(selection: string): void {
    if (!isDashboardPageType(selection)) {
      return;
    }

    void this.router.navigate(this.dashboardRouteByType[selection]);
  }
}

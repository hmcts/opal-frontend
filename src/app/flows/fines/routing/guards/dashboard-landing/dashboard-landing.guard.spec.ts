import { FINES_PERMISSIONS } from '@app/constants/fines-permissions.constant';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { FINES_DASHBOARD_ROUTING_PATHS } from '@app/flows/fines/constants/fines-dashboard-routing-paths.constant';
import { FINES_ROUTING_PATHS } from '@app/flows/fines/routing/constants/fines-routing-paths.constant';
import { REDIRECT_TO_SSO } from '@hmcts/opal-frontend-common/guards/auth';
import { httpErrorInterceptor } from '@hmcts/opal-frontend-common/interceptors/http-error';
import { AppInsightsService } from '@hmcts/opal-frontend-common/services/app-insights-service';
import { sessionContextInterceptor } from '@hmcts/opal-frontend-common/services/session-service';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { IOpalUserState } from '@hmcts/opal-frontend-common/services/opal-user-service/interfaces';
import { OPAL_USER_STATE_MOCK } from '@hmcts/opal-frontend-common/services/opal-user-service/mocks';
import { OpalUserService } from '@hmcts/opal-frontend-common/services/opal-user-service';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSpyObj } from '@app/testing/create-spy-obj.helper';
import { of, throwError } from 'rxjs';
import { ACCOUNTS_PERMISSIONS } from '@app/flows/fines/constants/accounts-permissions.constant';
import { REPORTS_PERMISSIONS } from '@app/flows/fines/constants/reports-permissions.constant';
import { SEARCH_PERMISSIONS } from '@app/flows/fines/constants/search-permissions.constant';
import {
  RELEASE_1A_FEATURE_FLAG,
  RELEASE_1C_ADMINISTRATION_FEATURE_FLAG,
  RELEASE_1B_FEATURE_FLAG,
  RELEASE_1C_ENFORCEMENT_OPERATIONAL_REPORTING_FEATURE_FLAG,
  RELEASE_1C_WRITE_OFF_FEATURE_FLAG,
  RELEASE_1C_FINANCIAL_MOVEMENTS_FEATURE_FLAG,
} from '@app/flows/fines/constants/release-feature-flags.constant';

const resolveFeatureFlagGuardMock = vi.fn();
const DEFAULT_RELEASE_FEATURE_FLAGS = {
  [RELEASE_1A_FEATURE_FLAG]: true,
  [RELEASE_1B_FEATURE_FLAG]: true,
  [RELEASE_1C_WRITE_OFF_FEATURE_FLAG]: true,
  [RELEASE_1C_ENFORCEMENT_OPERATIONAL_REPORTING_FEATURE_FLAG]: true,
  [RELEASE_1C_ADMINISTRATION_FEATURE_FLAG]: true,
  [RELEASE_1C_FINANCIAL_MOVEMENTS_FEATURE_FLAG]: true,
};

const mockFeatureFlags = (featureFlags: Record<string, boolean>) => {
  resolveFeatureFlagGuardMock.mockImplementation((featureFlagName: string) =>
    Promise.resolve(featureFlags[featureFlagName] ?? false),
  );
};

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

describe('dashboardLandingGuard', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let mockRouter: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let mockOpalUserService: any;
  let dashboardLandingGuard: (typeof import('./dashboard-landing.guard'))['dashboardLandingGuard'];

  const runGuard = async () => {
    const route = {} as ActivatedRouteSnapshot;
    const state = {} as RouterStateSnapshot;
    return TestBed.runInInjectionContext(() => dashboardLandingGuard(route, state));
  };

  beforeEach(async () => {
    mockRouter = createSpyObj('Router', ['createUrlTree', 'currentNavigation', 'lastSuccessfulNavigation']);
    mockOpalUserService = createSpyObj('OpalUserService', ['getLoggedInUserState']);
    resolveFeatureFlagGuardMock.mockReset();

    mockRouter.createUrlTree.mockReturnValue(new UrlTree());
    mockOpalUserService.getLoggedInUserState.mockReturnValue(of(createUserStateWithPermissions([])));
    mockFeatureFlags(DEFAULT_RELEASE_FEATURE_FLAGS);

    vi.resetModules();
    vi.doMock('@hmcts/opal-frontend-common/guards/feature-flag', () => ({
      resolveFeatureFlagGuard: resolveFeatureFlagGuardMock,
    }));

    ({ dashboardLandingGuard } = await import('./dashboard-landing.guard'));

    TestBed.configureTestingModule({
      providers: [
        { provide: Router, useValue: mockRouter },
        { provide: OpalUserService, useValue: mockOpalUserService },
      ],
    });
  });

  it('should route to Search when user has a search permission', async () => {
    const expectedUrlTree = new UrlTree();
    mockOpalUserService.getLoggedInUserState.mockReturnValue(
      of(createUserStateWithPermissions([SEARCH_PERMISSIONS[0]])),
    );
    mockRouter.createUrlTree.mockReturnValue(expectedUrlTree);

    const result = await runGuard();

    expect(result).toBe(expectedUrlTree);
    expect(mockRouter.createUrlTree).toHaveBeenCalledWith([
      '/',
      FINES_ROUTING_PATHS.root,
      FINES_DASHBOARD_ROUTING_PATHS.root,
      FINES_DASHBOARD_ROUTING_PATHS.children.search,
    ]);
  });

  it('should route to Accounts when Search is unavailable but Accounts is permitted', async () => {
    const expectedUrlTree = new UrlTree();
    mockOpalUserService.getLoggedInUserState.mockReturnValue(
      of(createUserStateWithPermissions([ACCOUNTS_PERMISSIONS[0]])),
    );
    mockRouter.createUrlTree.mockReturnValue(expectedUrlTree);

    const result = await runGuard();

    expect(result).toBe(expectedUrlTree);
    expect(mockRouter.createUrlTree).toHaveBeenCalledWith([
      '/',
      FINES_ROUTING_PATHS.root,
      FINES_DASHBOARD_ROUTING_PATHS.root,
      FINES_DASHBOARD_ROUTING_PATHS.children.accounts,
    ]);
  });

  it('should route to Accounts when release-1b is disabled and Search would otherwise be permitted', async () => {
    const expectedUrlTree = new UrlTree();
    mockFeatureFlags({
      ...DEFAULT_RELEASE_FEATURE_FLAGS,
      [RELEASE_1B_FEATURE_FLAG]: false,
    });
    mockOpalUserService.getLoggedInUserState.mockReturnValue(
      of(createUserStateWithPermissions([SEARCH_PERMISSIONS[0], ACCOUNTS_PERMISSIONS[0]])),
    );
    mockRouter.createUrlTree.mockReturnValue(expectedUrlTree);

    const result = await runGuard();

    expect(result).toBe(expectedUrlTree);
    expect(mockRouter.createUrlTree).toHaveBeenCalledWith([
      '/',
      FINES_ROUTING_PATHS.root,
      FINES_DASHBOARD_ROUTING_PATHS.root,
      FINES_DASHBOARD_ROUTING_PATHS.children.accounts,
    ]);
  });

  it('should route to Accounts when Search is unavailable and release-1c-write-off consolidation is permitted', async () => {
    const expectedUrlTree = new UrlTree();
    mockOpalUserService.getLoggedInUserState.mockReturnValue(
      of(createUserStateWithPermissions([ACCOUNTS_PERMISSIONS[2]])),
    );
    mockRouter.createUrlTree.mockReturnValue(expectedUrlTree);

    const result = await runGuard();

    expect(result).toBe(expectedUrlTree);
    expect(mockRouter.createUrlTree).toHaveBeenCalledWith([
      '/',
      FINES_ROUTING_PATHS.root,
      FINES_DASHBOARD_ROUTING_PATHS.root,
      FINES_DASHBOARD_ROUTING_PATHS.children.accounts,
    ]);
  });

  it('should route to Finance when release-1a is disabled and the user has draft accounts and payment permissions', async () => {
    const expectedUrlTree = new UrlTree();
    mockFeatureFlags({
      ...DEFAULT_RELEASE_FEATURE_FLAGS,
      [RELEASE_1A_FEATURE_FLAG]: false,
    });
    mockOpalUserService.getLoggedInUserState.mockReturnValue(
      of(createUserStateWithPermissions([ACCOUNTS_PERMISSIONS[0], FINES_PERMISSIONS['process-and-allocate-payments']])),
    );
    mockRouter.createUrlTree.mockReturnValue(expectedUrlTree);

    const result = await runGuard();

    expect(result).toBe(expectedUrlTree);
    expect(mockRouter.createUrlTree).toHaveBeenCalledWith([
      '/',
      FINES_ROUTING_PATHS.root,
      FINES_DASHBOARD_ROUTING_PATHS.root,
      FINES_DASHBOARD_ROUTING_PATHS.children.finance,
    ]);
  });

  it('should route to Finance when release-1c-write-off is disabled and the user has consolidation and payment permissions', async () => {
    const expectedUrlTree = new UrlTree();
    mockFeatureFlags({
      ...DEFAULT_RELEASE_FEATURE_FLAGS,
      [RELEASE_1C_WRITE_OFF_FEATURE_FLAG]: false,
    });
    mockOpalUserService.getLoggedInUserState.mockReturnValue(
      of(createUserStateWithPermissions([ACCOUNTS_PERMISSIONS[2], FINES_PERMISSIONS['process-and-allocate-payments']])),
    );
    mockRouter.createUrlTree.mockReturnValue(expectedUrlTree);

    const result = await runGuard();

    expect(result).toBe(expectedUrlTree);
    expect(mockRouter.createUrlTree).toHaveBeenCalledWith([
      '/',
      FINES_ROUTING_PATHS.root,
      FINES_DASHBOARD_ROUTING_PATHS.root,
      FINES_DASHBOARD_ROUTING_PATHS.children.finance,
    ]);
  });

  it('should resolve release feature flags before routing dashboard users', async () => {
    const expectedUrlTree = new UrlTree();
    mockOpalUserService.getLoggedInUserState.mockReturnValue(
      of(createUserStateWithPermissions([ACCOUNTS_PERMISSIONS[0]])),
    );
    mockRouter.createUrlTree.mockReturnValue(expectedUrlTree);

    const result = await runGuard();

    expect(result).toBe(expectedUrlTree);
    expect(resolveFeatureFlagGuardMock).toHaveBeenCalledWith(
      RELEASE_1A_FEATURE_FLAG,
      expect.any(Object),
      expect.any(Object),
    );
    expect(resolveFeatureFlagGuardMock).toHaveBeenCalledWith(
      RELEASE_1B_FEATURE_FLAG,
      expect.any(Object),
      expect.any(Object),
    );
    expect(resolveFeatureFlagGuardMock).toHaveBeenCalledWith(
      RELEASE_1C_WRITE_OFF_FEATURE_FLAG,
      expect.any(Object),
      expect.any(Object),
    );
    expect(resolveFeatureFlagGuardMock).toHaveBeenCalledWith(
      RELEASE_1C_ENFORCEMENT_OPERATIONAL_REPORTING_FEATURE_FLAG,
      expect.any(Object),
      expect.any(Object),
    );
    expect(resolveFeatureFlagGuardMock).toHaveBeenCalledWith(
      RELEASE_1C_ADMINISTRATION_FEATURE_FLAG,
      expect.any(Object),
      expect.any(Object),
    );
    expect(resolveFeatureFlagGuardMock).toHaveBeenCalledWith(
      RELEASE_1C_FINANCIAL_MOVEMENTS_FEATURE_FLAG,
      expect.any(Object),
      expect.any(Object),
    );
    expect(mockRouter.createUrlTree).toHaveBeenCalledWith([
      '/',
      FINES_ROUTING_PATHS.root,
      FINES_DASHBOARD_ROUTING_PATHS.root,
      FINES_DASHBOARD_ROUTING_PATHS.children.accounts,
    ]);
  });

  it('should route to Reports when Search and Accounts are unavailable but Reports is permitted', async () => {
    const expectedUrlTree = new UrlTree();
    mockOpalUserService.getLoggedInUserState.mockReturnValue(
      of(createUserStateWithPermissions([REPORTS_PERMISSIONS[0]])),
    );
    mockRouter.createUrlTree.mockReturnValue(expectedUrlTree);

    const result = await runGuard();

    expect(result).toBe(expectedUrlTree);
    expect(mockRouter.createUrlTree).toHaveBeenCalledWith([
      '/',
      FINES_ROUTING_PATHS.root,
      FINES_DASHBOARD_ROUTING_PATHS.root,
      FINES_DASHBOARD_ROUTING_PATHS.children.reports,
    ]);
  });

  it('should resolve release-1c enforcement operational reporting before routing report-only users', async () => {
    const expectedUrlTree = new UrlTree();
    mockOpalUserService.getLoggedInUserState.mockReturnValue(
      of(createUserStateWithPermissions([REPORTS_PERMISSIONS[0]])),
    );
    mockRouter.createUrlTree.mockReturnValue(expectedUrlTree);

    const result = await runGuard();

    expect(result).toBe(expectedUrlTree);
    expect(resolveFeatureFlagGuardMock).toHaveBeenCalledWith(
      RELEASE_1C_ENFORCEMENT_OPERATIONAL_REPORTING_FEATURE_FLAG,
      expect.any(Object),
      expect.any(Object),
    );
    expect(mockRouter.createUrlTree).toHaveBeenCalledWith([
      '/',
      FINES_ROUTING_PATHS.root,
      FINES_DASHBOARD_ROUTING_PATHS.root,
      FINES_DASHBOARD_ROUTING_PATHS.children.reports,
    ]);
  });

  it('should route to Finance when release-1c enforcement operational reporting is disabled for a user with report and payment permissions', async () => {
    const expectedUrlTree = new UrlTree();
    mockFeatureFlags({
      ...DEFAULT_RELEASE_FEATURE_FLAGS,
      [RELEASE_1C_ENFORCEMENT_OPERATIONAL_REPORTING_FEATURE_FLAG]: false,
    });
    mockOpalUserService.getLoggedInUserState.mockReturnValue(
      of(createUserStateWithPermissions([REPORTS_PERMISSIONS[0], FINES_PERMISSIONS['process-and-allocate-payments']])),
    );
    mockRouter.createUrlTree.mockReturnValue(expectedUrlTree);

    const result = await runGuard();

    expect(result).toBe(expectedUrlTree);
    expect(mockRouter.createUrlTree).toHaveBeenCalledWith([
      '/',
      FINES_ROUTING_PATHS.root,
      FINES_DASHBOARD_ROUTING_PATHS.root,
      FINES_DASHBOARD_ROUTING_PATHS.children.finance,
    ]);
  });

  it('should route to Administration when the user lacks all restricted primary-navigation permissions', async () => {
    const expectedUrlTree = new UrlTree();
    mockRouter.createUrlTree.mockReturnValue(expectedUrlTree);

    const result = await runGuard();

    expect(result).toBe(expectedUrlTree);
    expect(mockRouter.createUrlTree).toHaveBeenCalledWith([
      '/',
      FINES_ROUTING_PATHS.root,
      FINES_DASHBOARD_ROUTING_PATHS.root,
      FINES_DASHBOARD_ROUTING_PATHS.children.administration,
    ]);
  });

  it('should route to Administration when user-state lookup fails', async () => {
    const expectedUrlTree = new UrlTree();
    mockOpalUserService.getLoggedInUserState.mockReturnValue(throwError(() => new Error('lookup failed')));
    mockRouter.createUrlTree.mockReturnValue(expectedUrlTree);

    const result = await runGuard();

    expect(result).toBe(expectedUrlTree);
    expect(mockRouter.createUrlTree).toHaveBeenCalledWith([
      '/',
      FINES_ROUTING_PATHS.root,
      FINES_DASHBOARD_ROUTING_PATHS.root,
      FINES_DASHBOARD_ROUTING_PATHS.children.administration,
    ]);
  });

  describe('user-state requests', () => {
    let http: HttpTestingController;
    const login = vi.fn();
    const outage = { status: 503, statusText: 'Unavailable', headers: { 'X-Opal-Session': 'unavailable' } };

    beforeEach(() => {
      TestBed.configureTestingModule({
        providers: [
          OpalUserService,
          provideHttpClient(withInterceptors([httpErrorInterceptor, sessionContextInterceptor])),
          provideHttpClientTesting(),
          { provide: AppInsightsService, useValue: { logException: vi.fn() } },
          { provide: REDIRECT_TO_SSO, useValue: login },
        ],
      });
      http = TestBed.inject(HttpTestingController);
      TestBed.inject(GlobalStore).setAuthenticated(true);
    });

    afterEach(() => http.verify());

    async function startLookup() {
      const result = runGuard();
      const request = await vi.waitFor(() => http.expectOne('/api/user-state'));
      return { result, request };
    }

    it('ignores a sign-in challenge after a refresh supersedes the dashboard lookup', async () => {
      const store = TestBed.inject(GlobalStore);
      store.setSsoEnabled(true);
      const { result, request } = await startLookup();
      TestBed.inject(OpalUserService).refreshUserState();
      request.flush(null, { status: 401, statusText: 'Unauthorized', headers: { 'X-Opal-Session': 'sign-in' } });

      expect(store.authenticated()).toBe(true);
      expect(login).not.toHaveBeenCalled();
      expect(await result).toBe(false);
      expect(mockRouter.createUrlTree).not.toHaveBeenCalled();
    });

    it('keeps the default dashboard for an unmarked conflict handled by the HTTP error interceptor', async () => {
      const { result, request } = await startLookup();
      request.flush({}, { status: 409, statusText: 'Conflict' });

      expect(await result).toBeInstanceOf(UrlTree);
      expect(mockRouter.createUrlTree).toHaveBeenCalledWith([
        '/',
        FINES_ROUTING_PATHS.root,
        FINES_DASHBOARD_ROUTING_PATHS.root,
        FINES_DASHBOARD_ROUTING_PATHS.children.administration,
      ]);
    });

    it('keeps the mounted page on a session outage', async () => {
      mockRouter.lastSuccessfulNavigation.mockReturnValue({ id: 1 });
      const { result, request } = await startLookup();
      request.flush({}, outage);

      expect(await result).toBe(false);
      expect(mockRouter.createUrlTree).not.toHaveBeenCalled();
    });

    it('returns the service error page for a session outage on entry', async () => {
      const { result, request } = await startLookup();
      request.flush({}, outage);

      expect(await result).toBeInstanceOf(UrlTree);
      expect(mockRouter.createUrlTree).toHaveBeenCalledWith(['/error/internal-server']);
    });

    it('leaves a pending sign-in redirect to the session interceptor', async () => {
      TestBed.inject(GlobalStore).setSsoEnabled(true);
      const { result, request } = await startLookup();
      request.flush(null, { status: 401, statusText: 'Unauthorized', headers: { 'X-Opal-Session': 'sign-in' } });

      expect(await result).toBe(false);
      expect(mockRouter.createUrlTree).not.toHaveBeenCalled();
      expect(login).not.toHaveBeenCalled();
    });
  });
});

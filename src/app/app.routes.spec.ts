import { HTTP_INTERCEPTORS, HttpInterceptor } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { NavigationStart, ResolveStart, Router, Routes } from '@angular/router';
import { accountGuard } from '@hmcts/opal-frontend-common/guards/account';
import { authGuard, REDIRECT_TO_SSO } from '@hmcts/opal-frontend-common/guards/auth';
import { AppInsightsService } from '@hmcts/opal-frontend-common/services/app-insights-service';
import { LaunchDarklyService } from '@hmcts/opal-frontend-common/services/launch-darkly-service';
import { OpalUserService } from '@hmcts/opal-frontend-common/services/opal-user-service';
import { IOpalUserStateResponse } from '@hmcts/opal-frontend-common/services/opal-user-service/interfaces';
import { OPAL_USER_STATE_MOCK } from '@hmcts/opal-frontend-common/services/opal-user-service/mocks';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { GlobalStoreType } from '@hmcts/opal-frontend-common/stores/global/types';
import { routing as flowsRouting } from '@routing/flows/flows.routes';
import { filter, firstValueFrom } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { appConfig } from './app.config';
import { RELEASE_1A_FEATURE_FLAG, RELEASE_FEATURE_FLAGS } from './flows/fines/constants/release-feature-flags.constant';

const accounts = '/fines/dashboard/accounts';
const uploads = '/fines/accounts/fixed-penalty-uploads';
const draftTabs = '/fines/draft/create-and-manage/tabs';
const publicPage = '/error/permission-denied';
const authUrl = '/sso/authenticated';
const stateUrl = '/api/user-state';
const unauthorized = { status: 401, statusText: 'Unauthorized' };
const unavailable = { status: 503, statusText: 'Service Unavailable' };
const sessionFailures = [{ status: 200, statusText: 'OK' }, unauthorized];

function activeAccount(permissionIds = [1, 23]): IOpalUserStateResponse {
  const { user_id, username, name, version, business_unit_users } = OPAL_USER_STATE_MOCK;
  const businessUnit = {
    ...business_unit_users[0],
    permissions: permissionIds.map((permission_id) => ({
      permission_id,
      permission_name: `Permission ${permission_id}`,
    })),
  };
  return {
    user_id,
    username,
    name,
    version,
    status: 'ACTIVE',
    cache_name: null,
    domains: { fines: { business_unit_users: [businessUnit] } },
  };
}

describe('Fines browser routing', () => {
  let router: Router;
  let http: HttpTestingController;
  let store: GlobalStoreType;
  let users: OpalUserService;
  let login: ReturnType<typeof vi.fn>;
  let protectedResolverCalls: number;
  let requestsByNavigation: Map<number, string[]>;

  beforeEach(() => {
    login = vi.fn();
    requestsByNavigation = new Map();
    const recordSessionRequests: HttpInterceptor['intercept'] = (request, next) => {
      const id = router.currentNavigation()?.id;
      if (id !== undefined && [authUrl, stateUrl].includes(request.url)) {
        requestsByNavigation.set(id, [...(requestsByNavigation.get(id) ?? []), request.url]);
      }
      return next.handle(request);
    };
    TestBed.configureTestingModule({
      providers: [
        ...appConfig.providers,
        { provide: HTTP_INTERCEPTORS, useValue: { intercept: recordSessionRequests }, multi: true },
        provideHttpClientTesting(),
        { provide: AppInsightsService, useValue: { logException: vi.fn() } },
        { provide: LaunchDarklyService, useValue: {} },
        { provide: REDIRECT_TO_SSO, useValue: login },
      ],
    });
    router = TestBed.inject(Router);
    http = TestBed.inject(HttpTestingController);
    users = TestBed.inject(OpalUserService);
    vi.spyOn(users, 'getLoggedInUserState');
    store = TestBed.inject(GlobalStore);
    store.setSsoEnabled(false);
    store.setUserStateDomain('fines');
    store.setUserStateCacheExpirationMilliseconds(60000);
    store.setFeatureFlags(
      Object.fromEntries(RELEASE_FEATURE_FLAGS.map((flag) => [flag, flag === RELEASE_1A_FEATURE_FLAG])),
    );

    protectedResolverCalls = 0;
    router.events.pipe(takeUntilDestroyed(TestBed.inject(DestroyRef))).subscribe((event) => {
      if (event instanceof ResolveStart && event.urlAfterRedirects.startsWith('/fines/')) {
        protectedResolverCalls++;
      }
    });
  });

  afterEach(() => {
    http.expectNone('/sso/logout');
    http.verify();
  });

  async function authenticationRequest() {
    const auth = await vi.waitFor(() => http.expectOne(authUrl));
    http.expectNone(stateUrl);
    expect(users.getLoggedInUserState).not.toHaveBeenCalled();
    return auth;
  }

  async function authenticateAndWaitForState() {
    const auth = await authenticationRequest();
    auth.flush(true);
    return vi.waitFor(() => http.expectOne(stateUrl));
  }

  async function visitAccounts(response = activeAccount()) {
    const navigation = router.navigateByUrl(accounts);
    const state = await authenticateAndWaitForState();
    state.flush(response);
    expect(await navigation).toBe(true);
    expect(router.url).toBe(accounts);
    vi.mocked(users.getLoggedInUserState).mockClear();
  }

  it('keeps authentication and account checks out of all descendant flows', () => {
    function checkChildren(children: Routes) {
      for (const route of children) {
        const guards = [...(route.canActivate ?? []), ...(route.canActivateChild ?? [])];
        expect(guards).not.toContain(authGuard);
        expect(guards).not.toContain(accountGuard);
        checkChildren(route.children ?? []);
      }
    }
    checkChildren(flowsRouting);
  });

  it('authenticates the landing redirect separately and reuses only the account state', async () => {
    const navigation = router.navigateByUrl('/');
    const state = await authenticateAndWaitForState();
    state.flush(activeAccount());
    const redirectedAuth = await vi.waitFor(() => http.expectOne(authUrl));
    expect(protectedResolverCalls).toBe(0);
    redirectedAuth.flush(true);
    expect(await navigation).toBe(true);
    expect(router.url).toBe(accounts);
    expect([...requestsByNavigation.values()]).toEqual([[authUrl, stateUrl], [authUrl]]);
  });

  it('checks each reused parent once, including query-only changes', async () => {
    await visitAccounts();
    for (const url of [uploads, `${uploads}?page=2`]) {
      const navigation = router.navigateByUrl(url);
      const auth = await authenticationRequest();
      auth.flush(true);
      expect(await navigation).toBe(true);
      expect(router.url).toBe(url);
      expect(users.getLoggedInUserState).toHaveBeenCalledTimes(url === uploads ? 3 : 1);
      vi.mocked(users.getLoggedInUserState).mockClear();
    }
    expect(TestBed.inject(Title).getTitle()).toBe('OPAL - Fixed penalty uploads');
    expect([...requestsByNavigation.values()]).toEqual([[authUrl, stateUrl], [authUrl], [authUrl]]);
  });

  it('waits for account and permission checks before resolving a nested draft', async () => {
    const headers = { 'X-Opal-Login': crypto.randomUUID() };
    const navigation = router.navigateByUrl(draftTabs);
    const auth = await authenticationRequest();
    auth.flush(true, { headers });
    const state = await vi.waitFor(() => http.expectOne(stateUrl));
    expect(state.request.headers.get('X-Opal-Login')).toBe(headers['X-Opal-Login']);
    expect(protectedResolverCalls).toBe(0);
    state.flush(activeAccount(), { headers });
    await vi.waitFor(() => expect(protectedResolverCalls).toBe(1));
    const requests = http.match((request) => request.url === '/opal-fines-service/draft-accounts');
    expect(requests).toHaveLength(2);
    for (const request of requests) {
      expect(request.request.headers.get('X-Opal-Login')).toBe(headers['X-Opal-Login']);
      request.flush({ count: 0, summaries: [] });
    }
    expect(await navigation).toBe(true);
    expect(router.url).toBe(draftTabs);
    expect([...requestsByNavigation.values()]).toEqual([[authUrl, stateUrl]]);
  });

  it('allows Accounts with permission 1 but checks authentication again on the upload denial redirect', async () => {
    await visitAccounts(activeAccount([1]));
    protectedResolverCalls = 0;
    const navigation = router.navigateByUrl(uploads);
    const auth = await authenticationRequest();
    auth.flush(true);
    const redirectedAuth = await vi.waitFor(() => http.expectOne(authUrl));
    expect(protectedResolverCalls).toBe(0);
    redirectedAuth.flush(true);
    expect(await navigation).toBe(true);
    expect(router.url).toBe('/access-denied');
    expect(protectedResolverCalls).toBe(0);
    expect([...requestsByNavigation.values()]).toEqual([[authUrl, stateUrl], [authUrl], [authUrl]]);
  });

  it.each([
    { response: unauthorized, body: false },
    { response: unauthorized, body: 'Unauthorized' },
    { response: unavailable, body: 'Service Unavailable' },
  ])('rejects an initial state $response.status ($body) and allows a fresh retry', async ({ response, body }) => {
    store.setUserState(OPAL_USER_STATE_MOCK);
    const navigation = router.navigateByUrl(accounts);
    const state = await authenticateAndWaitForState();
    const redirect = firstValueFrom(router.events.pipe(filter((event) => event instanceof NavigationStart)));
    state.flush(body, response);
    expect((await redirect).url).toBe('/error/internal-server');
    expect(await navigation).toBe(true);
    expect(router.url).toBe('/error/internal-server');
    expect(store.userState()).toEqual({});
    expect(store.authenticated()).toBe(true);
    expect(protectedResolverCalls).toBe(0);
    expect(login).not.toHaveBeenCalled();

    vi.mocked(users.getLoggedInUserState).mockClear();
    await visitAccounts();
    expect([...requestsByNavigation.values()]).toEqual([
      [authUrl, stateUrl],
      [authUrl, stateUrl],
    ]);
  });

  it('checks only authentication on the account-created redirect for a pending account', async () => {
    const navigation = router.navigateByUrl(accounts);
    const state = await authenticateAndWaitForState();
    state.flush({ ...activeAccount(), status: 'PENDING' });
    const redirectedAuth = await vi.waitFor(() => http.expectOne(authUrl));
    redirectedAuth.flush(true);
    expect(await navigation).toBe(true);
    expect(router.url).toBe('/account-created');
    expect(protectedResolverCalls).toBe(0);
    expect(users.getLoggedInUserState).toHaveBeenCalledTimes(1);
    expect([...requestsByNavigation.values()]).toEqual([[authUrl, stateUrl], [authUrl]]);
  });

  it('shows the service error without an account lookup when authentication returns 503', async () => {
    const navigation = router.navigateByUrl(accounts);
    const auth = await authenticationRequest();
    auth.flush('Service Unavailable', unavailable);
    expect(await navigation).toBe(true);
    expect(router.url).toBe('/error/internal-server');
    expect(users.getLoggedInUserState).not.toHaveBeenCalled();
    expect(protectedResolverCalls).toBe(0);
    expect(login).not.toHaveBeenCalled();
    http.expectNone(stateUrl);
  });

  it.each(sessionFailures)('clears warm permissions and signs in locally on $status false', async (response) => {
    await visitAccounts();
    expect(store.userState().status).toBe('active');
    protectedResolverCalls = 0;
    const navigation = router.navigateByUrl(uploads);
    const auth = await authenticationRequest();
    auth.flush(false, response);
    await navigation;
    expect(router.url).toBe('/sign-in');
    expect(store.userState()).toEqual({});
    expect(users.getLoggedInUserState).not.toHaveBeenCalled();
    expect(protectedResolverCalls).toBe(0);
    expect(login).not.toHaveBeenCalled();
    http.expectNone(authUrl);
    http.expectNone(stateUrl);
  });

  it.each(sessionFailures)('starts SSO once on $status false', async (response) => {
    store.setSsoEnabled(true);
    const navigation = router.navigateByUrl(draftTabs);
    const auth = await authenticationRequest();
    auth.flush(false, response);
    expect(await navigation).toBe(false);
    expect(login).toHaveBeenCalledTimes(1);
    expect(users.getLoggedInUserState).not.toHaveBeenCalled();
    expect(protectedResolverCalls).toBe(0);
  });

  it('cancels pending authentication when a public navigation supersedes it', async () => {
    const navigation = router.navigateByUrl(accounts);
    const auth = await authenticationRequest();
    await router.navigateByUrl(publicPage);
    expect(await navigation).toBe(false);
    expect(auth.cancelled).toBe(true);
    expect(router.url).toBe(publicPage);
    expect(users.getLoggedInUserState).not.toHaveBeenCalled();
    expect(protectedResolverCalls).toBe(0);
    expect(login).not.toHaveBeenCalled();
  });

  it('cancels a shared account request when its login is invalidated after navigation', async () => {
    const navigation = router.navigateByUrl(draftTabs);
    const state = await authenticateAndWaitForState();
    await router.navigateByUrl(publicPage);
    expect(await navigation).toBe(false);
    users.clearUserStateCache();
    expect(state.cancelled).toBe(true);
    expect(router.url).toBe(publicPage);
    expect(store.userState()).toEqual({});
    expect(protectedResolverCalls).toBe(0);
    expect(login).not.toHaveBeenCalled();
  });

  it('shows the service error on a temporary outage during initial account lookup', async () => {
    const navigation = router.navigateByUrl(accounts);
    const state = await authenticateAndWaitForState();
    state.flush({}, { ...unavailable, headers: { 'X-Opal-Session': 'unavailable' } });
    await navigation;
    await vi.waitFor(() => expect(router.url).toBe('/error/internal-server'));
    expect(protectedResolverCalls).toBe(0);
    expect(login).not.toHaveBeenCalled();
  });

  it('keeps the mounted page and banner if permission refresh fails on the dashboard redirect', async () => {
    await visitAccounts();
    users.clearUserStateCache();
    const navigation = router.navigateByUrl('/fines/dashboard');
    const state = await authenticateAndWaitForState();
    state.flush(activeAccount(), { headers: { 'X-OPAL-User-State-Cache-TTL-Ms': '0' } });
    const permissions = await vi.waitFor(() => http.expectOne(stateUrl));
    permissions.flush({}, { ...unavailable, headers: { 'X-Opal-Session': 'unavailable' } });
    await vi.waitFor(() => expect(router.currentNavigation()).toBeNull());
    expect(await navigation).toBe(false);
    expect(router.url).toBe(accounts);
    expect(store.authenticated()).toBe(true);
    expect(store.userState().status).toBe('active');
    expect(store.bannerError().error).toBe(true);
    http.expectNone(authUrl);
  });

  it('rejects the section when a second permission lookup fails after the account expires', async () => {
    await router.navigateByUrl(publicPage);
    const previousUrl = router.url;
    const deniedNavigation = router.navigateByUrl(accounts);
    const state = await authenticateAndWaitForState();
    state.flush(activeAccount(), { headers: { 'X-OPAL-User-State-Cache-TTL-Ms': '0' } });
    const permissionState = await vi.waitFor(() => http.expectOne(stateUrl));
    permissionState.flush('Unauthorized', unauthorized);
    expect(await deniedNavigation).toBe(false);
    expect(router.url).toBe(previousUrl);
    expect(protectedResolverCalls).toBe(0);
    expect(login).not.toHaveBeenCalled();
    expect([...requestsByNavigation.values()]).toEqual([[authUrl, stateUrl, stateUrl]]);
  });
});

import { RELEASE_1B_1_1_FEATURE_FLAG } from '../constants/release-feature-flags.constant';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { AuthService } from '@hmcts/opal-frontend-common/services/auth-service';
import { LaunchDarklyService } from '@hmcts/opal-frontend-common/services/launch-darkly-service';
import { OpalUserService } from '@hmcts/opal-frontend-common/services/opal-user-service';
import { OPAL_USER_STATE_MOCK } from '@hmcts/opal-frontend-common/services/opal-user-service/mocks';
import { PAGES_ROUTING_PATHS } from '@hmcts/opal-frontend-common/pages/routing/constants';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { OPAL_FINES_PATHS } from '@services/fines/opal-fines-service/constants/opal-fines-paths.constant';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { FINES_ACC_ENF_ACTION_ROUTING_PATHS } from '../fines-acc/fines-acc-enf-action-select/constants/fines-acc-enf-action-select-routing-paths.constant';
import { FINES_ACC_DEFENDANT_ROUTING_PATHS } from '../fines-acc/routing/constants/fines-acc-defendant-routing-paths.constant';
import { FinesAccountStore } from '../fines-acc/stores/fines-acc.store';
import { FINES_ROUTING_PATHS } from './constants/fines-routing-paths.constant';
import { finesRouting } from './fines.routes';

@Component({ template: '<h1>Access denied</h1>' })
class AccessDeniedRouteStub {}

describe('Add enforcement action release gate', () => {
  it('redirects an authenticated user before requesting permitted results when release-1b is disabled', async () => {
    const accountId = 77;
    const accountRoute = finesRouting
      .find((route) => route.path === FINES_ROUTING_PATHS.root && route.children)
      ?.children?.find((route) => route.path === FINES_ROUTING_PATHS.children.acc.root);
    if (!accountRoute) throw new Error('Account Enquiry route is missing');

    const checkAuthenticated = vi.fn(() => of(true));
    const accessDenied = PAGES_ROUTING_PATHS.children.accessDenied;
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: FINES_ROUTING_PATHS.root, children: [accountRoute] },
          { path: accessDenied, component: AccessDeniedRouteStub },
        ]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { checkAuthenticated } },
        { provide: OpalUserService, useValue: {} },
        { provide: LaunchDarklyService, useValue: {} },
        { provide: FinesAccountStore, useValue: { account_id: () => accountId } },
      ],
    });
    const globalStore = TestBed.inject(GlobalStore);
    globalStore.setAuthenticated(true);
    globalStore.setUserState(structuredClone(OPAL_USER_STATE_MOCK));
    globalStore.setFeatureFlags({ 'release-1b': false, [RELEASE_1B_1_1_FEATURE_FLAG]: true });

    const selectionUrl = [
      '',
      FINES_ROUTING_PATHS.root,
      accountRoute.path,
      FINES_ACC_DEFENDANT_ROUTING_PATHS.root,
      accountId,
      FINES_ACC_DEFENDANT_ROUTING_PATHS.children.enforcement,
      FINES_ACC_ENF_ACTION_ROUTING_PATHS.root,
      FINES_ACC_ENF_ACTION_ROUTING_PATHS.children.select,
    ].join('/');
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(selectionUrl, AccessDeniedRouteStub);

    expect(checkAuthenticated).toHaveBeenCalled();
    expect(TestBed.inject(Router).url).toBe(`/${accessDenied}`);
    expect(harness.routeNativeElement?.textContent).toContain('Access denied');
    const http = TestBed.inject(HttpTestingController);
    http.expectNone((request) => request.method === 'GET' && request.url === OPAL_FINES_PATHS.resultsRefData);
    http.verify();
  });
});

import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { PAGES_ROUTING_PATHS } from '@hmcts/opal-frontend-common/pages/routing/constants';
import { AuthService } from '@hmcts/opal-frontend-common/services/auth-service';
import { LaunchDarklyService } from '@hmcts/opal-frontend-common/services/launch-darkly-service';
import { OpalUserService } from '@hmcts/opal-frontend-common/services/opal-user-service';
import { IOpalUserState } from '@hmcts/opal-frontend-common/services/opal-user-service/interfaces';
import { OPAL_USER_STATE_MOCK } from '@hmcts/opal-frontend-common/services/opal-user-service/mocks';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { IS_LEGACY_MODE_FEATURE_FLAG } from '../constants/environment-feature-flags.constant';
import { RELEASE_1A_1_3_FEATURE_FLAG } from '../constants/release-feature-flags.constant';
import { FinesDraftStore } from '../fines-draft/stores/fines-draft.store';
import { OpalFines } from '../services/opal-fines-service/opal-fines.service';
import { finesRouting } from './fines.routes';

@Component({ template: '<h1>Access denied</h1>' })
class AccessDeniedStubComponent {}

describe('Direct navigation to the role mapping file upload', () => {
  const uploadUrl = '/fines/upload-role-mapping-file';
  const accessDeniedPath = PAGES_ROUTING_PATHS.children.accessDenied;

  it.each([
    { scenario: 'both flags and permission 35', release: true, legacy: true, permissionId: 35, allowed: true },
    { scenario: 'the release flag off', release: false, legacy: true, permissionId: 35, allowed: false },
    { scenario: 'legacy mode off', release: true, legacy: false, permissionId: 35, allowed: false },
    { scenario: 'a different permission', release: true, legacy: true, permissionId: 17, allowed: false },
  ])('handles access with $scenario', async ({ release, legacy, permissionId, allowed }) => {
    const [businessUnit] = OPAL_USER_STATE_MOCK.business_unit_users;
    const userState: IOpalUserState = {
      ...OPAL_USER_STATE_MOCK,
      status: 'active',
      business_unit_users: [
        { ...businessUnit, permissions: [{ permission_id: permissionId, permission_name: 'Test permission' }] },
      ],
    };

    TestBed.configureTestingModule({
      providers: [
        provideRouter([...finesRouting, { path: accessDeniedPath, component: AccessDeniedStubComponent }]),
        { provide: AuthService, useValue: { checkAuthenticated: () => of(true) } },
        { provide: OpalUserService, useValue: { getLoggedInUserState: () => of(userState) } },
        { provide: LaunchDarklyService, useValue: {} },
        {
          provide: GlobalStore,
          useValue: {
            featureFlags: () => ({ [RELEASE_1A_1_3_FEATURE_FLAG]: release, [IS_LEGACY_MODE_FEATURE_FLAG]: legacy }),
            resetBannerError: vi.fn(),
          },
        },
        { provide: OpalFines, useValue: { clearAllCaches: vi.fn() } },
        { provide: FinesDraftStore, useValue: { resetStore: vi.fn() } },
      ],
    });

    const harness = await RouterTestingHarness.create(uploadUrl);
    expect(TestBed.inject(Router).url).toBe(allowed ? uploadUrl : `/${accessDeniedPath}`);
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe(
      allowed ? 'Upload role mapping file' : 'Access denied',
    );
    expect(Boolean(harness.routeNativeElement?.querySelector('input[type="file"]'))).toBe(allowed);
  });
});

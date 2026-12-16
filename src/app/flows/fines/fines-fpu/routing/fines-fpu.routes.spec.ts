import { Location } from '@angular/common';
import { provideLocationMocks } from '@angular/common/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { NavigationEnd, provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { AuthService } from '@hmcts/opal-frontend-common/services/auth-service';
import { LaunchDarklyService } from '@hmcts/opal-frontend-common/services/launch-darkly-service';
import { OpalUserService } from '@hmcts/opal-frontend-common/services/opal-user-service';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { OPAL_USER_STATE_MOCK } from '@hmcts/opal-frontend-common/services/opal-user-service/mocks';
import { IOpalUserState } from '@hmcts/opal-frontend-common/services/opal-user-service/interfaces';
import { IOpalFinesDraftAccountsResponse } from '@services/fines/opal-fines-service/interfaces/opal-fines-draft-account-data.interface';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { filter, firstValueFrom, of, Subject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FINES_PERMISSIONS } from '@app/constants/fines-permissions.constant';
import {
  RELEASE_1A_FEATURE_FLAG,
  RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG,
  RELEASE_1C_WRITE_OFF_FEATURE_FLAG,
} from '@app/flows/fines/constants/release-feature-flags.constant';
import { FINES_ROUTING_PATHS } from '@routing/fines/constants/fines-routing-paths.constant';
import { finesRouting } from '@routing/fines/fines.routes';
import { FinesFpuComponent } from '../fines-fpu.component';
import { FINES_FPU_PAYLOAD_DRAFT_ACCOUNT_SUMMARY_MOCK } from '../services/mocks/fines-fpu-payload.mock';

@Component({ selector: 'app-fpu-test-accounts', template: '<h1>Accounts</h1>' })
class AccountsDestinationComponent {}

@Component({ selector: 'app-fpu-test-access-denied', template: '<h1>Access denied</h1>' })
class AccessDeniedDestinationComponent {}

describe('fines FPU routes', () => {
  const fixedPenaltyUploadsUrl = '/fines/accounts/fixed-penalty-uploads';
  const accountsUrl = '/fines/dashboard/accounts';
  const enabledFlags = {
    [RELEASE_1A_FEATURE_FLAG]: true,
    [RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG]: true,
    [RELEASE_1C_WRITE_OFF_FEATURE_FLAG]: false,
  };
  let permissionIds: number[];
  let opalFines: { getDraftAccounts: ReturnType<typeof vi.fn>; clearDraftAccountsCache: ReturnType<typeof vi.fn> };

  const userState = (): IOpalUserState => ({
    ...structuredClone(OPAL_USER_STATE_MOCK),
    business_unit_users: [
      {
        business_unit_id: 78,
        business_unit_user_id: 'fpu-test-user',
        permissions: permissionIds.map((permissionId) => ({
          permission_id: permissionId,
          permission_name: `Permission ${permissionId}`,
        })),
      },
    ],
  });

  beforeEach(() => {
    permissionIds = [FINES_PERMISSIONS['publish-fixed-penalty']];
    opalFines = {
      clearDraftAccountsCache: vi.fn(),
      getDraftAccounts: vi.fn().mockReturnValue(of({ count: 0, summaries: [] })),
    };

    const fixedPenaltyUploadsRoute = finesRouting
      .find((route) => route.path === FINES_ROUTING_PATHS.root && route.children)
      ?.children?.find((route) => route.path === FINES_ROUTING_PATHS.children.fpu.root);
    if (!fixedPenaltyUploadsRoute) {
      throw new Error('Missing Fixed penalty uploads route');
    }

    TestBed.configureTestingModule({
      providers: [
        provideLocationMocks(),
        provideRouter([
          {
            path: FINES_ROUTING_PATHS.root,
            children: [
              fixedPenaltyUploadsRoute,
              { path: 'dashboard/accounts', component: AccountsDestinationComponent },
            ],
          },
          { path: 'access-denied', component: AccessDeniedDestinationComponent },
        ]),
        { provide: AuthService, useValue: { checkAuthenticated: () => of(true) } },
        {
          provide: LaunchDarklyService,
          useValue: {
            initializeLaunchDarklyFlags: () => Promise.resolve(),
            initializeLaunchDarklyClient: () => undefined,
          },
        },
        { provide: OpalFines, useValue: opalFines },
        {
          provide: OpalUserService,
          useValue: {
            getLoggedInUserState: () => of(userState()),
          },
        },
      ],
    });
    const store = TestBed.inject(GlobalStore);
    store.setUserState(userState());
    store.setFeatureFlags(enabledFlags);
  });

  it('should allow direct entry with permission 23 and render the titled To publish page', async () => {
    const harness = await RouterTestingHarness.create();

    await harness.navigateByUrl(fixedPenaltyUploadsUrl, FinesFpuComponent);

    expect(TestBed.inject(Router).url).toBe(fixedPenaltyUploadsUrl);
    expect(TestBed.inject(Title).getTitle()).toBe('OPAL - Fixed Penalty uploads');
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Fixed Penalty uploads');
    expect(harness.routeNativeElement?.querySelector('h2')?.textContent).toBe('To register and publish');
    expect(harness.routeNativeElement?.querySelector('a.govuk-back-link')?.getAttribute('href')).toBe(accountsUrl);
    expect(harness.routeNativeElement?.querySelector('#fines-fpu-empty')?.textContent).toBe(
      'There are no tickets to register or publish.',
    );
    expect(opalFines.clearDraftAccountsCache).toHaveBeenCalledOnce();
    expect(opalFines.clearDraftAccountsCache.mock.invocationCallOrder[0]).toBeLessThan(
      opalFines.getDraftAccounts.mock.invocationCallOrder[0],
    );
    expect(opalFines.getDraftAccounts).toHaveBeenCalledExactlyOnceWith({
      source: 'VPFPO',
      businessUnitIds: [78],
      statuses: ['Submitted'],
    });
  });

  it('should retain Accounts until the initial draft accounts resolve and render the table with one request', async () => {
    const pendingResponse = new Subject<IOpalFinesDraftAccountsResponse>();
    const requestStarted = new Subject<void>();
    opalFines.getDraftAccounts.mockImplementation(() => {
      requestStarted.next();
      return pendingResponse;
    });
    const harness = await RouterTestingHarness.create(accountsUrl);
    const started = firstValueFrom(requestStarted);

    const navigation = harness.navigateByUrl(fixedPenaltyUploadsUrl, FinesFpuComponent);
    await started;

    expect(TestBed.inject(Router).url).toBe(accountsUrl);
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Accounts');
    expect(harness.routeNativeElement?.querySelector('#fines-fpu-heading')).toBeNull();
    expect(opalFines.getDraftAccounts).toHaveBeenCalledOnce();

    pendingResponse.next({ count: 1, summaries: [FINES_FPU_PAYLOAD_DRAFT_ACCOUNT_SUMMARY_MOCK] });
    pendingResponse.complete();
    await navigation;

    expect(TestBed.inject(Router).url).toBe(fixedPenaltyUploadsUrl);
    expect(harness.routeNativeElement?.querySelector('h2')?.textContent).toBe('To register and publish');
    expect(harness.routeNativeElement?.querySelector('table')?.textContent).toContain('Zedford');
    expect(
      harness.routeNativeElement?.querySelector('#fines-fpu-business-unit-ticket-count-78')?.textContent?.trim(),
    ).toBe('1');
    expect(opalFines.getDraftAccounts).toHaveBeenCalledOnce();
    expect(opalFines.clearDraftAccountsCache).toHaveBeenCalledOnce();
  });

  it.each([
    ['published', 'Published'],
    ['upload-errors', 'Upload errors'],
  ])(
    'should skip the initial request for #%s and fetch current rows on each return to To publish',
    async (fragment, label) => {
      opalFines.getDraftAccounts
        .mockReturnValueOnce(of({ count: 1, summaries: [FINES_FPU_PAYLOAD_DRAFT_ACCOUNT_SUMMARY_MOCK] }))
        .mockReturnValueOnce(of({ count: 0, summaries: [] }));
      const harness = await RouterTestingHarness.create(`${fixedPenaltyUploadsUrl}#${fragment}`);

      expect(harness.routeNativeElement?.querySelector('h2')?.textContent).toBe(label);
      expect(opalFines.getDraftAccounts).not.toHaveBeenCalled();
      expect(opalFines.clearDraftAccountsCache).not.toHaveBeenCalled();

      await harness.navigateByUrl(`${fixedPenaltyUploadsUrl}#to-publish`);

      expect(harness.routeNativeElement?.querySelector('h2')?.textContent).toBe('To register and publish');
      expect(harness.routeNativeElement?.querySelector('table')?.textContent).toContain('Zedford');
      expect(opalFines.getDraftAccounts).toHaveBeenCalledOnce();

      await harness.navigateByUrl(`${fixedPenaltyUploadsUrl}#${fragment}`);
      await harness.navigateByUrl(`${fixedPenaltyUploadsUrl}#to-publish`);

      expect(harness.routeNativeElement?.querySelector('#fines-fpu-empty')?.textContent).toBe(
        'There are no tickets to register or publish.',
      );
      expect(harness.routeNativeElement?.querySelector('table')).toBeNull();
      expect(opalFines.getDraftAccounts).toHaveBeenCalledTimes(2);
      const clears = opalFines.clearDraftAccountsCache.mock.invocationCallOrder;
      const reads = opalFines.getDraftAccounts.mock.invocationCallOrder;
      expect(clears).toHaveLength(2);
      expect(clears[0]).toBeLessThan(reads[0]);
      expect(reads[0]).toBeLessThan(clears[1]);
      expect(clears[1]).toBeLessThan(reads[1]);
    },
  );

  it('clears the uploads error on leaving for Accounts and fetches fresh rows on browser Back', async () => {
    const harness = await RouterTestingHarness.create(fixedPenaltyUploadsUrl);
    const router = TestBed.inject(Router);
    router.setUpLocationChangeListener();
    const globalStore = TestBed.inject(GlobalStore);
    globalStore.setBannerError({
      error: true,
      title: 'Publication unavailable',
      message: 'Try again',
      operationId: null,
    });
    const navigationEnd$ = router.events.pipe(filter((event) => event instanceof NavigationEnd));
    const navigationFinished = firstValueFrom(navigationEnd$);

    harness.routeNativeElement?.querySelector<HTMLAnchorElement>('a.govuk-back-link')?.click();
    await navigationFinished;
    harness.detectChanges();

    expect(router.url).toBe(accountsUrl);
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Accounts');
    expect(globalStore.bannerError().error).toBeNull();

    opalFines.getDraftAccounts.mockReturnValueOnce(
      of({ count: 1, summaries: [FINES_FPU_PAYLOAD_DRAFT_ACCOUNT_SUMMARY_MOCK] }),
    );
    const returnedToUploads = firstValueFrom(navigationEnd$);
    TestBed.inject(Location).back();
    await returnedToUploads;
    harness.detectChanges();

    expect(router.url).toBe(fixedPenaltyUploadsUrl);
    expect(opalFines.getDraftAccounts).toHaveBeenCalledTimes(2);
    expect(harness.routeNativeElement?.querySelector('table')?.textContent).toContain('Zedford');
  });

  it.each([
    {
      reason: 'Banking Interfaces is disabled',
      flags: { ...enabledFlags, [RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG]: false },
      fragment: '',
    },
    {
      reason: 'Banking Interfaces is missing',
      flags: { [RELEASE_1A_FEATURE_FLAG]: true },
      fragment: '#published',
    },
    {
      reason: 'draft accounts are disabled',
      flags: { ...enabledFlags, [RELEASE_1A_FEATURE_FLAG]: false },
      fragment: '#to-publish',
    },
  ])('should deny a permitted user before loading drafts when $reason', async ({ flags, fragment }) => {
    TestBed.inject(GlobalStore).setFeatureFlags(flags);
    const harness = await RouterTestingHarness.create();

    await harness.navigateByUrl(`${fixedPenaltyUploadsUrl}${fragment}`, AccessDeniedDestinationComponent);

    expect(TestBed.inject(Router).url).toBe('/access-denied');
    expect(opalFines.getDraftAccounts).not.toHaveBeenCalled();
    expect(opalFines.clearDraftAccountsCache).not.toHaveBeenCalled();
  });

  it.each([
    ['no permissions', []],
    ['only the check and validate permission', [FINES_PERMISSIONS['check-and-validate-draft-accounts']]],
  ])('should deny direct entry with %s', async (_, permissions) => {
    permissionIds = permissions;
    const harness = await RouterTestingHarness.create();

    await harness.navigateByUrl(fixedPenaltyUploadsUrl, AccessDeniedDestinationComponent);

    expect(TestBed.inject(Router).url).toBe('/access-denied');
    expect(harness.routeNativeElement?.querySelector('#fines-fpu-heading')).toBeNull();
    expect(opalFines.getDraftAccounts).not.toHaveBeenCalled();
    expect(opalFines.clearDraftAccountsCache).not.toHaveBeenCalled();
  });
});

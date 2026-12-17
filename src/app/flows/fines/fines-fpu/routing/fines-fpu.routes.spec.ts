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
import { IOpalFinesDraftAccountParams } from '@services/fines/opal-fines-service/interfaces/opal-fines-draft-account-params.interface';
import { IOpalFinesDraftAccountsResponse } from '@services/fines/opal-fines-service/interfaces/opal-fines-draft-account-data.interface';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { filter, firstValueFrom, of, Subject } from 'rxjs';
import { beforeEach, describe, expect, it, type Mock, vi } from 'vitest';
import { FINES_PERMISSIONS } from '@app/constants/fines-permissions.constant';
import {
  RELEASE_1A_FEATURE_FLAG,
  RELEASE_1B_FEATURE_FLAG,
  RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG,
  RELEASE_1C_WRITE_OFF_FEATURE_FLAG,
} from '@app/flows/fines/constants/release-feature-flags.constant';
import { FINES_ROUTING_PATHS } from '@routing/fines/constants/fines-routing-paths.constant';
import { finesRouting } from '@routing/fines/fines.routes';
import { FinesFpuComponent } from '../fines-fpu.component';
import { FINES_FPU_PAYLOAD_DRAFT_ACCOUNT_SUMMARY_MOCK } from '../services/mocks/fines-fpu-payload.mock';

@Component({ selector: 'app-fpu-test-accounts', template: '<h1>Accounts</h1>' })
class AccountsDestinationComponent {}

@Component({ selector: 'app-fpu-test-account-details', template: '<h1>Account at a glance</h1>' })
class AccountAtAGlanceDestinationComponent {}

@Component({ selector: 'app-fpu-test-access-denied', template: '<h1>Access denied</h1>' })
class AccessDeniedDestinationComponent {}

describe('fines FPU routes', () => {
  const fixedPenaltyUploadsUrl = '/fines/accounts/fixed-penalty-uploads';
  const accountsUrl = '/fines/dashboard/accounts';
  const publishedDraft = {
    ...FINES_FPU_PAYLOAD_DRAFT_ACCOUNT_SUMMARY_MOCK,
    account_id: 42,
    account_number: 'TEST0020',
    account_status: 'Published',
  };
  const enabledFlags = {
    [RELEASE_1A_FEATURE_FLAG]: true,
    [RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG]: true,
    [RELEASE_1C_WRITE_OFF_FEATURE_FLAG]: false,
  };
  let submittedDrafts: Mock<OpalFines['getDraftAccounts']>;
  let publishedDrafts: Mock<OpalFines['getDraftAccounts']>;
  let permissionIds: number[];
  let opalFines: {
    getDraftAccounts: ReturnType<typeof vi.fn>;
    clearDraftAccountsCache: ReturnType<typeof vi.fn>;
  };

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
    const empty = of({ count: 0, summaries: [] });
    submittedDrafts = vi.fn<OpalFines['getDraftAccounts']>().mockReturnValue(empty);
    publishedDrafts = vi.fn<OpalFines['getDraftAccounts']>().mockReturnValue(empty);
    opalFines = {
      getDraftAccounts: vi.fn((filters: IOpalFinesDraftAccountParams) =>
        filters.statuses?.includes('PUBLISHED') ? publishedDrafts(filters) : submittedDrafts(filters),
      ),
      clearDraftAccountsCache: vi.fn(),
    };

    const fixedPenaltyUploadsRoute = finesRouting
      .find((route) => route.path === FINES_ROUTING_PATHS.root && route.children)
      ?.children?.find((route) => route.path === FINES_ROUTING_PATHS.children.fpu.root);
    if (!fixedPenaltyUploadsRoute) {
      throw new Error('Missing Fixed penalty uploads route');
    }

    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          {
            path: FINES_ROUTING_PATHS.root,
            children: [
              fixedPenaltyUploadsRoute,
              { path: 'account/defendant/:accountId/details', component: AccountAtAGlanceDestinationComponent },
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
    expect(submittedDrafts).toHaveBeenCalledExactlyOnceWith({
      source: 'VPFPO',
      businessUnitIds: [78],
      statuses: ['Submitted'],
    });
    expect(opalFines.clearDraftAccountsCache).not.toHaveBeenCalled();
  });

  it('should retain Accounts until the initial draft accounts resolve and render the table with one request', async () => {
    const pendingResponse = new Subject<IOpalFinesDraftAccountsResponse>();
    const requestStarted = new Subject<void>();
    submittedDrafts.mockImplementation(() => {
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
    expect(submittedDrafts).toHaveBeenCalledOnce();

    pendingResponse.next({ count: 1, summaries: [FINES_FPU_PAYLOAD_DRAFT_ACCOUNT_SUMMARY_MOCK] });
    pendingResponse.complete();
    await navigation;

    expect(TestBed.inject(Router).url).toBe(fixedPenaltyUploadsUrl);
    expect(harness.routeNativeElement?.querySelector('h2')?.textContent).toBe('To register and publish');
    expect(harness.routeNativeElement?.querySelector('table')?.textContent).toContain('Zedford');
    expect(
      harness.routeNativeElement?.querySelector('#fines-fpu-business-unit-ticket-count-78')?.textContent?.trim(),
    ).toBe('1');
    expect(submittedDrafts).toHaveBeenCalledOnce();
    expect(opalFines.clearDraftAccountsCache).not.toHaveBeenCalled();
  });

  it.each([
    ['published', 'Published'],
    ['upload-errors', 'Upload errors'],
  ])(
    'should skip the initial To publish request for #%s and fetch current rows on each return to To publish',
    async (fragment, label) => {
      submittedDrafts
        .mockReturnValueOnce(of({ count: 1, summaries: [FINES_FPU_PAYLOAD_DRAFT_ACCOUNT_SUMMARY_MOCK] }))
        .mockReturnValueOnce(of({ count: 0, summaries: [] }));
      const harness = await RouterTestingHarness.create(`${fixedPenaltyUploadsUrl}#${fragment}`);

      expect(harness.routeNativeElement?.querySelector('h2')?.textContent).toBe(label);
      expect(submittedDrafts).not.toHaveBeenCalled();

      await harness.navigateByUrl(`${fixedPenaltyUploadsUrl}#to-publish`);

      expect(harness.routeNativeElement?.querySelector('h2')?.textContent).toBe('To register and publish');
      expect(harness.routeNativeElement?.querySelector('table')?.textContent).toContain('Zedford');
      expect(submittedDrafts).toHaveBeenCalledOnce();
      expect(opalFines.clearDraftAccountsCache).toHaveBeenCalledTimes(fragment === 'published' ? 2 : 1);

      await harness.navigateByUrl(`${fixedPenaltyUploadsUrl}#${fragment}`);
      await harness.navigateByUrl(`${fixedPenaltyUploadsUrl}#to-publish`);

      expect(harness.routeNativeElement?.querySelector('#fines-fpu-empty')?.textContent).toBe(
        'There are no tickets to register or publish.',
      );
      expect(harness.routeNativeElement?.querySelector('table')).toBeNull();
      expect(submittedDrafts).toHaveBeenCalledTimes(2);
      expect(opalFines.clearDraftAccountsCache).toHaveBeenCalledTimes(fragment === 'published' ? 4 : 2);
    },
  );

  it('reloads the same published draft with the latest data on each visit', async () => {
    publishedDrafts
      .mockReturnValueOnce(of({ count: 1, summaries: [publishedDraft] }))
      .mockReturnValueOnce(of({ count: 1, summaries: [{ ...publishedDraft, account_number: 'TEST0021' }] }))
      .mockReturnValueOnce(of({ count: 0, summaries: [] }));
    const harness = await RouterTestingHarness.create(`${fixedPenaltyUploadsUrl}#published`);

    expect(harness.routeNativeElement?.querySelector('tbody td')?.textContent?.trim()).toBe('TEST0020');
    expect(TestBed.inject(Title).getTitle()).toBe('OPAL - Fixed Penalty uploads - Published');

    await harness.navigateByUrl(`${fixedPenaltyUploadsUrl}#upload-errors`);
    expect(TestBed.inject(Title).getTitle()).toBe('OPAL - Fixed Penalty uploads');
    await harness.navigateByUrl(`${fixedPenaltyUploadsUrl}#published`);
    expect(harness.routeNativeElement?.querySelector('tbody td')?.textContent?.trim()).toBe('TEST0021');

    await harness.navigateByUrl(`${fixedPenaltyUploadsUrl}#upload-errors`);
    await harness.navigateByUrl(`${fixedPenaltyUploadsUrl}#published`);
    expect(harness.routeNativeElement?.querySelector('tbody a')).toBeNull();
    expect(harness.routeNativeElement?.querySelector('#fines-fpu-published-empty')).not.toBeNull();
    expect(submittedDrafts).not.toHaveBeenCalled();
    expect(publishedDrafts).toHaveBeenCalledTimes(3);
    expect(opalFines.clearDraftAccountsCache).toHaveBeenCalledTimes(3);
    publishedDrafts.mock.invocationCallOrder.forEach((readOrder, index) => {
      expect(opalFines.clearDraftAccountsCache.mock.invocationCallOrder[index]).toBeLessThan(readOrder);
    });
  });

  it('navigates from a published account link to that account’s details route', async () => {
    permissionIds.push(FINES_PERMISSIONS['search-and-view-accounts']);
    const store = TestBed.inject(GlobalStore);
    store.setUserState(userState());
    store.setFeatureFlags({ ...enabledFlags, [RELEASE_1B_FEATURE_FLAG]: true });
    publishedDrafts.mockReturnValue(of({ count: 1, summaries: [publishedDraft] }));
    const harness = await RouterTestingHarness.create(`${fixedPenaltyUploadsUrl}#published`);

    harness.routeNativeElement?.querySelector<HTMLAnchorElement>('tbody a')?.click();
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(TestBed.inject(Router).url).toBe('/fines/account/defendant/42/details');
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Account at a glance');
  });

  it('should navigate back to Accounts from Fixed penalty uploads', async () => {
    const harness = await RouterTestingHarness.create(fixedPenaltyUploadsUrl);
    const navigationFinished = firstValueFrom(
      TestBed.inject(Router).events.pipe(filter((event) => event instanceof NavigationEnd)),
    );

    harness.routeNativeElement?.querySelector<HTMLAnchorElement>('a.govuk-back-link')?.click();
    await navigationFinished;
    harness.detectChanges();

    expect(TestBed.inject(Router).url).toBe(accountsUrl);
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Accounts');
    expect(opalFines.clearDraftAccountsCache).toHaveBeenCalledOnce();
  });

  it.each([
    {
      reason: 'Banking Interfaces is disabled',
      flags: { ...enabledFlags, [RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG]: false },
      fragment: '',
    },
    {
      reason: 'Banking Interfaces is disabled on direct entry to Published',
      flags: { ...enabledFlags, [RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG]: false },
      fragment: '#published',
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
  });
});

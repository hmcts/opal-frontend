import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { ActivatedRouteSnapshot, NavigationEnd, provideRouter, Router, RoutesRecognized } from '@angular/router';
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
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FINES_PERMISSIONS } from '@app/constants/fines-permissions.constant';
import { HIDE_PRIMARY_NAV_ROUTE_DATA_KEY } from '@app/constants/route-data.constant';
import {
  RELEASE_1A_FEATURE_FLAG,
  RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG,
  RELEASE_1C_WRITE_OFF_FEATURE_FLAG,
} from '@app/flows/fines/constants/release-feature-flags.constant';
import { FINES_ROUTING_PATHS } from '@routing/fines/constants/fines-routing-paths.constant';
import { finesRouting } from '@routing/fines/fines.routes';
import { FINES_FPU_TICKET_MOCK } from '../mocks/fines-fpu-ticket.mock';
import { FinesFpuComponent } from '../fines-fpu.component';
import { FINES_FPU_PAYLOAD_DRAFT_ACCOUNT_SUMMARY_MOCK } from '../services/mocks/fines-fpu-payload.mock';

@Component({ selector: 'app-fpu-test-accounts', template: '<h1>Accounts</h1>' })
class AccountsDestinationComponent {}

@Component({ selector: 'app-fpu-test-access-denied', template: '<h1>Access denied</h1>' })
class AccessDeniedDestinationComponent {}

describe('fines FPU routes', () => {
  const fixedPenaltyUploadsUrl = '/fines/accounts/fixed-penalty-uploads';
  const historyPath = `${fixedPenaltyUploadsUrl}/ticket-history-details`;
  const detailsUrl = `${historyPath}?draftAccountId=102`;
  const accountsUrl = '/fines/dashboard/accounts';
  const requestsHiddenPrimaryNav = (route: ActivatedRouteSnapshot): boolean =>
    route.data[HIDE_PRIMARY_NAV_ROUTE_DATA_KEY] === true || route.children.some(requestsHiddenPrimaryNav);
  const enabledFlags = {
    [RELEASE_1A_FEATURE_FLAG]: true,
    [RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG]: true,
    [RELEASE_1C_WRITE_OFF_FEATURE_FLAG]: false,
  };
  let permissionIds: number[];
  let uploadErrorAccounts: IOpalFinesDraftAccountsResponse;
  let opalFines: {
    getDraftAccountById: ReturnType<typeof vi.fn<OpalFines['getDraftAccountById']>>;
    getDraftAccounts: ReturnType<typeof vi.fn<OpalFines['getDraftAccounts']>>;
    clearDraftAccountsCache: ReturnType<typeof vi.fn>;
    getDraftAccountCount: ReturnType<typeof vi.fn>;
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
    uploadErrorAccounts = { count: 0, summaries: [] };
    opalFines = {
      getDraftAccountById: vi.fn<OpalFines['getDraftAccountById']>().mockReturnValue(of(FINES_FPU_TICKET_MOCK)),
      getDraftAccounts: vi.fn<OpalFines['getDraftAccounts']>().mockReturnValue(of({ count: 0, summaries: [] })),
      clearDraftAccountsCache: vi.fn(),
      getDraftAccountCount: vi.fn().mockReturnValue(of({ count: 0 })),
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
              { path: 'dashboard/accounts', component: AccountsDestinationComponent },
            ],
          },
          { path: 'access-denied', component: AccessDeniedDestinationComponent },
          { path: 'error/internal-server', component: AccessDeniedDestinationComponent },
        ]),
        { provide: AuthService, useValue: { checkAuthenticated: () => of(true) } },
        {
          provide: LaunchDarklyService,
          useValue: {
            initializeLaunchDarklyFlags: () => Promise.resolve(),
            initializeLaunchDarklyClient: () => undefined,
          },
        },
        {
          provide: OpalFines,
          useValue: {
            ...opalFines,
            getDraftAccounts: (params: IOpalFinesDraftAccountParams) =>
              params.statuses?.includes('PUBLISHING_FAILED')
                ? of(uploadErrorAccounts)
                : opalFines.getDraftAccounts(params),
          },
        },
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
    expect(opalFines.getDraftAccounts).toHaveBeenCalledExactlyOnceWith({
      source: 'VPFPO',
      businessUnitIds: [78],
      statuses: ['Submitted'],
    });
    expect(opalFines.clearDraftAccountsCache).not.toHaveBeenCalled();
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
    expect(opalFines.clearDraftAccountsCache).not.toHaveBeenCalled();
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

      await harness.navigateByUrl(`${fixedPenaltyUploadsUrl}#to-publish`);

      expect(harness.routeNativeElement?.querySelector('h2')?.textContent).toBe('To register and publish');
      expect(harness.routeNativeElement?.querySelector('table')?.textContent).toContain('Zedford');
      expect(opalFines.getDraftAccounts).toHaveBeenCalledOnce();
      expect(opalFines.clearDraftAccountsCache).toHaveBeenCalledTimes(fragment === 'upload-errors' ? 2 : 1);

      await harness.navigateByUrl(`${fixedPenaltyUploadsUrl}#${fragment}`);
      await harness.navigateByUrl(`${fixedPenaltyUploadsUrl}#to-publish`);

      expect(harness.routeNativeElement?.querySelector('#fines-fpu-empty')?.textContent).toBe(
        'There are no tickets to register or publish.',
      );
      expect(harness.routeNativeElement?.querySelector('table')).toBeNull();
      expect(opalFines.getDraftAccounts).toHaveBeenCalledTimes(2);
      expect(opalFines.clearDraftAccountsCache).toHaveBeenCalledTimes(fragment === 'upload-errors' ? 4 : 2);
    },
  );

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

  it('opens the selected draft when two tickets have the same number and returns to Upload errors', async () => {
    const summary = FINES_FPU_PAYLOAD_DRAFT_ACCOUNT_SUMMARY_MOCK;
    uploadErrorAccounts = {
      count: 2,
      summaries: [101, 102].map((id) => ({
        ...summary,
        draft_account_id: id,
        account_status: 'Publishing Failed',
        account_snapshot: { ...summary.account_snapshot, defendant_name: 'EXAMPLE, Alex', ticket_number: 'FP-00102' },
      })),
    };
    const uploadErrorsUrl = `${fixedPenaltyUploadsUrl}#upload-errors`;
    const harness = await RouterTestingHarness.create(uploadErrorsUrl);
    const router = TestBed.inject(Router);
    expect(requestsHiddenPrimaryNav(router.routerState.snapshot.root)).toBe(false);
    const links = harness.routeNativeElement!.querySelectorAll<HTMLAnchorElement>('tbody a');
    expect(links).toHaveLength(2);
    expect(Array.from(links, (link) => link.getAttribute('href'))).toEqual([
      `${historyPath}?draftAccountId=101`,
      detailsUrl,
    ]);
    links[1].click();
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(router.url).toBe(detailsUrl);
    expect(requestsHiddenPrimaryNav(router.routerState.snapshot.root)).toBe(true);
    expect(opalFines.getDraftAccountById).toHaveBeenCalledExactlyOnceWith(102);
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent?.trim()).toBe('Mr Alex EXAMPLE');
    expect(TestBed.inject(Title).getTitle()).toBe('OPAL - Ticket history details');

    uploadErrorAccounts = { count: 0, summaries: [] };
    harness.routeNativeElement!.querySelector<HTMLAnchorElement>('a.govuk-back-link')!.click();
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(router.url).toBe(uploadErrorsUrl);
    expect(requestsHiddenPrimaryNav(router.routerState.snapshot.root)).toBe(false);
    expect(harness.routeNativeElement?.querySelector('#fines-fpu-upload-errors-empty')?.textContent?.trim()).toBe(
      'No system processing errors.',
    );
    expect(harness.routeNativeElement?.querySelector('tbody')).toBeNull();
  });

  it('requests hidden primary navigation before the selected ticket finishes loading on direct entry', async () => {
    const ticket = { ...FINES_FPU_TICKET_MOCK, source: 'VPFPO' as const };
    const pending = new Subject<typeof ticket>();
    opalFines.getDraftAccountById.mockReturnValue(pending);
    const router = TestBed.inject(Router);
    const recognized = firstValueFrom(router.events.pipe(filter((event) => event instanceof RoutesRecognized)));

    const opening = RouterTestingHarness.create(detailsUrl);
    expect(requestsHiddenPrimaryNav((await recognized).state.root)).toBe(true);
    await vi.waitFor(() => expect(opalFines.getDraftAccountById).toHaveBeenCalledExactlyOnceWith(102));
    pending.next(ticket);
    pending.complete();
    const harness = await opening;

    expect(router.url).toBe(detailsUrl);
    expect(requestsHiddenPrimaryNav(router.routerState.snapshot.root)).toBe(true);
    expect(harness.routeNativeElement?.querySelector<HTMLAnchorElement>('.govuk-back-link')?.getAttribute('href')).toBe(
      `${fixedPenaltyUploadsUrl}#upload-errors`,
    );
  });

  it('returns to Upload errors without displaying the form for a previously resolved ticket', async () => {
    opalFines.getDraftAccountById.mockReturnValue(
      of({ ...FINES_FPU_TICKET_MOCK, account_status: 'Publishing Failure Resolved' }),
    );
    const harness = await RouterTestingHarness.create(detailsUrl);
    expect(TestBed.inject(Router).url).toBe(`${fixedPenaltyUploadsUrl}#upload-errors`);
    expect(harness.routeNativeElement?.querySelector('form')).toBeNull();
  });

  it('warns on browser unload for an edited ticket and asks once when leaving the uploads journey', async () => {
    opalFines.getDraftAccountById.mockReturnValue(of({ ...FINES_FPU_TICKET_MOCK, source: 'VPFPO' }));
    const harness = await RouterTestingHarness.create(detailsUrl);
    const canUnload = () => window.dispatchEvent(new Event('beforeunload', { cancelable: true }));

    expect(canUnload()).toBe(true);
    harness.routeNativeElement!.querySelector<HTMLInputElement>('input[value="furtherAction"]')!.click();
    expect(canUnload()).toBe(false);

    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    try {
      await harness.navigateByUrl(accountsUrl, AccountsDestinationComponent);
      expect(confirm).toHaveBeenCalledOnce();
    } finally {
      confirm.mockRestore();
    }
    await harness.navigateByUrl(detailsUrl, FinesFpuComponent);
    expect(canUnload()).toBe(true);
  });

  it.each([
    {
      reason: 'Banking Interfaces is disabled for ticket details',
      flags: { ...enabledFlags, [RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG]: false },
      fragment: '/ticket-history-details?draftAccountId=102',
    },
    {
      reason: 'Banking Interfaces is disabled',
      flags: { ...enabledFlags, [RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG]: false },
      fragment: '#upload-errors',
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
    expect(opalFines.getDraftAccountCount).not.toHaveBeenCalled();
    expect(opalFines.getDraftAccountById).not.toHaveBeenCalled();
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

  it('requires Publish Fixed Penalties permission for direct entry to ticket history details', async () => {
    permissionIds = [FINES_PERMISSIONS['check-and-validate-draft-accounts']];
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(detailsUrl, AccessDeniedDestinationComponent);
    expect(TestBed.inject(Router).url).toBe('/access-denied');
  });
});

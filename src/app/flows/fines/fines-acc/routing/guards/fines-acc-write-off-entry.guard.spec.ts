import { HttpContext } from '@angular/common/http';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { OPAL_USER_STATE_MOCK } from '@hmcts/opal-frontend-common/services/opal-user-service/mocks';
import { FINES_PERMISSIONS } from '@constants/fines-permissions.constant';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { of, Subject } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RELEASE_1C_WRITE_OFF_FEATURE_FLAG } from '../../../constants/release-feature-flags.constant';
import { FINES_ACCOUNT_STATE } from '../../constants/fines-acc-state.constant';
import { IOpalFinesAccountDefendantDetailsHeader } from '../../fines-acc-defendant-details/interfaces/fines-acc-defendant-details-header.interface';
import { FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK } from '../../fines-acc-defendant-details/mocks/fines-acc-defendant-details-header.mock';
import { FinesAccWriteOffEntryService } from '../../fines-acc-write-off/fines-acc-write-off-entry.service';
import { FinesAccountStore } from '../../stores/fines-acc.store';
import { FinesAccountStoreType } from '../../types/fines-account-store.type';
import { FINES_ACC_WRITE_OFF_ROUTING_PATHS } from '../constants/fines-acc-write-off-routing-paths.constant';
import { finesAccWriteOffEntryGuard } from './fines-acc-write-off-entry.guard';

@Component({ template: '' })
class TestRouteComponent {}

describe('finesAccWriteOffEntryGuard', () => {
  const accountId = 77;
  const ownerId = 78;
  const otherBusinessUnitId = 79;
  const detailsUrl = '/fines/account/defendant/77/details';
  const impositionsUrl = '/fines/account/defendant/77/details#impositions';
  const selectTypeUrl = '/fines/account/defendant/77/write-off/select/type';
  const selectImpositionsUrl = '/fines/account/defendant/77/write-off/select/impositions';
  const amountUrl = '/fines/account/defendant/77/write-off/amount/partial';
  const deniedUrl = '/fines/account/defendant/77/write-off/denied';
  const eligibleHeader: IOpalFinesAccountDefendantDetailsHeader = {
    ...FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK,
    allow_writeoffs: true,
    payment_state_summary: {
      ...FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK.payment_state_summary,
      account_balance: -50,
    },
  };
  const originalWriteOffPermission = Object.getOwnPropertyDescriptor(FINES_PERMISSIONS, 'write-off');
  const fixturePermissionId = FINES_PERMISSIONS['manage-alternate-payment-references'];
  const getHeading = vi.fn<OpalFines['getDefendantAccountHeadingData']>();
  let router: Router;
  let store: FinesAccountStoreType;
  let entryService: FinesAccWriteOffEntryService;
  let permittedBusinessUnits: number[];

  function setAccount(id: number): void {
    store.setAccountState({ ...FINES_ACCOUNT_STATE, account_id: id, party_type: 'Defendant' });
  }

  beforeEach(() => {
    // Stand in for the pending User Service catalogue entry only for these router tests.
    FINES_PERMISSIONS['write-off'] = fixturePermissionId;
    getHeading.mockReset().mockReturnValue(of(eligibleHeader));
    permittedBusinessUnits = [ownerId];
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          {
            path: 'fines/account/defendant/:accountId',
            children: [
              { path: 'details', component: TestRouteComponent },
              {
                path: FINES_ACC_WRITE_OFF_ROUTING_PATHS.root,
                children: [
                  ...[
                    FINES_ACC_WRITE_OFF_ROUTING_PATHS.selectType,
                    FINES_ACC_WRITE_OFF_ROUTING_PATHS.selectImpositions,
                    FINES_ACC_WRITE_OFF_ROUTING_PATHS.amount,
                  ].map((path) => ({
                    path,
                    component: TestRouteComponent,
                    canActivate: [finesAccWriteOffEntryGuard],
                    data: { writeOffEntry: 'form' },
                  })),
                  {
                    path: FINES_ACC_WRITE_OFF_ROUTING_PATHS.denied,
                    component: TestRouteComponent,
                    canActivate: [finesAccWriteOffEntryGuard],
                    data: { writeOffEntry: 'denied' },
                  },
                ],
              },
            ],
          },
        ]),
        {
          provide: GlobalStore,
          useValue: {
            featureFlags: () => ({ [RELEASE_1C_WRITE_OFF_FEATURE_FLAG]: true }),
            userState: () => ({
              ...OPAL_USER_STATE_MOCK,
              business_unit_users: permittedBusinessUnits.map((id) => ({
                business_unit_id: id,
                business_unit_user_id: String(id),
                permissions: [
                  {
                    permission_id: FINES_PERMISSIONS['search-and-view-accounts'],
                    permission_name: 'Search and View Accounts',
                  },
                  { permission_id: fixturePermissionId, permission_name: 'Write Off' },
                ],
              })),
            }),
          },
        },
        { provide: OpalFines, useValue: { getDefendantAccountHeadingData: getHeading } },
      ],
    });
    router = TestBed.inject(Router);
    store = TestBed.inject(FinesAccountStore);
    entryService = TestBed.inject(FinesAccWriteOffEntryService);
  });

  afterEach(() => {
    if (originalWriteOffPermission) {
      Object.defineProperty(FINES_PERMISSIONS, 'write-off', originalWriteOffPermission);
    } else {
      delete FINES_PERMISSIONS['write-off'];
    }

    vi.restoreAllMocks();
  });

  it.each([
    ['an empty store', null],
    ['another account in the store', 80],
  ] as const)('returns a direct form request to Details with %s before Write Off checks', async (_, storedId) => {
    if (storedId !== null) setAccount(storedId);
    const decide = vi.spyOn(entryService, 'getDecisionForRoute');

    await RouterTestingHarness.create(selectTypeUrl);

    expect(router.url).toBe(detailsUrl);
    expect(decide).not.toHaveBeenCalled();
    expect(getHeading).not.toHaveBeenCalled();
  });

  it.each([
    { party_type: 'Minor Creditor', suffix: '' },
    { party_type: 'Major Creditor', suffix: '?filter=active#result' },
  ])(
    'sends matching $party_type context to defendant Details before checking entry',
    async ({ party_type, suffix }) => {
      setAccount(accountId);
      entryService.setHeadingFromHeader(accountId, eligibleHeader);
      store.setAccountState({ ...store.getAccountState(), party_type });
      const decide = vi.spyOn(entryService, 'getDecisionForRoute');

      await RouterTestingHarness.create(selectTypeUrl + suffix);

      expect(router.url).toBe(detailsUrl + suffix);
      expect(decide).not.toHaveBeenCalled();
      expect(getHeading).not.toHaveBeenCalled();
    },
  );

  it('allows a Parent/Guardian account to enter with its confirmed heading', async () => {
    store.setAccountState({ ...FINES_ACCOUNT_STATE, account_id: accountId, party_type: 'Parent/Guardian' });

    await RouterTestingHarness.create(selectTypeUrl);

    expect(router.url).toBe(selectTypeUrl);
    expect(getHeading).toHaveBeenCalledExactlyOnceWith(accountId, expect.any(HttpContext));
  });

  it('preserves the context guard redirect with its query and fragment on direct denied entry', async () => {
    const decide = vi.spyOn(entryService, 'getDecisionForRoute');

    await RouterTestingHarness.create(`${deniedUrl}?filter=active#result`);

    expect(router.url).toBe(`${detailsUrl}?filter=active#result`);
    expect(decide).not.toHaveBeenCalled();
    expect(getHeading).not.toHaveBeenCalled();
  });

  it('returns matching context without confirmed eligibility to Impositions', async () => {
    setAccount(accountId);
    getHeading.mockReturnValue(of({ ...eligibleHeader, allow_writeoffs: undefined }));

    await RouterTestingHarness.create(selectTypeUrl);

    expect(router.url).toBe(impositionsUrl);
    expect(getHeading).toHaveBeenCalledExactlyOnceWith(accountId, expect.any(HttpContext));
  });

  it('returns to Impositions while the current Details heading refresh is pending', async () => {
    setAccount(accountId);
    const pendingHeader = new Subject<IOpalFinesAccountDefendantDetailsHeader>();
    getHeading.mockReturnValueOnce(pendingHeader);
    const refresh = entryService.refreshHeading(accountId).subscribe();

    try {
      await RouterTestingHarness.create(selectTypeUrl);

      expect(router.url).toBe(impositionsUrl);
      expect(getHeading).toHaveBeenCalledExactlyOnceWith(accountId);
    } finally {
      refresh.unsubscribe();
    }
  });

  it.each([selectTypeUrl, selectImpositionsUrl, amountUrl])(
    'redirects form %s to Denied when only another business unit granted Write Off',
    async (formUrl) => {
      setAccount(accountId);
      entryService.setHeadingFromHeader(accountId, eligibleHeader);
      permittedBusinessUnits = [otherBusinessUnitId];

      await RouterTestingHarness.create(formUrl);

      expect(router.url).toBe(deniedUrl);
      expect(getHeading).not.toHaveBeenCalled();
    },
  );

  it('opens Denied directly when only another business unit granted Write Off', async () => {
    setAccount(accountId);
    entryService.setHeadingFromHeader(accountId, eligibleHeader);
    permittedBusinessUnits = [otherBusinessUnitId];

    await RouterTestingHarness.create(deniedUrl);

    expect(router.url).toBe(deniedUrl);
  });

  it.each([ownerId, null])('returns a direct Denied request to Impositions with grant %s', async (grant) => {
    setAccount(accountId);
    entryService.setHeadingFromHeader(accountId, eligibleHeader);
    permittedBusinessUnits = grant === null ? [] : [grant];

    await RouterTestingHarness.create(deniedUrl);

    expect(router.url).toBe(impositionsUrl);
  });

  it('returns form entry to Impositions when the Write Off catalogue ID is unavailable', async () => {
    setAccount(accountId);
    entryService.setHeadingFromHeader(accountId, eligibleHeader);
    delete FINES_PERMISSIONS['write-off'];

    await RouterTestingHarness.create(selectTypeUrl);

    expect(router.url).toBe(impositionsUrl);
    expect(getHeading).not.toHaveBeenCalled();
  });

  it('opens forms with an owning grant and reuses the confirmed heading on the next step', async () => {
    setAccount(accountId);
    permittedBusinessUnits = [otherBusinessUnitId, ownerId];

    const harness = await RouterTestingHarness.create(selectTypeUrl);

    expect(router.url).toBe(selectTypeUrl);
    expect(getHeading).toHaveBeenCalledExactlyOnceWith(accountId, expect.any(HttpContext));

    await harness.navigateByUrl(selectImpositionsUrl);

    expect(router.url).toBe(selectImpositionsUrl);
    expect(getHeading).toHaveBeenCalledTimes(1);
  });
});

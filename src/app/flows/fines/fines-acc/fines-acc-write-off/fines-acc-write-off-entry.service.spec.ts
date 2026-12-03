import { HttpContext } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { IOpalUserState } from '@hmcts/opal-frontend-common/services/opal-user-service/interfaces';
import { OPAL_USER_STATE_MOCK } from '@hmcts/opal-frontend-common/services/opal-user-service/mocks';
import { FINES_PERMISSIONS } from '@constants/fines-permissions.constant';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { EMPTY, firstValueFrom, of, Subject, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RELEASE_1C_WRITE_OFF_FEATURE_FLAG } from '../../constants/release-feature-flags.constant';
import { IOpalFinesAccountDefendantDetailsHeader } from '../fines-acc-defendant-details/interfaces/fines-acc-defendant-details-header.interface';
import { FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK } from '../fines-acc-defendant-details/mocks/fines-acc-defendant-details-header.mock';
import { IFinesAccWriteOffHeading } from '../interfaces/fines-acc-write-off-heading.interface';
import { MOCK_FINES_ACCOUNT_STATE } from '../mocks/fines-acc-state.mock';
import { FinesAccountStore } from '../stores/fines-acc.store';
import { FinesAccountStoreType } from '../types/fines-account-store.type';
import { FinesAccWriteOffEntryService } from './fines-acc-write-off-entry.service';

describe('FinesAccWriteOffEntryService', () => {
  const accountId = 123;
  const otherAccountId = 124;
  const ownerId = 77;
  const otherBusinessUnitId = 78;
  const permissionId = FINES_PERMISSIONS['search-and-view-accounts'];
  const defendantState = { ...MOCK_FINES_ACCOUNT_STATE, account_id: accountId, party_type: 'Defendant' };
  const eligibleHeading: IFinesAccWriteOffHeading = {
    accountId,
    allowWriteOffs: true,
    statusCode: 'L',
    accountBalance: -15,
    businessUnitId: ownerId,
  };
  const eligibleHeader: IOpalFinesAccountDefendantDetailsHeader = {
    ...FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK,
    defendant_account_id: String(accountId),
    allow_writeoffs: true,
    payment_state_summary: {
      ...FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK.payment_state_summary,
      account_balance: eligibleHeading.accountBalance!,
    },
    business_unit_summary: {
      ...FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK.business_unit_summary,
      business_unit_id: String(ownerId),
    },
  };
  let service: FinesAccWriteOffEntryService;
  let store: FinesAccountStoreType;
  let userState: IOpalUserState | undefined;
  let flags: Record<string, boolean>;
  const getHeading = vi.fn<OpalFines['getDefendantAccountHeadingData']>();

  function setGrants(...businessUnitIds: number[]): void {
    userState = {
      ...OPAL_USER_STATE_MOCK,
      business_unit_users: businessUnitIds.map((businessUnitId) => ({
        business_unit_id: businessUnitId,
        business_unit_user_id: String(businessUnitId),
        permissions: [{ permission_id: permissionId, permission_name: 'Search and View Accounts' }],
      })),
    };
  }

  async function routeDecision(id = accountId) {
    return firstValueFrom(service.getDecisionForRoute(id, permissionId));
  }

  beforeEach(() => {
    flags = { [RELEASE_1C_WRITE_OFF_FEATURE_FLAG]: true };
    getHeading.mockReset().mockReturnValue(of(eligibleHeader));
    setGrants(ownerId);
    TestBed.configureTestingModule({
      providers: [
        { provide: GlobalStore, useValue: { featureFlags: () => flags, userState: () => userState } },
        { provide: OpalFines, useValue: { getDefendantAccountHeadingData: getHeading } },
      ],
    });
    store = TestBed.inject(FinesAccountStore);
    service = TestBed.inject(FinesAccWriteOffEntryService);
    store.setAccountState(defendantState);
    store.setWriteOffHeading(eligibleHeading);
  });

  it('returns the permission decision for an eligible account', () => {
    setGrants(otherBusinessUnitId);
    expect(service.getDecision(accountId, permissionId)).toBe('denied');

    setGrants(otherBusinessUnitId, ownerId);
    expect(service.getDecision(accountId, permissionId)).toBe('allowed');

    userState!.business_unit_users[0].permissions = [{ permission_id: permissionId + 1, permission_name: 'Other' }];
    userState!.business_unit_users[1].permissions = [];
    expect(service.getDecision(accountId, permissionId)).toBe('unavailable');

    setGrants();
    expect(service.getDecision(accountId, permissionId)).toBe('unavailable');

    userState = undefined;
    expect(service.getDecision(accountId, permissionId)).toBe('unavailable');

    setGrants(ownerId);
    for (const unknownPermission of [undefined, 0, Number.NaN]) {
      expect(service.getDecision(accountId, unknownPermission)).toBe('unavailable');
    }
    expect(getHeading).not.toHaveBeenCalled();
  });

  it.each([
    ['flag off', { flag: false }],
    ['flag omitted', { flag: undefined }],
    ['heading unavailable during a read', { heading: null }],
    ['eligibility false', { heading: { allowWriteOffs: false } }],
    ['account mismatch', { id: otherAccountId }],
    ['missing owning business unit', { heading: { businessUnitId: null } }],
    ['missing account status', { heading: { statusCode: null } }],
    ['missing balance', { heading: { accountBalance: null } }],
    ['zero balance', { heading: { accountBalance: 0 } }],
    ['credit balance', { heading: { accountBalance: 1 } }],
  ] as const)('closes entry for a failing eligibility gate (%s)', (_, options) => {
    if ('flag' in options)
      flags = options.flag === undefined ? {} : { [RELEASE_1C_WRITE_OFF_FEATURE_FLAG]: options.flag };
    if ('heading' in options) store.setWriteOffHeading(options.heading && { ...eligibleHeading, ...options.heading });

    expect(service.getDecision('id' in options ? options.id : accountId, permissionId)).toBe('unavailable');
    expect(getHeading).not.toHaveBeenCalled();
  });

  it.each(['CS', 'WO', 'TA', 'TO'])('closes entry for the restricted status %s', (statusCode) => {
    store.setWriteOffHeading({ ...eligibleHeading, statusCode });
    expect(service.getDecision(accountId, permissionId)).toBe('unavailable');
  });

  it('only exempts TS from the status restriction', () => {
    store.setWriteOffHeading({ ...eligibleHeading, statusCode: 'TS' });
    expect(service.getDecision(accountId, permissionId)).toBe('allowed');

    setGrants(otherBusinessUnitId);
    expect(service.getDecision(accountId, permissionId)).toBe('denied');

    store.setWriteOffHeading({ ...eligibleHeading, statusCode: 'TS', accountBalance: 0 });
    expect(service.getDecision(accountId, permissionId)).toBe('unavailable');
  });

  it('reuses a completed matching heading on ordinary Write Off navigation', async () => {
    expect(await routeDecision()).toBe('allowed');
    expect(await routeDecision()).toBe('allowed');
    expect(getHeading).not.toHaveBeenCalled();
  });

  it.each([String(otherAccountId), undefined])('closes entry for a header identifying defendant %s', async (id) => {
    const header = { ...eligibleHeader, defendant_account_id: id } as IOpalFinesAccountDefendantDetailsHeader;
    service.setHeadingFromHeader(accountId, header);
    expect(store.writeOffHeading()).toBeNull();

    getHeading.mockReturnValue(of(header));
    expect(await firstValueFrom(service.refreshHeading(accountId))).toEqual(header);
    expect(service.getDecision(accountId, permissionId)).toBe('unavailable');
    expect(await routeDecision()).toBe('unavailable');
    expect(store.writeOffHeading()).toBeNull();
  });

  it('preserves the current defendant snapshot when another account supplies a resolved heading', () => {
    service.setHeadingFromHeader(otherAccountId, { ...eligibleHeader, allow_writeoffs: false });
    expect(store.writeOffHeading()).toEqual(eligibleHeading);
  });

  it('requires a fresh heading after a tab observes a conflicting version', async () => {
    store.compareVersion(defendantState.base_version);
    expect(await routeDecision()).toBe('allowed');
    expect(getHeading).not.toHaveBeenCalled();

    store.compareVersion('"8"');
    expect(service.getDecision(accountId, permissionId)).toBe('unavailable');
    expect(store.hasVersionMismatch()).toBe(true);
    const freshHeading = new Subject<IOpalFinesAccountDefendantDetailsHeader>();
    getHeading.mockReturnValueOnce(freshHeading);
    const decision = routeDecision();
    expect(getHeading).toHaveBeenCalledExactlyOnceWith(accountId, expect.any(HttpContext));
    freshHeading.next({ ...eligibleHeader, version: '"9"' });
    expect(await decision).toBe('allowed');
    expect(await routeDecision()).toBe('allowed');
    expect(getHeading).toHaveBeenCalledTimes(1);
    expect(store.base_version()).toBe(defendantState.base_version);
  });

  it.each([
    { version: '"7"', tabVersion: '"8"', decision: 'unavailable' },
    { version: '"8"', tabVersion: '"8"', decision: 'allowed' },
    { version: null, tabVersion: null, decision: 'unavailable' },
  ])(
    'keeps a pending Details response at version $version available for rendering after a tab mismatch',
    async ({ version, tabVersion, decision }) => {
      const pendingHeader = new Subject<IOpalFinesAccountDefendantDetailsHeader>();
      getHeading.mockReturnValueOnce(pendingHeader);
      const details = firstValueFrom(service.refreshHeading(accountId));
      store.compareVersion(tabVersion);
      expect(await routeDecision()).toBe('unavailable');
      const header = { ...eligibleHeader, version };
      pendingHeader.next(header);

      expect(await details).toEqual(header);
      expect(service.getDecision(accountId, permissionId)).toBe(decision);
    },
  );

  it.each(['Minor Creditor', 'Major Creditor', null])(
    'retires the snapshot and in-flight reads on switching to %s with the same ID',
    async (party_type) => {
      store.setAccountState({ ...defendantState, party_type });
      expect(store.writeOffHeading()).toBeNull();
      store.setWriteOffHeading(eligibleHeading);
      expect(service.getDecision(accountId, permissionId)).toBe('unavailable');
      expect(await routeDecision()).toBe('unavailable');
      expect(getHeading).not.toHaveBeenCalled();

      store.setAccountState(defendantState);
      const pendingHeader = new Subject<IOpalFinesAccountDefendantDetailsHeader>();
      getHeading.mockReturnValueOnce(pendingHeader);
      const decision = routeDecision();
      expect(pendingHeader.observed).toBe(true);
      store.setAccountState({ ...defendantState, party_type });
      expect(pendingHeader.observed).toBe(false);
      store.setAccountState(defendantState);
      pendingHeader.next(eligibleHeader);
      expect(await decision).toBe('unavailable');
      expect(store.writeOffHeading()).toBeNull();
    },
  );

  it('skips the route fallback without matching account context or the release flag', async () => {
    store.setWriteOffHeading(null);
    expect(await routeDecision(otherAccountId)).toBe('unavailable');

    expect(await firstValueFrom(service.getDecisionForRoute(accountId, undefined))).toBe('unavailable');

    flags = {};
    expect(await routeDecision()).toBe('unavailable');
    expect(getHeading).not.toHaveBeenCalled();
  });

  it('loads a missing heading on entry and reuses the result on subsequent steps', async () => {
    store.setWriteOffHeading(null);

    expect(await routeDecision()).toBe('allowed');
    expect(store.writeOffHeading()).toEqual(eligibleHeading);
    expect(await routeDecision()).toBe('allowed');
    expect(getHeading).toHaveBeenCalledExactlyOnceWith(accountId, expect.any(HttpContext));
  });

  it.each([false, undefined])('closes entry and reuses a header read with flag %s', async (allow_writeoffs) => {
    store.setWriteOffHeading(null);
    getHeading.mockReturnValue(of({ ...eligibleHeader, allow_writeoffs }));

    expect(await routeDecision()).toBe('unavailable');
    expect(store.writeOffHeading()?.allowWriteOffs).toBe(false);
    expect(await routeDecision()).toBe('unavailable');
    expect(getHeading).toHaveBeenCalledExactlyOnceWith(accountId, expect.any(HttpContext));
  });

  it('closes entry if the fallback heading read fails and can retry a later navigation', async () => {
    store.setWriteOffHeading(null);
    getHeading.mockReturnValueOnce(throwError(() => new Error('Heading unavailable')));

    expect(await routeDecision()).toBe('unavailable');
    expect(store.writeOffHeading()).toBeNull();
    expect(await routeDecision()).toBe('allowed');
  });

  it('closes route entry when the owning business unit in the header is blank', async () => {
    store.setWriteOffHeading(null);
    getHeading.mockReturnValue(
      of({
        ...eligibleHeader,
        business_unit_summary: { ...eligibleHeader.business_unit_summary, business_unit_id: ' ' },
      }),
    );

    expect(await routeDecision()).toBe('unavailable');
    expect(store.writeOffHeading()?.businessUnitId).toBeNull();
  });

  it('closes route entry when the header lacks status and balance summaries', async () => {
    const incompleteHeader: Partial<IOpalFinesAccountDefendantDetailsHeader> = { ...eligibleHeader };
    delete incompleteHeader.account_status_reference;
    delete incompleteHeader.payment_state_summary;
    getHeading.mockReturnValue(of(incompleteHeader as IOpalFinesAccountDefendantDetailsHeader));
    store.setWriteOffHeading(null);

    expect(await routeDecision()).toBe('unavailable');
    expect(store.writeOffHeading()).toEqual({ ...eligibleHeading, statusCode: null, accountBalance: null });
  });

  it('closes route entry when the heading read completes without a result', async () => {
    store.setWriteOffHeading(null);
    getHeading.mockReturnValue(EMPTY);

    expect(await routeDecision()).toBe('unavailable');
    expect(store.writeOffHeading()).toBeNull();
  });

  it('skips an Account Details refresh for an inactive account', () => {
    const onHeading = vi.fn();

    service.refreshHeading(otherAccountId).subscribe(onHeading);

    expect(onHeading).not.toHaveBeenCalled();
    expect(getHeading).not.toHaveBeenCalled();
    expect(store.writeOffHeading()).toEqual(eligibleHeading);
  });

  it('preserves the heading error for an active Account Details refresh', () => {
    const error = new Error('Heading unavailable');
    getHeading.mockReturnValue(throwError(() => error));
    const onError = vi.fn();

    service.refreshHeading(accountId).subscribe({ error: onError });

    expect(onError).toHaveBeenCalledExactlyOnceWith(error);
    expect(store.writeOffHeading()).toBeNull();
  });

  it('allows route fallback after the pending Details refresh is cancelled', async () => {
    const pendingHeader = new Subject<IOpalFinesAccountDefendantDetailsHeader>();
    getHeading.mockReturnValueOnce(pendingHeader);
    const refresh = service.refreshHeading(accountId).subscribe();

    expect(await routeDecision()).toBe('unavailable');
    expect(getHeading).toHaveBeenCalledExactlyOnceWith(accountId);

    refresh.unsubscribe();

    expect(await routeDecision()).toBe('allowed');
    expect(getHeading).toHaveBeenNthCalledWith(2, accountId, expect.any(HttpContext));
  });

  it('drops the error for a superseded Account Details refresh', () => {
    const olderHeader = new Subject<IOpalFinesAccountDefendantDetailsHeader>();
    getHeading.mockReturnValueOnce(olderHeader);
    const observer = { next: vi.fn(), error: vi.fn(), complete: vi.fn() };

    service.refreshHeading(accountId).subscribe(observer);
    service.refreshHeading(accountId).subscribe();
    olderHeader.error(new Error('Superseded heading unavailable'));

    expect(observer.next).not.toHaveBeenCalled();
    expect(observer.error).not.toHaveBeenCalled();
    expect(observer.complete).toHaveBeenCalledOnce();
    expect(store.writeOffHeading()).toEqual(eligibleHeading);
  });

  it('ignores a route heading superseded by another read', async () => {
    store.setWriteOffHeading(null);
    const olderHeader = new Subject<IOpalFinesAccountDefendantDetailsHeader>();
    getHeading.mockReturnValueOnce(olderHeader);

    const olderDecision = routeDecision();
    expect(store.writeOffHeading()).toBeNull();
    expect(await routeDecision()).toBe('allowed');
    olderHeader.next({ ...eligibleHeader, allow_writeoffs: false });
    olderHeader.complete();

    expect(await olderDecision).toBe('unavailable');
    expect(store.writeOffHeading()).toEqual(eligibleHeading);
  });

  it('ignores an old route heading when the account changes from A to B and back to A', async () => {
    store.setWriteOffHeading(null);
    const oldHeader = new Subject<IOpalFinesAccountDefendantDetailsHeader>();
    getHeading.mockReturnValueOnce(oldHeader);

    const oldDecision = routeDecision();
    expect(getHeading).toHaveBeenCalledExactlyOnceWith(accountId, expect.any(HttpContext));

    store.setAccountState({ ...defendantState, account_id: otherAccountId });
    store.setAccountState(defendantState);
    oldHeader.next(eligibleHeader);
    oldHeader.complete();

    expect(await oldDecision).toBe('unavailable');
    expect(store.writeOffHeading()).toBeNull();
  });
});

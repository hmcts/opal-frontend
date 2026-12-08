import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { FINES_PERMISSIONS } from '@constants/fines-permissions.constant';
import { LaunchDarklyService } from '@hmcts/opal-frontend-common/services/launch-darkly-service';
import { OPAL_USER_STATE_MOCK } from '@hmcts/opal-frontend-common/services/opal-user-service/mocks';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { Observable, of, Subject, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RELEASE_1C_WRITE_OFF_FEATURE_FLAG } from '../../constants/release-feature-flags.constant';
import { FINES_ACCOUNT_STATE } from '../constants/fines-acc-state.constant';
import { IOpalFinesAccountDefendantDetailsHeader } from '../fines-acc-defendant-details/interfaces/fines-acc-defendant-details-header.interface';
import { FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK } from '../fines-acc-defendant-details/mocks/fines-acc-defendant-details-header.mock';
import { FinesAccountStore } from '../stores/fines-acc.store';
import { FINES_ACC_WRITE_OFF_ROUTING_PATHS } from './constants/fines-acc-write-off-routing-paths.constant';
import { routing } from './fines-acc.routes';

@Component({ template: '' })
class RouteDestinationStub {}

describe('Select Write Off Type route', () => {
  const accountId = 77;
  const otherAccountId = 88;
  const owningBusinessUnitId = 11;
  const otherBusinessUnitId = 12;
  const originalPermission = Object.getOwnPropertyDescriptor(FINES_PERMISSIONS, 'write-off');
  const fixturePermissionId = FINES_PERMISSIONS['manage-alternate-payment-references'];
  const { root, selectType, selectImpositions, amount, denied } = FINES_ACC_WRITE_OFF_ROUTING_PATHS;
  const detailsUrl = `/fines/account/defendant/${accountId}/details`;
  const impositionsUrl = `${detailsUrl}#impositions`;
  const selectTypeUrl = `/fines/account/defendant/${accountId}/write-off/select/type`;
  const deniedUrl = `/fines/account/defendant/${accountId}/write-off/denied`;
  const accountHeading: IOpalFinesAccountDefendantDetailsHeader = {
    ...FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK,
    defendant_account_id: String(accountId),
    account_number: 'TEST-77',
    allow_writeoffs: true,
    version: '"6"',
    account_status_reference: { account_status_code: 'A', account_status_display_name: 'Active' },
    business_unit_summary: {
      ...FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK.business_unit_summary,
      business_unit_id: String(owningBusinessUnitId),
    },
    payment_state_summary: {
      ...FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK.payment_state_summary,
      account_balance: -15,
    },
  };
  const defendantRoute = routing.find(({ path }) => path === 'defendant/:accountId');
  const journeyRoutes = defendantRoute?.children?.find(({ path }) => path === '')?.children ?? [];
  const writeOffRoutes = journeyRoutes.filter(({ path }) => path === `${root}/${selectType}`);
  const getDefendantAccountHeadingData =
    vi.fn<(accountId: number | string) => Observable<IOpalFinesAccountDefendantDetailsHeader>>();

  function setWriteOffGrants(...businessUnitIds: number[]): void {
    TestBed.inject(GlobalStore).setUserState({
      ...OPAL_USER_STATE_MOCK,
      business_unit_users: businessUnitIds.map((id) => ({
        business_unit_id: id,
        business_unit_user_id: String(id),
        permissions: [{ permission_id: fixturePermissionId, permission_name: 'Write Off' }],
      })),
    });
  }

  function setActiveAccount(
    activeAccountId: number | null,
    writeOffHeading?: IOpalFinesAccountDefendantDetailsHeader,
  ): void {
    const store = TestBed.inject(FinesAccountStore);
    store.setAccountState(
      {
        ...FINES_ACCOUNT_STATE,
        account_id: activeAccountId,
        account_number: 'TEST-77',
        party_name: 'Example defendant',
        base_version: accountHeading.version,
      },
      writeOffHeading ?? { ...accountHeading, defendant_account_id: String(activeAccountId) },
    );
    if (!writeOffHeading) {
      store.clearWriteOffHeading();
    }
  }

  beforeEach(() => {
    FINES_PERMISSIONS['write-off'] = fixturePermissionId;
    getDefendantAccountHeadingData.mockReset().mockReturnValue(of(accountHeading));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          {
            path: 'fines/account/defendant/:accountId',
            children: [
              { path: 'details', component: RouteDestinationStub },
              { path: `${root}/${denied}`, component: RouteDestinationStub },
              { path: `${root}/${selectImpositions}`, component: RouteDestinationStub },
              { path: `${root}/${amount}`, component: RouteDestinationStub },
              { path: '', children: writeOffRoutes },
            ],
          },
          { path: 'access-denied', component: RouteDestinationStub },
        ]),
        { provide: LaunchDarklyService, useValue: {} },
        { provide: OpalFines, useValue: { getDefendantAccountHeadingData } },
      ],
    });
    TestBed.inject(GlobalStore).setFeatureFlags({ [RELEASE_1C_WRITE_OFF_FEATURE_FLAG]: true });
    setActiveAccount(accountId);
    setWriteOffGrants(owningBusinessUnitId);
  });

  afterEach(() => {
    if (originalPermission) {
      Object.defineProperty(FINES_PERMISSIONS, 'write-off', originalPermission);
    } else {
      delete FINES_PERMISSIONS['write-off'];
    }
  });

  it('renders the guarded page and identifies it in the browser title for an eligible owning-unit grant', async () => {
    const harness = await RouterTestingHarness.create(selectTypeUrl);

    expect(TestBed.inject(Router).url).toBe(selectTypeUrl);
    expect(harness.routeNativeElement?.tagName).toBe('APP-FINES-ACC-WRITE-OFF-SELECT-TYPE');
    expect(harness.routeNativeElement?.textContent).toContain('TEST-77 - Ms Anna GRAHAM');
    expect(TestBed.inject(Title).getTitle()).toBe('OPAL - Select Write Off Type');
    expect(getDefendantAccountHeadingData).toHaveBeenCalledExactlyOnceWith(accountId);
  });

  it('reuses matching heading evidence and checks the current User State grant', async () => {
    setActiveAccount(accountId, accountHeading);
    setWriteOffGrants(otherBusinessUnitId);

    await RouterTestingHarness.create(selectTypeUrl);

    expect(TestBed.inject(Router).url).toBe(deniedUrl);
    expect(getDefendantAccountHeadingData).not.toHaveBeenCalled();
  });

  it('reloads invalidated heading evidence and applies the latest eligibility', async () => {
    setActiveAccount(accountId, accountHeading);
    TestBed.inject(FinesAccountStore).compareVersion('"7"');
    getDefendantAccountHeadingData.mockReturnValue(of({ ...accountHeading, allow_writeoffs: false }));

    await RouterTestingHarness.create(selectTypeUrl);

    expect(TestBed.inject(Router).url).toBe(impositionsUrl);
    expect(getDefendantAccountHeadingData).toHaveBeenCalledExactlyOnceWith(accountId);
  });

  it.each([null, otherAccountId])(
    'returns to the URL account details without loading write-off eligibility when the active account is %s',
    async (activeAccountId) => {
      setActiveAccount(activeAccountId);

      await RouterTestingHarness.create(selectTypeUrl);

      expect(TestBed.inject(Router).url).toBe(detailsUrl);
      expect(getDefendantAccountHeadingData).not.toHaveBeenCalled();
    },
  );

  it('uses the standard release feature flag redirect without loading eligibility', async () => {
    TestBed.inject(GlobalStore).setFeatureFlags({ [RELEASE_1C_WRITE_OFF_FEATURE_FLAG]: false });

    await RouterTestingHarness.create(selectTypeUrl);

    expect(TestBed.inject(Router).url).toBe('/access-denied');
    expect(getDefendantAccountHeadingData).not.toHaveBeenCalled();
  });

  it('redirects a creditor context with the same numeric ID to defendant Account Details', async () => {
    const store = TestBed.inject(FinesAccountStore);
    store.setWriteOffType('partial');
    store.setAccountState({ ...store.getAccountState(), party_type: 'Minor Creditor', party_name: 'Example creditor' });

    await RouterTestingHarness.create(selectTypeUrl);

    expect(TestBed.inject(Router).url).toBe(detailsUrl);
    expect(getDefendantAccountHeadingData).not.toHaveBeenCalled();
    expect(store.writeOffType()).toBeNull();
  });

  it('opens Write Off Denied for a grant in another business unit only', async () => {
    setWriteOffGrants(otherBusinessUnitId);

    await RouterTestingHarness.create(selectTypeUrl);

    expect(TestBed.inject(Router).url).toBe(deniedUrl);
  });

  it('returns to same-account Impositions when no business-unit grant exists', async () => {
    setWriteOffGrants();

    await RouterTestingHarness.create(selectTypeUrl);

    expect(TestBed.inject(Router).url).toBe(impositionsUrl);
  });

  it('returns to same-account Impositions while the production permission has no confirmed catalogue ID', async () => {
    delete FINES_PERMISSIONS['write-off'];

    await RouterTestingHarness.create(selectTypeUrl);

    expect(TestBed.inject(Router).url).toBe(impositionsUrl);
  });

  it.each([
    { reason: 'false eligibility', heading: { ...accountHeading, allow_writeoffs: false } },
    { reason: 'omitted eligibility', heading: { ...accountHeading, allow_writeoffs: undefined } },
    { reason: 'a heading for another account', heading: { ...accountHeading, defendant_account_id: '88' } },
  ])('returns to same-account Impositions for $reason', async ({ heading }) => {
    getDefendantAccountHeadingData.mockReturnValue(of(heading));

    await RouterTestingHarness.create(selectTypeUrl);

    expect(TestBed.inject(Router).url).toBe(impositionsUrl);
  });

  it('returns to same-account Impositions when the heading read fails', async () => {
    getDefendantAccountHeadingData.mockReturnValue(throwError(() => new Error('Heading unavailable')));

    await RouterTestingHarness.create(selectTypeUrl);

    expect(TestBed.inject(Router).url).toBe(impositionsUrl);
  });

  it('does not open the type page if the account changes during the eligibility read', async () => {
    const heading = new Subject<IOpalFinesAccountDefendantDetailsHeader>();
    getDefendantAccountHeadingData.mockReturnValue(heading);
    const harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl(selectTypeUrl);
    await vi.waitFor(() => expect(getDefendantAccountHeadingData).toHaveBeenCalledExactlyOnceWith(accountId));

    setActiveAccount(otherAccountId);
    heading.next(accountHeading);
    heading.complete();
    await navigation;

    expect(TestBed.inject(Router).url).toBe(detailsUrl);
  });

  it.each([
    { type: 'full', destination: 'amount/full' },
    { type: 'partial', destination: 'select/impositions' },
  ])('opens $destination for $type and restores the choice on Back', async ({ type, destination }) => {
    setActiveAccount(accountId, accountHeading);
    const harness = await RouterTestingHarness.create(selectTypeUrl);
    const router = TestBed.inject(Router);
    const radioSelector = `input[type="radio"][value="${type}"]`;

    harness.routeNativeElement!.querySelector<HTMLInputElement>(radioSelector)!.click();
    harness.routeNativeElement!.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await vi.waitFor(() => expect(router.url).toBe(`/fines/account/defendant/${accountId}/write-off/${destination}`));

    await harness.navigateByUrl(selectTypeUrl);

    expect(harness.routeNativeElement!.querySelector<HTMLInputElement>(radioSelector)?.checked).toBe(true);
    expect(getDefendantAccountHeadingData).not.toHaveBeenCalled();
  });

  it('clears the choice when Cancel returns to same-account Impositions', async () => {
    const store = TestBed.inject(FinesAccountStore);
    store.setWriteOffType('full');
    const harness = await RouterTestingHarness.create(selectTypeUrl);
    const router = TestBed.inject(Router);

    harness.routeNativeElement!.querySelector('a')!.click();
    await vi.waitFor(() => expect(router.url).toBe(impositionsUrl));

    expect(store.writeOffType()).toBeNull();
  });

  it('does not continue or save a choice after the active account changes', async () => {
    const harness = await RouterTestingHarness.create(selectTypeUrl);
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate');
    harness.routeNativeElement!.querySelector<HTMLInputElement>('input[value="full"]')!.click();
    setActiveAccount(otherAccountId);

    harness.routeNativeElement!.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await harness.fixture.whenStable();

    expect(navigate).not.toHaveBeenCalled();
    expect(TestBed.inject(FinesAccountStore).writeOffType()).toBeNull();
  });

  it('keeps the choice through same-account refresh and drops it when the account changes', () => {
    const store = TestBed.inject(FinesAccountStore);
    store.setWriteOffType('partial');

    setActiveAccount(accountId);
    expect(store.writeOffType()).toBe('partial');

    setActiveAccount(otherAccountId);
    expect(store.writeOffType()).toBeNull();
  });
});

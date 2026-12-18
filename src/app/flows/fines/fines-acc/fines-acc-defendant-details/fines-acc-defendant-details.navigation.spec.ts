import { Location } from '@angular/common';
import { FetchBackend, HttpBackend, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideLocationMocks } from '@angular/common/testing';
import { Component, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { NavigationEnd, NavigationSkipped, provideRouter, Router, withRouterConfig } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { FINES_PERMISSIONS } from '@constants/fines-permissions.constant';
import { AuthService } from '@hmcts/opal-frontend-common/services/auth-service';
import { LaunchDarklyService } from '@hmcts/opal-frontend-common/services/launch-darkly-service';
import { OPAL_USER_STATE_MOCK } from '@hmcts/opal-frontend-common/services/opal-user-service/mocks';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { OPAL_FINES_PATHS } from '@services/fines/opal-fines-service/constants/opal-fines-paths.constant';
import { OPAL_FINES_ACCOUNT_DEFENDANT_AT_A_GLANCE_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-account-defendant-at-a-glance.mock';
import { OPAL_FINES_ACCOUNT_DEFENDANT_ACCOUNT_PARTY_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-account-defendant-account-party.mock';
import { OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-account-defendant-details-impositions.mock';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { filter, firstValueFrom, of, Subject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RELEASE_1C_WRITE_OFF_FEATURE_FLAG } from '../../constants/release-feature-flags.constant';
import { FINES_ACC_DEFENDANT_ROUTING_PATHS } from '../routing/constants/fines-acc-defendant-routing-paths.constant';
import { FINES_ACC_WRITE_OFF_ROUTING_PATHS } from '../routing/constants/fines-acc-write-off-routing-paths.constant';
import { routing } from '../routing/fines-acc.routes';
import { finesAccStateGuard } from '../routing/guards/fines-acc-state-guard/fines-acc-state.guard';
import { defendantAccountHeadingResolver } from '../routing/resolvers/defendant-account-heading.resolver';
import { FinesAccountStore } from '../stores/fines-acc.store';
import { FinesAccDefendantDetailsComponent } from './fines-acc-defendant-details.component';
import { IOpalFinesAccountDefendantDetailsHeader } from './interfaces/fines-acc-defendant-details-header.interface';
import { FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK } from './mocks/fines-acc-defendant-details-header.mock';

@Component({ template: '' })
class WriteOffTestRouteComponent {}

describe('Defendant Account Details navigation', () => {
  const detailsUrl = '/fines/account/defendant';
  const accountsUrl = OPAL_FINES_PATHS.defendantAccounts;
  const userStateWriteOffPermissionId = 29;
  const { root: writeOffRoot, selectType, denied, selectImpositions, amount } = FINES_ACC_WRITE_OFF_ROUTING_PATHS;
  const defendantRoute = routing.find((route) => route.path === `${FINES_ACC_DEFENDANT_ROUTING_PATHS.root}/:accountId`);
  const defendantDetailsRoutes =
    defendantRoute?.children?.filter((route) => route.path === FINES_ACC_DEFENDANT_ROUTING_PATHS.children.details) ??
    [];
  const defendantJourneyGroup = defendantRoute?.children?.find((route) => route.path === '');
  const writeOffEntryPaths = [`${writeOffRoot}/${selectType}`, `${writeOffRoot}/${denied}`];
  const writeOffEntryRoutes =
    defendantJourneyGroup?.children?.filter((route) => route.path && writeOffEntryPaths.includes(route.path)) ?? [];
  const firstHeading: IOpalFinesAccountDefendantDetailsHeader = {
    ...FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK,
    defendant_account_id: '123',
    account_number: '123A',
    allow_writeoffs: true,
    payment_state_summary: { ...FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK.payment_state_summary, account_balance: -15 },
    version: '"6"',
  };
  const secondHeading: IOpalFinesAccountDefendantDetailsHeader = {
    ...firstHeading,
    defendant_account_id: '124',
    account_number: '124B',
    defendant_account_party_id: '125',
    allow_writeoffs: false,
    version: '"8"',
  };
  const laterAccountTabs = [
    {
      fragment: 'impositions',
      endpoint: 'impositions',
      body: OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK,
    },
    {
      fragment: 'defendant',
      endpoint: `${OPAL_FINES_PATHS.defendantAccountParties}/${secondHeading.defendant_account_party_id}`,
      body: OPAL_FINES_ACCOUNT_DEFENDANT_ACCOUNT_PARTY_MOCK,
    },
  ];

  function setWriteOffGrants(businessUnitIds: number[], permissionId = userStateWriteOffPermissionId): void {
    TestBed.inject(GlobalStore).setUserState({
      ...OPAL_USER_STATE_MOCK,
      business_unit_users: businessUnitIds.map((id) => ({
        business_unit_id: id,
        business_unit_user_id: String(id),
        permissions: [{ permission_id: permissionId, permission_name: 'Write Off' }],
      })),
    });
  }

  function userStateWithWriteOffGrant(businessUnitId: number) {
    return {
      ...OPAL_USER_STATE_MOCK,
      status: 'active',
      domains: {
        fines: {
          business_unit_users: [
            {
              business_unit_id: businessUnitId,
              permissions: [
                { permission_id: FINES_PERMISSIONS['search-and-view-accounts'] },
                { permission_id: userStateWriteOffPermissionId },
              ],
            },
          ],
        },
      },
    };
  }

  function writeOffButton(harness: RouterTestingHarness): HTMLButtonElement | null {
    return harness.routeNativeElement?.querySelector<HTMLButtonElement>('#impositions-action-0') ?? null;
  }

  function refreshWarning(harness: RouterTestingHarness): HTMLElement | null {
    return harness.routeNativeElement?.querySelector<HTMLElement>('#defendant-banners-warning') ?? null;
  }

  function refreshLink(harness: RouterTestingHarness): HTMLAnchorElement | null {
    return refreshWarning(harness)?.querySelector('a') ?? null;
  }

  function flushImpositions(http: HttpTestingController, id: number, version: string | null): void {
    http
      .expectOne({ method: 'GET', url: `${accountsUrl}/${id}/impositions` })
      .flush(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK, {
        headers: version === null ? {} : { ETag: version },
      });
  }

  async function flushWriteOffHeading(http: HttpTestingController): Promise<void> {
    const request = await vi.waitFor(() => http.expectOne({ method: 'GET', url: `${accountsUrl}/123/header-summary` }));
    request.flush(firstHeading, { headers: { ETag: firstHeading.version! } });
  }

  async function showImpositions(
    harness: RouterTestingHarness,
    http: HttpTestingController,
    heading: IOpalFinesAccountDefendantDetailsHeader = firstHeading,
  ): Promise<FinesAccDefendantDetailsComponent> {
    const navigation = harness.navigateByUrl(
      `${detailsUrl}/123/details#impositions`,
      FinesAccDefendantDetailsComponent,
    );
    const request = await vi.waitFor(() => http.expectOne(`${accountsUrl}/123/header-summary`));
    request.flush(heading, { headers: { ETag: '"6"' } });
    const component = await navigation;
    flushImpositions(http, 123, '"6"');
    harness.detectChanges();
    return component;
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [
        provideLocationMocks(),
        provideRouter(
          [
            {
              path: 'fines/account/defendant/:accountId',
              children: [
                ...defendantDetailsRoutes,
                ...writeOffEntryRoutes,
                ...[selectImpositions, amount].map((path) => ({
                  path: `${writeOffRoot}/${path}`,
                  component: WriteOffTestRouteComponent,
                  canActivate: [finesAccStateGuard],
                })),
              ],
            },
            { path: 'access-denied', component: WriteOffTestRouteComponent },
          ],
          withRouterConfig({ canceledNavigationResolution: 'computed' }),
        ),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { checkAuthenticated: () => of(true) } },
        { provide: LaunchDarklyService, useValue: {} },
      ],
    }).compileComponents();
    TestBed.inject(GlobalStore).setFeatureFlags({ [RELEASE_1C_WRITE_OFF_FEATURE_FLAG]: true });
    setWriteOffGrants([Number(firstHeading.business_unit_summary.business_unit_id)]);
  });

  it('keeps Write off hidden when User State supplies permission 28 instead of the Write Off grant', async () => {
    setWriteOffGrants([Number(firstHeading.business_unit_summary.business_unit_id)], 28);
    const http = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create();

    await showImpositions(harness, http);

    expect(writeOffButton(harness)).toBeNull();
    http.verify();
  });

  it('reuses the completed Impositions GET from Write off through selection and partial amount entry', async () => {
    const router = TestBed.inject(Router);
    const http = TestBed.inject(HttpTestingController);
    const defendantRoute = routing.find(({ path }) => path === 'defendant/:accountId');
    const writeOffRoutes = defendantRoute?.children
      ?.find(({ path }) => path === '')
      ?.children?.filter(({ path }) => path?.startsWith(`${writeOffRoot}/`))
      .map((route) =>
        route.providers
          ? {
              ...route,
              providers: [
                ...route.providers,
                { provide: FetchBackend, useFactory: () => inject(HttpBackend, { skipSelf: true }) },
              ],
            }
          : route,
      );
    router.resetConfig([
      {
        path: 'fines/account/defendant/:accountId',
        children: [
          {
            path: 'details',
            component: FinesAccDefendantDetailsComponent,
            resolve: { defendantAccountHeadingData: defendantAccountHeadingResolver },
          },
          { path: '', children: writeOffRoutes },
        ],
      },
    ]);
    const harness = await RouterTestingHarness.create();
    await showImpositions(harness, http);
    const entered = firstValueFrom(router.events.pipe(filter((event) => event instanceof NavigationEnd)));
    writeOffButton(harness)!.click();
    await flushWriteOffHeading(http);
    await entered;
    expect(router.url).toContain(selectType);
    harness.detectChanges();
    harness.routeNativeElement!.querySelector<HTMLInputElement>('input[value="partial"]')!.click();
    harness.routeNativeElement!.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await vi.waitFor(() => expect(router.url).toContain(selectImpositions));
    harness.detectChanges();

    const source = OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK.impositions;
    const firstRow = source[0];
    const rowId = `#write-off-imposition-${firstRow.imposition_id}`;
    expect(harness.routeNativeElement?.querySelectorAll('tbody tr')).toHaveLength(25);
    expect(harness.routeNativeElement?.querySelector(`#write-off-imposition-${source[1].imposition_id}`)).toBeNull();
    harness.routeNativeElement!.querySelector<HTMLInputElement>(rowId)!.click();
    harness.routeNativeElement!.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    const amountUrl = `${detailsUrl}/123/${writeOffRoot}/amount/partial`;
    await flushWriteOffHeading(http);
    await vi.waitFor(() => expect(router.url).toBe(amountUrl));
    harness.detectChanges();
    const catalogue = await vi.waitFor(() =>
      http.expectOne(`${OPAL_FINES_PATHS.writeOffCodes}?category=ADMIN,JUDICIAL`),
    );
    catalogue.flush({ write_off_codes: [] });
    expect(TestBed.inject(FinesAccountStore).writeOffSelection()).toEqual({
      impositionIds: [firstRow.imposition_id],
      rows: [firstRow],
      version: '"6"',
    });

    harness.detectChanges();
    harness.routeNativeElement!.querySelector<HTMLAnchorElement>('.govuk-back-link')!.click();
    await vi.waitFor(() => expect(router.url).toContain(selectImpositions));
    harness.detectChanges();
    expect(harness.routeNativeElement!.querySelector<HTMLInputElement>(rowId)?.checked).toBe(true);
    http.expectNone(`${accountsUrl}/123/impositions`);
    http.verify();
  });

  it.each([
    { grant: 'in the owning business unit', useOwningBusinessUnit: true, showDenied: false },
    { grant: 'only in another business unit', useOwningBusinessUnit: false, showDenied: true },
  ])('checks the refreshed Write Off grant $grant before opening the denial page', async (scenario) => {
    const router = TestBed.inject(Router);
    const http = TestBed.inject(HttpTestingController);
    TestBed.inject(GlobalStore).setUserStateDomain('fines');
    router.resetConfig([{ path: 'fines/account', children: routing }]);

    const headingRequest = vi
      .spyOn(TestBed.inject(OpalFines), 'getDefendantAccountHeadingData')
      .mockReturnValue(of(firstHeading));
    const owningBusinessUnitId = Number(firstHeading.business_unit_summary.business_unit_id);
    const otherBusinessUnitId = owningBusinessUnitId + 1;
    const impositionsUrl = `${detailsUrl}/123/details#impositions`;
    const deniedUrl = `${detailsUrl}/123/${writeOffRoot}/${denied}`;
    const harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl(impositionsUrl, FinesAccDefendantDetailsComponent);
    const initialUserState = await vi.waitFor(() => http.expectOne({ method: 'GET', url: '/api/user-state' }));
    initialUserState.flush(userStateWithWriteOffGrant(otherBusinessUnitId), {
      headers: { 'X-OPAL-User-State-Cache-TTL-Ms': '0' },
    });
    await navigation;
    flushImpositions(http, 123, firstHeading.version);
    harness.detectChanges();

    const button = writeOffButton(harness);
    expect(button?.textContent?.trim()).toBe('Write off');
    const navigationFinished = firstValueFrom(
      router.events.pipe(filter((event) => event instanceof NavigationEnd || event instanceof NavigationSkipped)),
    );
    button?.click();
    const refreshedUserState = await vi.waitFor(() => http.expectOne({ method: 'GET', url: '/api/user-state' }));
    refreshedUserState.flush(
      userStateWithWriteOffGrant(scenario.useOwningBusinessUnit ? owningBusinessUnitId : otherBusinessUnitId),
    );
    await navigationFinished;
    harness.detectChanges();

    expect(router.url).toBe(scenario.showDenied ? deniedUrl : impositionsUrl);
    expect(harness.routeNativeElement?.matches('app-fines-acc-write-off-denied') ?? false).toBe(scenario.showDenied);
    expect(headingRequest).toHaveBeenNthCalledWith(2, 123);
    http.verify();
  });

  it('shows the existing Refresh warning and keeps the Account details title when the denial check finds a newer heading', async () => {
    const router = TestBed.inject(Router);
    const title = TestBed.inject(Title);
    const http = TestBed.inject(HttpTestingController);
    const store = TestBed.inject(FinesAccountStore);
    TestBed.inject(GlobalStore).setUserStateDomain('fines');
    router.resetConfig([{ path: 'fines/account', children: routing }]);

    const harness = await RouterTestingHarness.create();
    const initialNavigation = showImpositions(harness, http);
    const otherBusinessUnitId = Number(firstHeading.business_unit_summary.business_unit_id) + 1;
    const userState = await vi.waitFor(() => http.expectOne({ method: 'GET', url: '/api/user-state' }));
    userState.flush(userStateWithWriteOffGrant(otherBusinessUnitId));
    const component = await initialNavigation;
    expect(title.getTitle()).toBe('OPAL - Account details');
    const button = writeOffButton(harness);
    expect(button?.textContent?.trim()).toBe('Write off');
    expect(refreshWarning(harness)).toBeNull();

    const headingUrl = `${accountsUrl}/123/header-summary`;
    const updatedVersion = '"7"';
    const paidHeading = {
      ...firstHeading,
      payment_state_summary: { ...firstHeading.payment_state_summary, account_balance: 0 },
    };
    const titleChanges = vi.spyOn(title, 'setTitle');
    const navigationFinished = firstValueFrom(
      router.events.pipe(filter((event) => event instanceof NavigationEnd || event instanceof NavigationSkipped)),
    );
    button?.click();
    const denialHeading = await vi.waitFor(() => http.expectOne({ method: 'GET', url: headingUrl }));
    denialHeading.flush(paidHeading, { headers: { ETag: updatedVersion } });
    await navigationFinished;
    harness.detectChanges();

    expect({
      url: router.url,
      title: title.getTitle(),
      hasMismatch: store.hasVersionMismatch(),
      writeOffVisible: !!writeOffButton(harness),
    }).toEqual({
      url: `${detailsUrl}/123/details#impositions`,
      title: 'OPAL - Account details',
      hasMismatch: true,
      writeOffVisible: false,
    });
    expect(titleChanges).not.toHaveBeenCalledWith('OPAL - You cannot write off this account');
    expect(refreshWarning(harness)?.textContent).toContain('Some information on this page may be out of date.');
    const refresh = refreshLink(harness);
    expect(refresh?.textContent?.trim()).toBe('Refresh');

    refresh?.click();
    http.expectOne({ method: 'GET', url: headingUrl }).flush(paidHeading, { headers: { ETag: updatedVersion } });
    harness.detectChanges();
    flushImpositions(http, 123, updatedVersion);
    harness.detectChanges();

    expect(component.accountData.payment_state_summary.account_balance).toBe(0);
    expect(store.base_version()).toBe(updatedVersion);
    expect(refreshWarning(harness)).toBeNull();
    expect(writeOffButton(harness)).toBeNull();
    http.verify();
  });

  it('renders the resolved Details heading and its ETag while closing entry for a mismatched defendant ID', async () => {
    const store = TestBed.inject(FinesAccountStore);
    const http = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl(
      `${detailsUrl}/123/details#impositions`,
      FinesAccDefendantDetailsComponent,
    );
    const headingRequest = await vi.waitFor(() => http.expectOne(`${accountsUrl}/123/header-summary`));
    headingRequest.flush({ ...secondHeading, allow_writeoffs: true }, { headers: { ETag: '"11"' } });
    const component = await navigation;
    flushImpositions(http, 123, '"11"');
    harness.detectChanges();

    expect(component.accountId).toBe(123);
    expect(component.accountData.account_number).toBe(secondHeading.account_number);
    expect(component.accountData.version).toBe('"11"');
    expect(store.base_version()).toBe('"11"');
    expect(writeOffButton(harness)).toBeNull();
    http.verify();
  });

  it.each([false, undefined])('hides Write off when the resolved heading flag is %s', async (allow_writeoffs) => {
    const http = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create();

    await showImpositions(harness, http, { ...firstHeading, allow_writeoffs });

    expect(writeOffButton(harness)).toBeNull();
    http.verify();
  });

  it.each([false, undefined])('keeps Write off hidden when the release flag is %s', async (flag) => {
    TestBed.inject(GlobalStore).setFeatureFlags(
      flag === undefined ? {} : { [RELEASE_1C_WRITE_OFF_FEATURE_FLAG]: flag },
    );
    const http = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create();

    await showImpositions(harness, http);

    expect(writeOffButton(harness)).toBeNull();
    http.verify();
  });

  it('keeps Write off hidden when User State has no Write Off grant', async () => {
    setWriteOffGrants([]);
    const http = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create();

    await showImpositions(harness, http);

    expect(writeOffButton(harness)).toBeNull();
    http.verify();
  });

  it.each([
    {
      grant: 'owning business unit',
      target: selectType,
      title: 'Select Write Off Type',
      heading: 'What type of write-off do you want to do?',
    },
    {
      grant: 'other business unit only',
      target: denied,
      title: 'You cannot write off this account',
      heading: 'You cannot write off this account',
    },
  ])('opens $target from Impositions with a $grant grant', async ({ target, title, heading }) => {
    if (target === denied) setWriteOffGrants([Number(firstHeading.business_unit_summary.business_unit_id) + 1]);
    const router = TestBed.inject(Router);
    const http = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create();
    await showImpositions(harness, http);
    const accountStore = TestBed.inject(FinesAccountStore);
    accountStore.setWriteOffType('partial');

    const button = writeOffButton(harness);
    expect(button?.textContent?.trim()).toBe('Write off');
    const entered = firstValueFrom(router.events.pipe(filter((event) => event instanceof NavigationEnd)));
    button?.click();

    await flushWriteOffHeading(http);
    await entered;
    expect(router.url).toBe(`${detailsUrl}/123/${writeOffRoot}/${target}`);
    harness.detectChanges();
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toContain(heading);
    expect(TestBed.inject(Title).getTitle()).toBe(`OPAL - ${title}`);
    if (target === denied) {
      expect(harness.routeNativeElement?.querySelector('a')?.getAttribute('href')).toBe(
        `${detailsUrl}/123/details#impositions`,
      );
    }
    expect(accountStore.writeOffType()).toBe(target === selectType ? null : 'partial');
    http.verify();
  });

  it('uses the latest decision when the rendered Write off button is activated', async () => {
    const router = TestBed.inject(Router);
    const http = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create();
    await showImpositions(harness, http);
    const button = writeOffButton(harness);
    expect(button?.textContent?.trim()).toBe('Write off');

    setWriteOffGrants([Number(firstHeading.business_unit_summary.business_unit_id) + 1]);
    const entered = firstValueFrom(router.events.pipe(filter((event) => event instanceof NavigationEnd)));
    button?.click();

    await flushWriteOffHeading(http);
    await entered;
    expect(router.url).toBe(`${detailsUrl}/123/${writeOffRoot}/${denied}`);
    http.verify();
  });

  it.each([
    { allowWriteOffs: false, expectedDestination: 'Impositions' },
    { allowWriteOffs: true, expectedDestination: 'Select Write Off Type' },
  ])(
    'returns to $expectedDestination on browser Forward when allow_writeoffs is $allowWriteOffs',
    async ({ allowWriteOffs }) => {
      const router = TestBed.inject(Router);
      const location = TestBed.inject(Location);
      const store = TestBed.inject(FinesAccountStore);
      const http = TestBed.inject(HttpTestingController);
      const harness = await RouterTestingHarness.create();
      router.setUpLocationChangeListener();

      const impositionsUrl = `${detailsUrl}/123/details#impositions`;
      const selectTypeUrl = `${detailsUrl}/123/${writeOffRoot}/${selectType}`;
      await showImpositions(harness, http);

      let currentHeading = firstHeading;
      const getHeading = vi
        .spyOn(TestBed.inject(OpalFines), 'getDefendantAccountHeadingData')
        .mockImplementation(() => of(currentHeading));

      const button = writeOffButton(harness);
      expect(button?.textContent?.trim()).toBe('Write off');
      const entered = firstValueFrom(router.events.pipe(filter((event) => event instanceof NavigationEnd)));
      button?.click();
      await entered;
      expect(router.url).toBe(selectTypeUrl);

      currentHeading = { ...firstHeading, allow_writeoffs: allowWriteOffs, version: '"7"' };
      const back = firstValueFrom(router.events.pipe(filter((event) => event instanceof NavigationEnd)));
      location.back();
      await back;
      harness.detectChanges();
      flushImpositions(http, 123, '"7"');
      harness.detectChanges();
      expect(router.url).toBe(impositionsUrl);
      expect(Boolean(writeOffButton(harness))).toBe(allowWriteOffs);
      expect(store.account_id()).toBe(123);
      expect(store.base_version()).toBe('"7"');
      expect(store.hasVersionMismatch()).toBe(false);
      const title = TestBed.inject(Title);
      const impositionsTitle = title.getTitle();

      const forward = firstValueFrom(
        router.events.pipe(filter((event) => event instanceof NavigationEnd || event instanceof NavigationSkipped)),
      );
      location.forward();
      await forward;
      const expectedUrl = allowWriteOffs ? selectTypeUrl : impositionsUrl;
      expect(router.url).toBe(expectedUrl);
      expect(location.path(true)).toBe(expectedUrl);
      expect(title.getTitle()).toBe(allowWriteOffs ? 'OPAL - Select Write Off Type' : impositionsTitle);
      expect(getHeading).toHaveBeenCalledTimes(3);
      http.verify();
    },
  );

  it.each([
    { reason: 'the grant only applies to another business unit', path: selectType, otherUnitOnly: true },
    { reason: 'the user has an owning-unit grant', path: denied },
    { reason: 'the response belongs to another account', path: selectType, heading: secondHeading },
    { reason: 'the active account changes while the heading loads', path: selectType, activeAccountChanged: true },
    { reason: 'the heading has no ETag', path: selectType, version: null },
    { reason: 'the heading version changed', path: selectType, version: '"7"' },
    { reason: 'the current account already has a version mismatch', path: selectType, versionMismatch: true },
  ])('returns to Impositions from $path when $reason', async (scenario) => {
    const http = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create();
    await showImpositions(harness, http);

    if (scenario.otherUnitOnly) setWriteOffGrants([Number(firstHeading.business_unit_summary.business_unit_id) + 1]);
    if (scenario.versionMismatch) TestBed.inject(FinesAccountStore).setHasVersionMismatch(true);

    const navigation = harness.navigateByUrl(`${detailsUrl}/123/${writeOffRoot}/${scenario.path}`);
    const request = await vi.waitFor(() => http.expectOne(`${accountsUrl}/123/header-summary`));
    if (scenario.activeAccountChanged) {
      const store = TestBed.inject(FinesAccountStore);
      store.setAccountState({ ...store.getAccountState(), account_id: 124 });
    }
    const version = scenario.version === undefined ? '"6"' : scenario.version;
    request.flush(scenario.heading ?? firstHeading, { headers: version === null ? {} : { ETag: version } });
    await navigation;

    expect(TestBed.inject(Router).url).toBe(`${detailsUrl}/123/details#impositions`);
    expect(TestBed.inject(FinesAccountStore).hasVersionMismatch()).toBe(
      scenario.version === '"7"' || scenario.versionMismatch === true,
    );
    http.verify();
  });

  it('keeps the stale warning across matching tab visits until a successful Refresh', async () => {
    const http = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create();
    const details = `${detailsUrl}/123/details`;
    const headingUrl = `${accountsUrl}/123/header-summary`;
    const atAGlanceUrl = `${accountsUrl}/123/at-a-glance`;

    const navigation = harness.navigateByUrl(`${details}#at-a-glance`, FinesAccDefendantDetailsComponent);
    (await vi.waitFor(() => http.expectOne(headingUrl))).flush(firstHeading, { headers: { ETag: '"6"' } });
    await navigation;
    http.expectOne(atAGlanceUrl).flush(OPAL_FINES_ACCOUNT_DEFENDANT_AT_A_GLANCE_MOCK, {
      headers: { ETag: '"7"' },
    });
    harness.detectChanges();
    expect(refreshWarning(harness)?.textContent).toContain('Some information on this page may be out of date.');

    await harness.navigateByUrl(`${details}#impositions`, FinesAccDefendantDetailsComponent);
    flushImpositions(http, 123, '"6"');
    harness.detectChanges();
    expect(writeOffButton(harness)).toBeNull();
    expect(refreshLink(harness)?.textContent?.trim()).toBe('Refresh');

    refreshLink(harness)?.click();
    http.expectOne({ method: 'GET', url: headingUrl }).flush(firstHeading, { headers: { ETag: '"8"' } });
    harness.detectChanges();
    flushImpositions(http, 123, '"9"');
    harness.detectChanges();
    expect(writeOffButton(harness)).toBeNull();
    expect(refreshLink(harness)?.textContent?.trim()).toBe('Refresh');

    await harness.navigateByUrl(`${details}#at-a-glance`, FinesAccDefendantDetailsComponent);
    http.expectOne(atAGlanceUrl).flush(OPAL_FINES_ACCOUNT_DEFENDANT_AT_A_GLANCE_MOCK, {
      headers: { ETag: '"8"' },
    });
    harness.detectChanges();
    expect(refreshLink(harness)?.textContent?.trim()).toBe('Refresh');

    await harness.navigateByUrl(`${details}#impositions`, FinesAccDefendantDetailsComponent);
    flushImpositions(http, 123, '"9"');
    harness.detectChanges();
    refreshLink(harness)?.click();
    http.expectOne({ method: 'GET', url: headingUrl }).flush(firstHeading, { headers: { ETag: '"9"' } });
    harness.detectChanges();
    expect(refreshLink(harness)?.textContent?.trim()).toBe('Refresh');

    flushImpositions(http, 123, '"9"');
    harness.detectChanges();
    expect(refreshWarning(harness)).toBeNull();
    expect(writeOffButton(harness)?.textContent?.trim()).toBe('Write off');
    http.verify();
  });

  it('blocks a stale button activation and restores eligibility after a successful refresh', async () => {
    const router = TestBed.inject(Router);
    const store = TestBed.inject(FinesAccountStore);
    const http = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create();
    const component = await showImpositions(harness, http);
    const button = writeOffButton(harness);
    expect(button).toBeTruthy();

    store.compareVersion('"7"');
    const navigation = vi.spyOn(router, 'navigate');
    button?.click();
    expect(navigation).not.toHaveBeenCalled();
    harness.detectChanges();
    expect(writeOffButton(harness)).toBeNull();

    component.refreshPage();
    const superseded = http.expectOne(`${accountsUrl}/123/header-summary`);
    component.refreshPage();
    const refresh = http.expectOne(`${accountsUrl}/123/header-summary`);
    expect(superseded.cancelled).toBe(true);
    harness.detectChanges();
    expect(writeOffButton(harness)).toBeNull();

    refresh.flush(firstHeading, { headers: { ETag: '"6"' } });
    harness.detectChanges();
    flushImpositions(http, 123, '"6"');
    harness.detectChanges();
    expect(writeOffButton(harness)).toBeTruthy();
    http.verify();
  });

  it('hides Write off when the initial heading and Impositions have no version', async () => {
    const http = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl(
      `${detailsUrl}/123/details#impositions`,
      FinesAccDefendantDetailsComponent,
    );
    (await vi.waitFor(() => http.expectOne(`${accountsUrl}/123/header-summary`))).flush(firstHeading);
    await navigation;
    flushImpositions(http, 123, null);
    harness.detectChanges();

    expect(writeOffButton(harness)).toBeNull();
    expect(refreshWarning(harness)).toBeNull();
    http.verify();
  });

  it('refetches Impositions on Refresh and restores Write off when both responses have ETag V3', async () => {
    const store = TestBed.inject(FinesAccountStore);
    const http = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create();
    const headingUrl = `${accountsUrl}/123/header-summary`;
    const impositionsUrl = `${accountsUrl}/123/impositions`;
    const navigation = harness.navigateByUrl(
      `${detailsUrl}/123/details#impositions`,
      FinesAccDefendantDetailsComponent,
    );
    const initialHeading = await vi.waitFor(() => http.expectOne(headingUrl));
    initialHeading.flush(firstHeading, { headers: { ETag: '"V1"' } });
    await navigation;
    flushImpositions(http, 123, '"V2"');
    harness.detectChanges();
    expect(store.hasVersionMismatch()).toBe(true);
    expect(writeOffButton(harness)).toBeNull();

    const refresh = harness.routeNativeElement?.querySelector<HTMLAnchorElement>('app-fines-acc-banner-messages a');
    expect(refresh?.textContent?.trim()).toBe('Refresh');
    refresh?.click();
    const refreshedHeading = http.expectOne({ method: 'GET', url: headingUrl });
    http.expectNone({ method: 'GET', url: impositionsUrl });
    refreshedHeading.flush(firstHeading, { headers: { ETag: '"V3"' } });
    harness.detectChanges();

    http
      .expectOne({ method: 'GET', url: impositionsUrl })
      .flush(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK, { headers: { ETag: '"V3"' } });
    harness.detectChanges();

    expect(store.base_version()).toBe('"V3"');
    expect(store.hasVersionMismatch()).toBe(false);
    expect(writeOffButton(harness)?.textContent?.trim()).toBe('Write off');
    http.verify();
  });

  it('restores Write off after a tab switch during Refresh when the new tab confirms the heading ETag', async () => {
    const store = TestBed.inject(FinesAccountStore);
    const http = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create();
    const accountDetails = `${detailsUrl}/123/details`;
    const headingUrl = `${accountsUrl}/123/header-summary`;
    const atAGlanceUrl = `${accountsUrl}/123/at-a-glance`;
    const impositionsUrl = `${accountsUrl}/123/impositions`;

    const navigation = harness.navigateByUrl(`${accountDetails}#at-a-glance`, FinesAccDefendantDetailsComponent);
    const initialHeading = await vi.waitFor(() => http.expectOne(headingUrl));
    initialHeading.flush(firstHeading, { headers: { ETag: '"V1"' } });
    await navigation;
    http.expectOne(atAGlanceUrl).flush(OPAL_FINES_ACCOUNT_DEFENDANT_AT_A_GLANCE_MOCK, {
      headers: { ETag: '"V2"' },
    });
    harness.detectChanges();

    await harness.navigateByUrl(`${accountDetails}#impositions`, FinesAccDefendantDetailsComponent);
    const originalImpositions = http.expectOne(impositionsUrl);
    const refresh = harness.routeNativeElement?.querySelector<HTMLAnchorElement>('app-fines-acc-banner-messages a');
    expect(refresh?.textContent?.trim()).toBe('Refresh');
    refresh?.click();

    originalImpositions.flush(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK, {
      headers: { ETag: '"V2"' },
    });
    expect(store.hasVersionMismatch()).toBe(true);
    http.expectOne(headingUrl).flush(firstHeading, { headers: { ETag: '"V3"' } });
    harness.detectChanges();
    const refreshedImpositions = http.expectOne(impositionsUrl);

    await harness.navigateByUrl(`${accountDetails}#at-a-glance`, FinesAccDefendantDetailsComponent);
    http.expectOne(atAGlanceUrl).flush(OPAL_FINES_ACCOUNT_DEFENDANT_AT_A_GLANCE_MOCK, {
      headers: { ETag: '"V3"' },
    });
    harness.detectChanges();
    const mismatchAfterTabSwitch = store.hasVersionMismatch();
    if (!refreshedImpositions.cancelled) {
      refreshedImpositions.flush(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK, {
        headers: { ETag: '"V3"' },
      });
    }

    await harness.navigateByUrl(`${accountDetails}#impositions`, FinesAccDefendantDetailsComponent);
    flushImpositions(http, 123, '"V3"');
    harness.detectChanges();

    expect(store.base_version()).toBe('"V3"');
    expect({
      mismatchAfterTabSwitch,
      writeOffVisible: !!writeOffButton(harness),
    }).toEqual({ mismatchAfterTabSwitch: false, writeOffVisible: true });
    http.verify();
  });

  it.each([
    { tabETag: '"7"', headingETag: '"7"', writeOffVisible: true },
    { tabETag: '"8"', headingETag: '"7"', writeOffVisible: false },
    { tabETag: null, headingETag: '"7"', writeOffVisible: false },
    { tabETag: '"7"', headingETag: null, writeOffVisible: false },
    { tabETag: null, headingETag: null, writeOffVisible: false },
  ])(
    'sets Write off visibility to $writeOffVisible after refresh with tab ETag $tabETag and heading ETag $headingETag',
    async ({ tabETag, headingETag, writeOffVisible }) => {
      const store = TestBed.inject(FinesAccountStore);
      const http = TestBed.inject(HttpTestingController);
      const harness = await RouterTestingHarness.create();
      const navigation = harness.navigateByUrl(
        `${detailsUrl}/123/details#impositions`,
        FinesAccDefendantDetailsComponent,
      );
      const headingUrl = `${accountsUrl}/123/header-summary`;
      const initialHeading = await vi.waitFor(() => http.expectOne(headingUrl));
      initialHeading.flush(firstHeading, { headers: { ETag: '"6"' } });
      const component = await navigation;
      const pendingImpositions = http.expectOne(`${accountsUrl}/123/impositions`);

      component.refreshPage();
      const refreshedHeading = http.expectOne(headingUrl);
      pendingImpositions.flush(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK, {
        headers: tabETag === null ? {} : { ETag: tabETag },
      });
      expect(store.hasVersionMismatch()).toBe(true);

      refreshedHeading.flush(firstHeading, { headers: headingETag === null ? {} : { ETag: headingETag } });
      harness.detectChanges();
      flushImpositions(http, 123, tabETag);
      harness.detectChanges();

      expect(component.accountData.version).toBe(headingETag);
      expect({
        hasMismatch: store.hasVersionMismatch(),
        writeOffVisible: !!writeOffButton(harness),
      }).toEqual({ hasMismatch: !writeOffVisible, writeOffVisible });
      const refresh = harness.routeNativeElement?.querySelector('app-fines-acc-banner-messages a');
      expect(refresh?.textContent?.trim() ?? null).toBe(writeOffVisible ? null : 'Refresh');
      http.verify();
    },
  );

  it.each([
    { existingAccountId: null, path: selectType },
    { existingAccountId: 124, path: denied },
  ])(
    'redirects form entry to Account Details for stored account $existingAccountId',
    async ({ existingAccountId, path }) => {
      const store = TestBed.inject(FinesAccountStore);
      const router = TestBed.inject(Router);
      const http = TestBed.inject(HttpTestingController);
      const harness = await RouterTestingHarness.create();
      store.setAccountState({ ...store.getAccountState(), account_id: existingAccountId });

      const navigation = harness.navigateByUrl(
        `${detailsUrl}/123/${writeOffRoot}/${path}`,
        FinesAccDefendantDetailsComponent,
      );
      const detailsHeading = await vi.waitFor(() => http.expectOne(`${accountsUrl}/123/header-summary`));
      detailsHeading.flush(firstHeading, { headers: { ETag: '"6"' } });
      await navigation;

      expect(router.url).toBe(`${detailsUrl}/123/details`);
      http.expectOne(`${accountsUrl}/123/at-a-glance`).flush(OPAL_FINES_ACCOUNT_DEFENDANT_AT_A_GLANCE_MOCK, {
        headers: { ETag: '"6"' },
      });
      http.verify();
    },
  );

  it.each([selectType, denied])('blocks a direct visit to %s when the release flag is off', async (path) => {
    const store = TestBed.inject(FinesAccountStore);
    store.setAccountState({ ...store.getAccountState(), account_id: 123 });
    TestBed.inject(GlobalStore).setFeatureFlags({ [RELEASE_1C_WRITE_OFF_FEATURE_FLAG]: false });
    const harness = await RouterTestingHarness.create();

    await harness.navigateByUrl(`${detailsUrl}/123/${writeOffRoot}/${path}`, WriteOffTestRouteComponent);

    expect(TestBed.inject(Router).url).toBe('/access-denied');
  });

  it('moves between form steps using the matching account context', async () => {
    const store = TestBed.inject(FinesAccountStore);
    const router = TestBed.inject(Router);
    const http = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create();
    const amountUrl = `${detailsUrl}/123/${writeOffRoot}/amount/partial`;
    store.setAccountState({ ...store.getAccountState(), account_id: 123 });
    TestBed.inject(GlobalStore).setFeatureFlags({});

    await harness.navigateByUrl(`${detailsUrl}/123/${writeOffRoot}/${selectImpositions}`, WriteOffTestRouteComponent);
    await harness.navigateByUrl(amountUrl, WriteOffTestRouteComponent);

    expect(router.url).toBe(amountUrl);
    http.expectNone(`${accountsUrl}/123/header-summary`);
    http.verify();
  });

  it.each(laterAccountTabs)('reuses the route for a new account on $fragment', async ({ fragment, endpoint, body }) => {
    const lateRefresh = new Subject<IOpalFinesAccountDefendantDetailsHeader>();
    vi.spyOn(TestBed.inject(OpalFines), 'getDefendantAccountHeadingData')
      .mockReturnValueOnce(of(firstHeading))
      .mockReturnValueOnce(lateRefresh)
      .mockReturnValueOnce(of(secondHeading));
    const store = TestBed.inject(FinesAccountStore);
    const http = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create();
    const originalComponent = await harness.navigateByUrl(
      `${detailsUrl}/123/details#impositions`,
      FinesAccDefendantDetailsComponent,
    );
    const firstTab = http.expectOne(`${accountsUrl}/123/impositions`);
    expect(originalComponent.accountData.allow_writeoffs).toBe(true);

    originalComponent.refreshPage();
    const reusedComponent = await harness.navigateByUrl(
      `${detailsUrl}/124/details#${fragment}`,
      FinesAccDefendantDetailsComponent,
    );
    expect(reusedComponent).toBe(originalComponent);
    expect(reusedComponent.accountId).toBe(124);
    expect(reusedComponent.activeTab).toBe(fragment);
    expect(reusedComponent.accountData.account_number).toBe('124B');
    expect(reusedComponent.accountData.allow_writeoffs).toBe(false);
    expect(lateRefresh.observed).toBe(false);

    http.expectOne(`${accountsUrl}/124/${endpoint}`).flush(body, { headers: { ETag: '"8"' } });
    if (!firstTab.cancelled) {
      firstTab.flush(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK, { headers: { ETag: '"6"' } });
    }
    lateRefresh.next({ ...firstHeading, version: '"7"' });
    lateRefresh.complete();
    harness.detectChanges();

    expect(reusedComponent.accountData.version).toBe('"8"');
    expect(store.account_id()).toBe(124);
    expect(store.base_version()).toBe('"8"');
    expect(store.hasVersionMismatch()).toBe(false);
    expect(reusedComponent.accountData.allow_writeoffs).toBe(false);
    expect(writeOffButton(harness)).toBeNull();
    http.verify();
  });

  it('requests fresh Impositions after reusing Account Details without a fragment', async () => {
    const http = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create();
    const firstAccount = await showImpositions(harness, http);

    const secondDetailsUrl = `${detailsUrl}/124/details`;
    const navigation = harness.navigateByUrl(secondDetailsUrl, FinesAccDefendantDetailsComponent);
    const headingRequest = await vi.waitFor(() => http.expectOne(`${accountsUrl}/124/header-summary`));
    headingRequest.flush(secondHeading, { headers: { ETag: '"8"' } });
    const secondAccount = await navigation;

    expect(secondAccount).toBe(firstAccount);
    expect(secondAccount.accountId).toBe(124);
    expect(secondAccount.activeTab).toBe('at-a-glance');
    http
      .expectOne({ method: 'GET', url: `${accountsUrl}/124/at-a-glance` })
      .flush(OPAL_FINES_ACCOUNT_DEFENDANT_AT_A_GLANCE_MOCK, { headers: { ETag: '"8"' } });
    harness.detectChanges();
    http.expectNone(`${accountsUrl}/124/impositions`);

    await harness.navigateByUrl(`${secondDetailsUrl}#impositions`, FinesAccDefendantDetailsComponent);
    flushImpositions(http, 124, '"8"');
    harness.detectChanges();

    expect(secondAccount.activeTab).toBe('impositions');
    http.verify();
  });

  it('clears History and Notes rows and filter state while the next account loads', async () => {
    vi.spyOn(TestBed.inject(OpalFines), 'getDefendantAccountHeadingData')
      .mockReturnValueOnce(of(firstHeading))
      .mockReturnValueOnce(of(secondHeading));
    const http = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create();
    const historyUrl = (id: number) => `${detailsUrl}/${id}/details#history-and-notes`;
    const history = (noteText: string) => ({
      history_items: [{ type: 'Note', created_at: '2025-03-12T12:00:00Z', details: { noteText } }],
    });
    const firstNote = 'First account history entry';
    const secondNote = 'Second account history entry';
    const filterDetails = () =>
      harness.routeNativeElement!.querySelector<HTMLDetailsElement>(
        'app-fines-acc-history-and-notes-filter-form details',
      )!;
    const notesCheckbox = () =>
      harness.routeNativeElement!.querySelector<HTMLInputElement>('#history-and-notes-category-notes')!;

    const firstComponent = await harness.navigateByUrl(historyUrl(123), FinesAccDefendantDetailsComponent);
    http.expectOne(`${accountsUrl}/123/history`).flush(history(firstNote), { headers: { ETag: '"6"' } });
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain(firstNote);

    filterDetails().open = true;
    filterDetails().dispatchEvent(new Event('toggle'));
    notesCheckbox().click();
    harness.detectChanges();
    expect(notesCheckbox().checked).toBe(true);

    const secondComponent = await harness.navigateByUrl(historyUrl(124), FinesAccDefendantDetailsComponent);
    expect(secondComponent).toBe(firstComponent);
    expect(secondComponent.accountId).toBe(124);
    const secondRequest = http.expectOne(`${accountsUrl}/124/history`);
    expect(harness.routeNativeElement?.textContent).not.toContain(firstNote);
    expect(harness.routeNativeElement?.textContent).not.toContain(secondNote);
    expect(filterDetails().open).toBe(false);
    expect(notesCheckbox().checked).toBe(false);

    secondRequest.flush(history(secondNote), { headers: { ETag: '"8"' } });
    harness.detectChanges();

    expect(harness.routeNativeElement?.textContent).toContain(secondNote);
    expect(harness.routeNativeElement?.textContent).not.toContain(firstNote);
    http.verify();
  });
});

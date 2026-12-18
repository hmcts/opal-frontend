import {
  FetchBackend,
  HttpBackend,
  HttpClient,
  HttpXsrfTokenExtractor,
  provideHttpClient,
  withInterceptors,
  withXsrfConfiguration,
} from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, createEnvironmentInjector, EnvironmentInjector, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { FINES_PERMISSIONS } from '@constants/fines-permissions.constant';
import { httpErrorInterceptor } from '@hmcts/opal-frontend-common/interceptors/http-error';
import { httpRetryInterceptor } from '@hmcts/opal-frontend-common/interceptors/http-retry';
import { AppInsightsService } from '@hmcts/opal-frontend-common/services/app-insights-service';
import { LaunchDarklyService } from '@hmcts/opal-frontend-common/services/launch-darkly-service';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { OPAL_FINES_PATHS } from '@services/fines/opal-fines-service/constants/opal-fines-paths.constant';
import { OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-account-defendant-details-impositions.mock';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RELEASE_1C_WRITE_OFF_FEATURE_FLAG } from '../../constants/release-feature-flags.constant';
import { FINES_ACCOUNT_STATE } from '../constants/fines-acc-state.constant';
import { FINES_ACC_WRITE_OFF_ENTRY_MOCK } from '../fines-acc-write-off/mocks/fines-acc-write-off-entry.mock';
import { FinesAccountStore } from '../stores/fines-acc.store';
import { FINES_ACC_WRITE_OFF_ROUTING_PATHS } from './constants/fines-acc-write-off-routing-paths.constant';
import { routing } from './fines-acc.routes';

@Component({ template: '' })
class RouteDestinationStub {}

describe('Select Write Off Type route', () => {
  const accountId = 77;
  const otherAccountId = 88;
  const { root, selectType, denied } = FINES_ACC_WRITE_OFF_ROUTING_PATHS;
  const nextSteps = [
    { type: 'full', destination: 'amount/full', heading: 'Full write-off' },
    {
      type: 'partial',
      destination: 'select/impositions',
      heading: 'Select impositions to write off against',
      browserTitle: 'Select impositions',
    },
  ];
  const accountUrl = `/fines/account/defendant/${accountId}`;
  const detailsUrl = `${accountUrl}/details`;
  const impositionsUrl = `${detailsUrl}#impositions`;
  const selectTypeUrl = `${accountUrl}/${root}/${selectType}`;
  const selectImpositionsUrl = `${accountUrl}/${root}/select/impositions`;
  const impositionsEndpoint = `${OPAL_FINES_PATHS.defendantAccounts}/${accountId}/impositions`;
  const defendantRoute = routing.find(({ path }) => path === 'defendant/:accountId');
  const journeyRoutes = defendantRoute?.children?.find(({ path }) => path === '')?.children ?? [];
  const writeOffRoutes = journeyRoutes.filter(({ path }) => path?.startsWith(`${root}/`));
  const testRoutes = writeOffRoutes.map((route) =>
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

  function setActiveAccount(activeAccountId: number): void {
    TestBed.inject(FinesAccountStore).setAccountState({
      ...FINES_ACCOUNT_STATE,
      account_id: activeAccountId,
      account_number: 'TEST-77',
      party_name: 'Example defendant',
      party_type: 'Person',
      base_version: FINES_ACC_WRITE_OFF_ENTRY_MOCK.accountHeading.version,
    });
  }

  async function openFromImpositions(harness: RouterTestingHarness): Promise<void> {
    await harness.navigateByUrl(impositionsUrl);
    await harness.navigateByUrl(selectTypeUrl);
  }

  async function openSelection(harness: RouterTestingHarness): Promise<HTMLElement> {
    const navigation = harness.navigateByUrl(selectImpositionsUrl);
    const http = TestBed.inject(HttpTestingController);
    const request = await vi.waitFor(() => http.expectOne(impositionsEndpoint));
    request.flush(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK, { headers: { ETag: '"7"' } });
    await navigation;
    return harness.routeNativeElement!;
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(
          withInterceptors([httpErrorInterceptor, httpRetryInterceptor]),
          withXsrfConfiguration({ headerName: 'X-XSRF-TOKEN', cookieName: 'X-XSRF-TOKEN' }),
        ),
        provideHttpClientTesting(),
        { provide: HttpXsrfTokenExtractor, useValue: { getToken: () => 'test-xsrf' } },
        { provide: AppInsightsService, useValue: { logException: vi.fn() } },
        provideRouter([
          {
            path: 'fines/account/defendant/:accountId',
            children: [
              { path: 'details', component: RouteDestinationStub },
              { path: '', children: testRoutes },
            ],
          },
          { path: 'access-denied', component: RouteDestinationStub },
          { path: 'error/internal-server', component: RouteDestinationStub },
        ]),
        { provide: LaunchDarklyService, useValue: {} },
      ],
    });
    vi.spyOn(TestBed.inject(OpalFines), 'getWriteOffCodes').mockReturnValue(of([]));
    const globalStore = TestBed.inject(GlobalStore);
    globalStore.setFeatureFlags({ [RELEASE_1C_WRITE_OFF_FEATURE_FLAG]: true });
    globalStore.setUserState(FINES_ACC_WRITE_OFF_ENTRY_MOCK.userState);
    vi.spyOn(TestBed.inject(OpalFines), 'getDefendantAccountHeadingData').mockReturnValue(
      of(FINES_ACC_WRITE_OFF_ENTRY_MOCK.accountHeading),
    );
  });

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
    vi.restoreAllMocks();
  });

  it.each([selectType, denied])('registers %s once using the inherited Write Off permission', (destination) => {
    expect(FINES_PERMISSIONS['write-off']).toBe(29);
    expect(writeOffRoutes.filter((route) => route.path === `${root}/${destination}`)).toEqual([
      expect.objectContaining({ loadComponent: expect.any(Function) }),
    ]);
  });

  it.each([
    { type: 'full', status: 409, retriable: true },
    { type: 'full', status: 409, retriable: false },
    { type: 'partial', status: 422, retriable: true },
  ])(
    'forwards $type HTTP $status (retriable $retriable) through the amount client',
    async ({ type, status, retriable }) => {
      const rootClient = TestBed.inject(HttpClient);
      const route = testRoutes.find(({ path }) => path === `${root}/amount/${type}`)!;
      const injector = createEnvironmentInjector(route.providers ?? [], TestBed.inject(EnvironmentInjector));
      try {
        const client = injector.get(HttpClient);
        expect(client).not.toBe(rootClient);
        const error = vi.fn();
        const complete = vi.fn();
        const router = TestBed.inject(Router);
        const navigate = vi.spyOn(router, 'navigate');
        const store = TestBed.inject(GlobalStore);
        const banner = vi.spyOn(store, 'setBannerError');
        const http = TestBed.inject(HttpTestingController);
        const url = `${impositionsEndpoint}/write-off`;

        client.post(url, {}).subscribe({ error, complete });
        const write = await vi.waitFor(() => http.expectOne({ method: 'POST', url }));
        expect(write.request.headers.get('X-XSRF-TOKEN')).toBe('test-xsrf');
        expect(write.request.headers.get('Content-Digest')).toMatch(/^sha-512=:/);
        write.flush({ retriable }, { status, statusText: 'Write-off rejected' });
        expect(error).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ status }));
        expect(complete).not.toHaveBeenCalled();
        expect(banner).not.toHaveBeenCalled();
        expect(navigate).not.toHaveBeenCalled();

        rootClient.get(impositionsEndpoint).subscribe({ complete, error });
        http.expectOne(impositionsEndpoint).flush({ retriable: true }, { status: 409, statusText: 'Conflict' });
        expect(complete).toHaveBeenCalledOnce();
        expect(error).toHaveBeenCalledOnce();
        expect(banner).toHaveBeenCalledOnce();
      } finally {
        injector.destroy();
      }
    },
  );

  it('redirects a pasted URL to Account Details with no stored account', async () => {
    await RouterTestingHarness.create(selectTypeUrl);

    expect(TestBed.inject(Router).url).toBe(detailsUrl);
  });

  it('renders the page and browser title after Write off is selected', async () => {
    setActiveAccount(accountId);
    const harness = await RouterTestingHarness.create();

    await openFromImpositions(harness);

    expect(TestBed.inject(Router).url).toBe(selectTypeUrl);
    expect(harness.routeNativeElement?.tagName).toBe('APP-FINES-ACC-WRITE-OFF-SELECT-TYPE');
    expect(harness.routeNativeElement?.textContent).toContain('TEST-77 - Example defendant');
    expect(TestBed.inject(Title).getTitle()).toBe('OPAL - Select Write Off Type');
  });

  it('still applies the release feature flag to entry from Impositions', async () => {
    setActiveAccount(accountId);
    TestBed.inject(GlobalStore).setFeatureFlags({ [RELEASE_1C_WRITE_OFF_FEATURE_FLAG]: false });
    const harness = await RouterTestingHarness.create();

    await openFromImpositions(harness);

    expect(TestBed.inject(Router).url).toBe('/access-denied');
  });

  it.each(nextSteps)('redirects a direct visit to $destination when no account is stored', async ({ destination }) => {
    await RouterTestingHarness.create(`${accountUrl}/${root}/${destination}`);

    expect(TestBed.inject(Router).url).toBe(detailsUrl);
  });

  it.each(nextSteps)('blocks $destination when the release flag is off', async ({ destination }) => {
    setActiveAccount(accountId);
    TestBed.inject(GlobalStore).setFeatureFlags({ [RELEASE_1C_WRITE_OFF_FEATURE_FLAG]: false });

    await RouterTestingHarness.create(`${accountUrl}/${root}/${destination}`);

    expect(TestBed.inject(Router).url).toBe('/access-denied');
  });

  it.each(nextSteps)(
    'opens $destination for $type and restores the choice via the in-page Back link',
    async ({ type, destination, heading, browserTitle }) => {
      setActiveAccount(accountId);
      const harness = await RouterTestingHarness.create();
      const router = TestBed.inject(Router);
      const radioSelector = `input[type="radio"][value="${type}"]`;
      const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
      await openFromImpositions(harness);

      harness.routeNativeElement!.querySelector<HTMLInputElement>(radioSelector)!.click();
      harness.routeNativeElement!.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
      const http = TestBed.inject(HttpTestingController);
      const request = await vi.waitFor(() => http.expectOne({ method: 'GET', url: impositionsEndpoint }));
      expect(router.url).toBe(selectTypeUrl);
      request.flush(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK, { headers: { ETag: '"7"' } });
      await vi.waitFor(() => expect(router.url).toBe(`${accountUrl}/${root}/${destination}`));
      expect(confirm).not.toHaveBeenCalled();

      harness.detectChanges();
      expect(harness.routeNativeElement?.querySelector('h1')?.textContent?.trim().endsWith(heading)).toBe(true);
      expect(TestBed.inject(Title).getTitle()).toBe(`OPAL - ${browserTitle ?? heading}`);
      const backLink = harness.routeNativeElement!.querySelector<HTMLAnchorElement>('a.govuk-back-link')!;
      expect(backLink.getAttribute('href')).toBe(selectTypeUrl);
      backLink.click();
      await vi.waitFor(() => expect(router.url).toBe(selectTypeUrl));
      harness.detectChanges();

      expect(harness.routeNativeElement!.querySelector<HTMLInputElement>(radioSelector)?.checked).toBe(true);
    },
  );

  it.each(
    [
      [],
      OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK.impositions.map((row) => ({
        ...row,
        balance: 0,
      })),
    ].map((rows) => ({ rows })),
  )('shows the empty layout for $rows.length returned rows with no balance', async ({ rows }) => {
    setActiveAccount(accountId);
    const harness = await RouterTestingHarness.create();
    const http = TestBed.inject(HttpTestingController);
    const navigation = harness.navigateByUrl(selectImpositionsUrl);
    const request = await vi.waitFor(() => http.expectOne(impositionsEndpoint));
    request.flush({ impositions: rows }, { headers: { ETag: '"7"' } });
    await navigation;

    const page = harness.routeNativeElement!;
    expect(page.textContent).toContain('There are no impositions eligible for write-off.');
    expect(page.querySelector('table')).toBeNull();
    expect(page.querySelector('button[type="submit"]')).toBeNull();
    expect(page.querySelector('.govuk-back-link')).not.toBeNull();
    expect(page.textContent).toContain('Cancel');
  });

  it.each([
    { exit: 'Back', destination: selectTypeUrl },
    { exit: 'Cancel', destination: impositionsUrl },
    { exit: 'another route', destination: detailsUrl },
  ])('protects changed checks when leaving via $exit', async ({ exit, destination }) => {
    setActiveAccount(accountId);
    const store = TestBed.inject(FinesAccountStore);
    store.setWriteOffType('partial');
    const router = TestBed.inject(Router);
    const harness = await RouterTestingHarness.create();
    const page = await openSelection(harness);
    const rowCheckbox = page.querySelector<HTMLInputElement>('tbody input[type="checkbox"]')!;
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    const leave = () => {
      if (exit === 'another route') {
        return router.navigateByUrl(destination);
      }
      return [...page.querySelectorAll('a')].find((link) => link.textContent?.trim() === exit)!.click();
    };

    rowCheckbox.click();
    await leave();
    await vi.waitFor(() => expect(confirm).toHaveBeenCalledTimes(1));
    await harness.fixture.whenStable();
    expect(router.url).toBe(selectImpositionsUrl);
    expect(rowCheckbox.checked).toBe(true);

    await leave();
    await vi.waitFor(() => expect(router.url).toBe(destination));
    expect(confirm).toHaveBeenCalledTimes(2);
    expect(store.writeOffType()).toBe(exit === 'Cancel' ? null : 'partial');
  });

  it('allows leaving without confirmation when the original checks are restored', async () => {
    setActiveAccount(accountId);
    const router = TestBed.inject(Router);
    const harness = await RouterTestingHarness.create();
    const page = await openSelection(harness);
    const rowCheckbox = page.querySelector<HTMLInputElement>('tbody input[type="checkbox"]')!;
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    rowCheckbox.click();
    rowCheckbox.click();
    await router.navigateByUrl(detailsUrl);

    expect(confirm).not.toHaveBeenCalled();
    expect(router.url).toBe(detailsUrl);
  });

  it('focuses the first visible checkbox after invalid Continue and clears the error on selecting rows', async () => {
    setActiveAccount(accountId);
    const harness = await RouterTestingHarness.create();
    const page = await openSelection(harness);
    const continueButton = page.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    expect(continueButton.disabled).toBe(false);
    continueButton.click();
    harness.detectChanges();

    const errorSummary = page.querySelector<HTMLElement>('.govuk-error-summary')!;
    expect(errorSummary.textContent).toContain('Select 1 or more impositions');
    expect(page.querySelector('#selectedImpositionIds-error')?.textContent).toContain('Select 1 or more impositions');
    const firstCheckbox = page.querySelector<HTMLInputElement>('tbody input[type="checkbox"]')!;
    const label = page.querySelector<HTMLLabelElement>(`label[for="${firstCheckbox.id}"]`)!;
    label.scrollIntoView = vi.fn();
    errorSummary.querySelector<HTMLAnchorElement>('a')!.click();
    expect(document.activeElement).toBe(firstCheckbox);

    const selectAll = page.querySelector<HTMLInputElement>('#write-off-impositions-select-all')!;
    selectAll.click();
    harness.detectChanges();
    expect(firstCheckbox.checked).toBe(true);
    expect(page.querySelector('#selectedImpositionIds-error')).toBeNull();

    selectAll.click();
    harness.detectChanges();
    expect(firstCheckbox.checked).toBe(false);
  });

  it('restores the submitted snapshot and protects changed checks when amount navigation is cancelled', async () => {
    setActiveAccount(accountId);
    const store = TestBed.inject(FinesAccountStore);
    const row = OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK.impositions[0];
    const previousSelection = { impositionIds: [row.imposition_id], rows: [row], version: null };
    store.setWriteOffSelection(previousSelection);
    const router = TestBed.inject(Router);
    const harness = await RouterTestingHarness.create();
    const page = await openSelection(harness);
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(false);

    const checkbox = page.querySelectorAll<HTMLInputElement>('tbody input[type="checkbox"]')[1];
    page.querySelector<HTMLInputElement>('tbody input[type="checkbox"]')!.click();
    checkbox.click();
    page.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await vi.waitFor(() => expect(navigate).toHaveBeenCalledOnce());
    await vi.waitFor(() => expect(store.writeOffSelection()).toBe(previousSelection));

    expect(await router.navigateByUrl(detailsUrl)).toBe(false);
    expect(confirm).toHaveBeenCalledOnce();
    expect(checkbox.checked).toBe(true);
  });

  it('uses the Impositions version and saved rows for eligible partial amount entry without rereading the tab', async () => {
    setActiveAccount(accountId);
    const row = OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK.impositions[0];
    TestBed.inject(FinesAccountStore).setWriteOffSelection({
      impositionIds: [row.imposition_id],
      rows: [row],
      version: '"7"',
    });
    const harness = await RouterTestingHarness.create(`${accountUrl}/${root}/amount/partial`);
    expect(harness.routeDebugElement?.injector.get(ActivatedRoute).snapshot.data['writeOffAmount']).toEqual(
      expect.objectContaining({ accountId, type: 'partial', rows: [row], version: '"7"' }),
    );
    TestBed.inject(HttpTestingController).expectNone(impositionsEndpoint);
  });

  it.each([null, '"6"'])('returns to Impositions when the selected version is %s', async (version) => {
    setActiveAccount(accountId);
    const row = OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK.impositions[0];
    TestBed.inject(FinesAccountStore).setWriteOffSelection({
      impositionIds: [row.imposition_id],
      rows: [row],
      version,
    });
    await RouterTestingHarness.create(`${accountUrl}/${root}/amount/partial`);
    expect(TestBed.inject(Router).url).toBe(impositionsUrl);
  });

  it.each([undefined, false])('returns to Impositions when eligibility is %s', async (allow_writeoffs) => {
    setActiveAccount(accountId);
    vi.mocked(TestBed.inject(OpalFines).getDefendantAccountHeadingData).mockReturnValue(
      of({ ...FINES_ACC_WRITE_OFF_ENTRY_MOCK.accountHeading, allow_writeoffs }),
    );
    await RouterTestingHarness.create(`${accountUrl}/${root}/amount/full`);
    expect(TestBed.inject(Router).url).toBe(impositionsUrl);
    TestBed.inject(HttpTestingController).expectNone(impositionsEndpoint);
  });

  it('redirects partial amount entry without a selection to the checklist', async () => {
    setActiveAccount(accountId);
    const http = TestBed.inject(HttpTestingController);
    const navigation = RouterTestingHarness.create(`${accountUrl}/${root}/amount/partial`);
    const request = await vi.waitFor(() => http.expectOne(impositionsEndpoint));
    request.flush(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK);
    await navigation;

    expect(TestBed.inject(Router).url).toBe(selectImpositionsUrl);
  });

  it('shows outstanding debits in either sign convention and excludes overpayments', async () => {
    setActiveAccount(accountId);
    const harness = await RouterTestingHarness.create();
    const http = TestBed.inject(HttpTestingController);
    const navigation = harness.navigateByUrl(selectImpositionsUrl);
    const request = await vi.waitFor(() => http.expectOne(impositionsEndpoint));
    const row = OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK.impositions[0];
    request.flush({
      impositions: [
        { ...row, imposition_id: 1, imposed_amount: -100, balance: -80 },
        { ...row, imposition_id: 2, imposed_amount: -100, balance: 10 },
        { ...row, imposition_id: 3, imposed_amount: 100, balance: 80 },
        { ...row, imposition_id: 4, imposed_amount: 100, balance: -10 },
      ],
    });
    await navigation;

    expect(harness.routeNativeElement?.querySelector('#write-off-imposition-1')).not.toBeNull();
    expect(harness.routeNativeElement?.querySelector('#write-off-imposition-2')).toBeNull();
    expect(harness.routeNativeElement?.querySelector('#write-off-imposition-3')).not.toBeNull();
    expect(harness.routeNativeElement?.querySelector('#write-off-imposition-4')).toBeNull();
    expect(harness.routeNativeElement?.querySelector('#write-off-imposition-1-balance')?.textContent).toContain(
      '80.00',
    );
  });

  it('keeps an imposition with nothing imposed and a positive raw balance out of the checklist', async () => {
    setActiveAccount(accountId);
    const harness = await RouterTestingHarness.create();
    const http = TestBed.inject(HttpTestingController);
    const navigation = harness.navigateByUrl(selectImpositionsUrl);
    const request = await vi.waitFor(() => http.expectOne(impositionsEndpoint));
    const row = OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK.impositions[0];
    request.flush({ impositions: [{ ...row, imposed_amount: 0, paid_amount: 5, balance: 5 }] });
    await navigation;

    expect(harness.routeNativeElement?.textContent).toContain('There are no impositions eligible for write-off.');
    expect(harness.routeNativeElement?.querySelector('table')).toBeNull();
    expect(harness.routeNativeElement?.querySelector('#write-off-impositions-continue')).toBeNull();
  });

  it('retries a transient cache-miss failure and leaves terminal handling to the shared HTTP error route', async () => {
    setActiveAccount(accountId);
    const harness = await RouterTestingHarness.create();
    const router = TestBed.inject(Router);
    const http = TestBed.inject(HttpTestingController);
    const navigation = router.navigateByUrl(selectImpositionsUrl);
    const firstRead = await vi.waitFor(() => http.expectOne(impositionsEndpoint));
    firstRead.flush({ retriable: true }, { status: 503, statusText: 'Service Unavailable' });
    const retry = await vi.waitFor(() => http.expectOne(impositionsEndpoint));
    expect(harness.routeNativeElement).toBeNull();
    retry.flush({ retriable: false }, { status: 503, statusText: 'Service Unavailable' });

    expect(await navigation).toBe(false);
    await vi.waitFor(() => expect(router.url).toBe('/error/internal-server'));
    http.expectNone(impositionsEndpoint);
  });

  it('sorts the displayed imposed amounts and mixed-case text values', async () => {
    setActiveAccount(accountId);
    const harness = await RouterTestingHarness.create();
    const http = TestBed.inject(HttpTestingController);
    const navigation = harness.navigateByUrl(selectImpositionsUrl);
    const request = await vi.waitFor(() => http.expectOne(impositionsEndpoint));
    const row = OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK.impositions[0];
    request.flush({
      impositions: [
        {
          ...row,
          imposition_id: 1,
          imposition: { ...row.imposition, result_id: 'FO10' },
          imposed_amount: -500,
          balance: -400,
          date_imposed: '2025-12-01',
          creditor: { ...row.creditor, major_creditor_name: 'Zebra' },
          offence: { ...row.offence, offence_title: 'Zebra offence' },
        },
        {
          ...row,
          imposition_id: 2,
          imposition: { ...row.imposition, result_id: 'FO2' },
          imposed_amount: -100,
          balance: -80,
          date_imposed: '2024-06-01',
          creditor: { ...row.creditor, major_creditor_name: 'apple' },
          offence: { ...row.offence, offence_title: 'apple offence' },
        },
      ],
    });
    await navigation;
    const page = harness.routeNativeElement!;

    for (const column of ['Imposition', 'Creditor', 'Offence', 'Imposed', 'Date imposed']) {
      const sortButton = Array.from(page.querySelectorAll<HTMLButtonElement>('th button')).find(
        (button) => button.textContent?.trim() === column,
      )!;
      sortButton.click();
      harness.detectChanges();
      expect(Array.from(page.querySelectorAll('tbody td:nth-child(2)'), (cell) => cell.textContent?.trim())).toEqual([
        '2',
        '1',
      ]);
    }
  });

  it('cancels without prompting after the user restores the original choice', async () => {
    setActiveAccount(accountId);
    const store = TestBed.inject(FinesAccountStore);
    store.setWriteOffType('full');
    const harness = await RouterTestingHarness.create();
    const router = TestBed.inject(Router);
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    await openFromImpositions(harness);

    harness.routeNativeElement!.querySelector<HTMLInputElement>('input[value="partial"]')!.click();
    harness.routeNativeElement!.querySelector<HTMLInputElement>('input[value="full"]')!.click();
    harness.routeNativeElement!.querySelector('a')!.click();
    await vi.waitFor(() => expect(router.url).toBe(impositionsUrl));

    expect(confirm).not.toHaveBeenCalled();
    expect(store.writeOffType()).toBeNull();
  });

  it('keeps the changed radio and the saved choice when the user dismisses Cancel, then clears the choice after confirming', async () => {
    setActiveAccount(accountId);
    const store = TestBed.inject(FinesAccountStore);
    store.setWriteOffType('full');
    const harness = await RouterTestingHarness.create();
    const router = TestBed.inject(Router);
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    await openFromImpositions(harness);

    const partialRadio = harness.routeNativeElement!.querySelector<HTMLInputElement>('input[value="partial"]')!;
    const cancelLink = harness.routeNativeElement!.querySelector('a')!;
    partialRadio.click();
    cancelLink.click();
    await vi.waitFor(() => expect(confirm).toHaveBeenCalledTimes(1));
    await harness.fixture.whenStable();

    expect(router.url).toBe(selectTypeUrl);
    expect(partialRadio.checked).toBe(true);
    expect(store.writeOffType()).toBe('full');

    cancelLink.click();
    await vi.waitFor(() => expect(router.url).toBe(impositionsUrl));

    expect(confirm).toHaveBeenCalledTimes(2);
    expect(store.writeOffType()).toBeNull();
  });

  it('warns before navigating directly away from a changed selection', async () => {
    setActiveAccount(accountId);
    const harness = await RouterTestingHarness.create();
    const router = TestBed.inject(Router);
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    await openFromImpositions(harness);

    harness.routeNativeElement!.querySelector<HTMLInputElement>('input[value="full"]')!.click();

    expect(await router.navigateByUrl(detailsUrl)).toBe(false);
    expect(confirm).toHaveBeenCalledOnce();
    expect(router.url).toBe(selectTypeUrl);
  });

  it('restores the saved choice and guards unsaved changes when Continue cannot navigate', async () => {
    setActiveAccount(accountId);
    const store = TestBed.inject(FinesAccountStore);
    store.setWriteOffType('full');
    const harness = await RouterTestingHarness.create();
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(false);
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    await openFromImpositions(harness);
    const navigateByUrl = vi.spyOn(router, 'navigateByUrl');

    harness.routeNativeElement!.querySelector<HTMLInputElement>('input[value="partial"]')!.click();
    const continueButton = harness.routeNativeElement!.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    continueButton.click();
    continueButton.click();
    harness.routeNativeElement!.querySelector('a')!.click();
    await harness.fixture.whenStable();

    expect(navigate).toHaveBeenCalledOnce();
    expect(navigateByUrl).not.toHaveBeenCalled();
    expect(store.writeOffType()).toBe('full');
    expect(await router.navigateByUrl(detailsUrl)).toBe(false);
    expect(confirm).toHaveBeenCalledOnce();
  });

  it('does not continue or save a choice after the active account changes', async () => {
    setActiveAccount(accountId);
    const harness = await RouterTestingHarness.create();
    const router = TestBed.inject(Router);
    await openFromImpositions(harness);
    const navigate = vi.spyOn(router, 'navigate');

    harness.routeNativeElement!.querySelector<HTMLInputElement>('input[value="full"]')!.click();
    setActiveAccount(otherAccountId);
    harness.routeNativeElement!.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await harness.fixture.whenStable();

    expect(navigate).not.toHaveBeenCalled();
    expect(TestBed.inject(FinesAccountStore).writeOffType()).toBeNull();
  });

  it('keeps the choice through a refresh of the account details', () => {
    setActiveAccount(accountId);
    const store = TestBed.inject(FinesAccountStore);
    store.setWriteOffType('partial');

    store.setAccountState({ ...store.getAccountState(), base_version: 'new-version' });
    expect(store.writeOffType()).toBe('partial');
  });
});

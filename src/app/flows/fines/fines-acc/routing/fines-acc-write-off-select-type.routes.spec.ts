import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { FINES_PERMISSIONS } from '@constants/fines-permissions.constant';
import { LaunchDarklyService } from '@hmcts/opal-frontend-common/services/launch-darkly-service';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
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
    { type: 'full', destination: 'amount/full', heading: 'Full write-off amount' },
    { type: 'partial', destination: 'select/impositions', heading: 'Select impositions' },
  ];
  const accountUrl = `/fines/account/defendant/${accountId}`;
  const detailsUrl = `${accountUrl}/details`;
  const impositionsUrl = `${detailsUrl}#impositions`;
  const selectTypeUrl = `${accountUrl}/${root}/${selectType}`;
  const defendantRoute = routing.find(({ path }) => path === 'defendant/:accountId');
  const journeyRoutes = defendantRoute?.children?.find(({ path }) => path === '')?.children ?? [];
  const writeOffRoutes = journeyRoutes.filter(({ path }) => path?.startsWith(`${root}/`));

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

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          {
            path: 'fines/account/defendant/:accountId',
            children: [
              { path: 'details', component: RouteDestinationStub },
              { path: '', children: writeOffRoutes },
            ],
          },
          { path: 'access-denied', component: RouteDestinationStub },
        ]),
        { provide: LaunchDarklyService, useValue: {} },
      ],
    });
    const globalStore = TestBed.inject(GlobalStore);
    globalStore.setFeatureFlags({ [RELEASE_1C_WRITE_OFF_FEATURE_FLAG]: true });
    globalStore.setUserState(FINES_ACC_WRITE_OFF_ENTRY_MOCK.userState);
    vi.spyOn(TestBed.inject(OpalFines), 'getDefendantAccountHeadingData').mockReturnValue(
      of(FINES_ACC_WRITE_OFF_ENTRY_MOCK.accountHeading),
    );
  });

  afterEach(() => vi.restoreAllMocks());

  it.each([selectType, denied])('registers %s once using the inherited Write Off permission', (destination) => {
    expect(FINES_PERMISSIONS['write-off']).toBe(29);
    expect(writeOffRoutes.filter((route) => route.path === `${root}/${destination}`)).toEqual([
      expect.objectContaining({ loadComponent: expect.any(Function) }),
    ]);
  });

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
    async ({ type, destination, heading }) => {
      setActiveAccount(accountId);
      const harness = await RouterTestingHarness.create();
      const router = TestBed.inject(Router);
      const radioSelector = `input[type="radio"][value="${type}"]`;
      const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
      await openFromImpositions(harness);

      harness.routeNativeElement!.querySelector<HTMLInputElement>(radioSelector)!.click();
      harness.routeNativeElement!.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
      await vi.waitFor(() => expect(router.url).toBe(`${accountUrl}/${root}/${destination}`));
      expect(confirm).not.toHaveBeenCalled();

      harness.detectChanges();
      expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe(heading);
      expect(TestBed.inject(Title).getTitle()).toBe(`OPAL - ${heading}`);
      const backLink = harness.routeNativeElement!.querySelector<HTMLAnchorElement>('a.govuk-back-link')!;
      expect(backLink.getAttribute('href')).toBe(selectTypeUrl);
      backLink.click();
      await vi.waitFor(() => expect(router.url).toBe(selectTypeUrl));
      harness.detectChanges();

      expect(harness.routeNativeElement!.querySelector<HTMLInputElement>(radioSelector)?.checked).toBe(true);
    },
  );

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

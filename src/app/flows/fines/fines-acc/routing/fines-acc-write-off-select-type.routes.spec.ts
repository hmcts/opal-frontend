import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter, Router, RouterLink } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { LaunchDarklyService } from '@hmcts/opal-frontend-common/services/launch-darkly-service';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RELEASE_1C_WRITE_OFF_FEATURE_FLAG } from '../../constants/release-feature-flags.constant';
import { FINES_ACCOUNT_STATE } from '../constants/fines-acc-state.constant';
import { FinesAccountStore } from '../stores/fines-acc.store';
import { FINES_ACC_WRITE_OFF_ROUTING_PATHS } from './constants/fines-acc-write-off-routing-paths.constant';
import { routing } from './fines-acc.routes';

@Component({ template: '' })
class RouteDestinationStub {}

@Component({ imports: [RouterLink], template: '<a routerLink="../../select/type">Back</a>' })
class WriteOffNextStepStub {}

describe('Select Write Off Type route', () => {
  const accountId = 77;
  const otherAccountId = 88;
  const { root, selectType, selectImpositions, amount } = FINES_ACC_WRITE_OFF_ROUTING_PATHS;
  const accountUrl = `/fines/account/defendant/${accountId}`;
  const detailsUrl = `${accountUrl}/details`;
  const impositionsUrl = `${detailsUrl}#impositions`;
  const selectTypeUrl = `${accountUrl}/${root}/${selectType}`;
  const defendantRoute = routing.find(({ path }) => path === 'defendant/:accountId');
  const journeyRoutes = defendantRoute?.children?.find(({ path }) => path === '')?.children ?? [];
  const writeOffRoutes = journeyRoutes.filter(({ path }) => path === `${root}/${selectType}`);

  function setActiveAccount(activeAccountId: number): void {
    TestBed.inject(FinesAccountStore).setAccountState({
      ...FINES_ACCOUNT_STATE,
      account_id: activeAccountId,
      account_number: 'TEST-77',
      party_name: 'Example defendant',
      party_type: 'Person',
    });
  }

  async function openFromImpositions(harness: RouterTestingHarness): Promise<void> {
    await harness.navigateByUrl(impositionsUrl);
    await harness.navigateByUrl(selectTypeUrl);
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          {
            path: 'fines/account/defendant/:accountId',
            children: [
              { path: 'details', component: RouteDestinationStub },
              { path: `${root}/${selectImpositions}`, component: WriteOffNextStepStub },
              { path: `${root}/${amount}`, component: WriteOffNextStepStub },
              { path: '', children: writeOffRoutes },
            ],
          },
          { path: 'access-denied', component: RouteDestinationStub },
        ]),
        { provide: LaunchDarklyService, useValue: {} },
      ],
    });
    TestBed.inject(GlobalStore).setFeatureFlags({ [RELEASE_1C_WRITE_OFF_FEATURE_FLAG]: true });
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

  it.each([
    { type: 'full', destination: 'amount/full' },
    { type: 'partial', destination: 'select/impositions' },
  ])(
    'opens $destination for $type and restores the choice via the in-page Back link',
    async ({ type, destination }) => {
      setActiveAccount(accountId);
      const harness = await RouterTestingHarness.create();
      const router = TestBed.inject(Router);
      const radioSelector = `input[type="radio"][value="${type}"]`;
      await openFromImpositions(harness);

      harness.routeNativeElement!.querySelector<HTMLInputElement>(radioSelector)!.click();
      harness.routeNativeElement!.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
      await vi.waitFor(() => expect(router.url).toBe(`${accountUrl}/${root}/${destination}`));

      harness.detectChanges();
      harness.routeNativeElement!.querySelector<HTMLAnchorElement>('a')!.click();
      await vi.waitFor(() => expect(router.url).toBe(selectTypeUrl));
      harness.detectChanges();

      expect(harness.routeNativeElement!.querySelector<HTMLInputElement>(radioSelector)?.checked).toBe(true);
    },
  );

  it('clears the choice when Cancel returns to same-account Impositions', async () => {
    setActiveAccount(accountId);
    const store = TestBed.inject(FinesAccountStore);
    const harness = await RouterTestingHarness.create();
    const router = TestBed.inject(Router);
    await openFromImpositions(harness);
    store.setWriteOffType('full');

    harness.routeNativeElement!.querySelector('a')!.click();
    await vi.waitFor(() => expect(router.url).toBe(impositionsUrl));

    expect(store.writeOffType()).toBeNull();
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

  it('keeps the choice through same-account refresh and drops it when the account changes', () => {
    setActiveAccount(accountId);
    const store = TestBed.inject(FinesAccountStore);
    store.setWriteOffType('partial');

    setActiveAccount(accountId);
    expect(store.writeOffType()).toBe('partial');

    setActiveAccount(otherAccountId);
    expect(store.writeOffType()).toBeNull();
  });

  it('drops the choice when the active account becomes a creditor with the same numeric ID', () => {
    setActiveAccount(accountId);
    const store = TestBed.inject(FinesAccountStore);
    store.setWriteOffType('partial');
    store.setAccountState({ ...store.getAccountState(), party_type: 'Minor Creditor', party_name: 'Example creditor' });
    expect(store.writeOffType()).toBeNull();
  });
});

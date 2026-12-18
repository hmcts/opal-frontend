import { FinesSuspenseItemActionRejectComponent } from '../fines-suspense-item-action-reject/fines-suspense-item-action-reject.component';
import { FINES_SUSPENSE_ITEM_HISTORY_MOCK } from '../mocks/fines-suspense-item-history.mock';
import { OPAL_FINES_SOURCE_MAPPINGS_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-source-mappings.mock';
import { OpalFinesSuspenseItemSummaryResponse } from '@services/fines/opal-fines-service/types/opal-fines-suspense-item-summary-response.type';
import { HttpErrorResponse } from '@angular/common/http';
import { Location } from '@angular/common';
import { provideLocationMocks } from '@angular/common/testing';
import { Subject } from 'rxjs';
import { OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK as BASE_SUMMARY } from '@services/fines/opal-fines-service/mocks/opal-fines-suspense-item-summary.mock';
import { OPAL_FINES_SUSPENSE_ITEM_SUMMARY_EMPTY_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-suspense-item-summary-empty.mock';
import { OpalUserService } from '@hmcts/opal-frontend-common/services/opal-user-service';
import { OPAL_USER_STATE_MOCK } from '@hmcts/opal-frontend-common/services/opal-user-service/mocks';
import { FINES_PERMISSIONS } from '@app/constants/fines-permissions.constant';
import { By } from '@angular/platform-browser';
import { AlphagovAccessibleAutocompleteComponent } from '@hmcts/opal-frontend-common/components/alphagov/alphagov-accessible-autocomplete';
import { FinesSuspenseItemComponent } from '../fines-suspense-item.component';
import { FinesSuspenseItemStore } from '../stores/fines-suspense-item.store';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-business-unit-ref-data.mock';
import { filter, firstValueFrom, of, throwError } from 'rxjs';
import { TestBed } from '@angular/core/testing';
import { Component } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { NavigationEnd, NavigationSkipped, provideRouter, Router, RouterLink } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FinesSuspenseItemSearchComponent } from '../fines-suspense-item-search/fines-suspense-item-search.component';
import { FinesSuspenseItemResultsComponent } from '../fines-suspense-item-results/fines-suspense-item-results.component';
import { FINES_SUSPENSE_ITEM_ACTIONS } from '../constants/fines-suspense-item-actions.constant';
import { routing } from './fines-suspense-item.routes';
import { finesRouting } from '../../routing/fines.routes';
import { FINES_ROUTING_PATHS } from '../../routing/constants/fines-routing-paths.constant';
import { RELEASE_1C_SUSPENSE_FEATURE_FLAG } from '../../constants/release-feature-flags.constant';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { LaunchDarklyService } from '@hmcts/opal-frontend-common/services/launch-darkly-service';
import { authGuard } from '@hmcts/opal-frontend-common/guards/auth';

const OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK = {
  ...BASE_SUMMARY,
  business_unit_details: {
    business_unit_id: OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK.refData[0].business_unit_id,
    business_unit_name: OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK.refData[0].business_unit_name,
  },
};

@Component({
  imports: [RouterLink],
  template: '<h1>Finance</h1><a routerLink="/fines/suspense-item/search">Manage Suspense Items</a>',
})
class TestFinanceComponent {}

describe('Suspense item navigation', () => {
  const getBusinessUnitsByPermission = vi.fn();
  const getLoggedInUserState = vi.fn();
  const clearCache = vi.fn();
  const getSuspenseItemSummary = vi.fn();
  const getSuspenseItemHistory = vi.fn();
  const getSourceMappings = vi.fn();
  beforeEach(() => {
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    clearCache.mockReset();
    getSuspenseItemHistory.mockReset().mockReturnValue(of(FINES_SUSPENSE_ITEM_HISTORY_MOCK));
    getSourceMappings.mockReset().mockReturnValue(of(OPAL_FINES_SOURCE_MAPPINGS_MOCK));
    getSuspenseItemSummary.mockReset().mockReturnValue(of(OPAL_FINES_SUSPENSE_ITEM_SUMMARY_EMPTY_MOCK));
    getLoggedInUserState.mockReset();
    setUserPermissions([FINES_PERMISSIONS['view-suspense-items'], FINES_PERMISSIONS['manage-suspense-items']]);
    getBusinessUnitsByPermission.mockReset().mockReturnValue(of(OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK));
    TestBed.configureTestingModule({
      providers: [
        provideLocationMocks(),
        { provide: OpalUserService, useValue: { getLoggedInUserState } },
        {
          provide: OpalFines,
          useValue: {
            getBusinessUnitsByPermission,
            clearCache,
            getSuspenseItemSummary,
            getSuspenseItemHistory,
            getSourceMappings,
          },
        },
        provideRouter([
          {
            path: 'fines/suspense-item',
            component: FinesSuspenseItemComponent,
            children: routing,
          },
          { path: 'fines/dashboard/finance', component: TestFinanceComponent },
          { path: 'access-denied', component: TestFinanceComponent },
        ]),
      ],
    });
    getLoggedInUserState().subscribe((user: typeof OPAL_USER_STATE_MOCK) =>
      TestBed.inject(GlobalStore).setUserState(user),
    );
    getLoggedInUserState.mockClear();
    const unit = OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK.refData[0];
    TestBed.inject(FinesSuspenseItemStore).setSelectedBusinessUnit(unit.business_unit_id, unit.business_unit_name);
    TestBed.inject(FinesSuspenseItemStore).setSearchCriteria({
      businessUnitId: unit.business_unit_id,
      businessUnitName: unit.business_unit_name,
      reference: '1234',
    });
  });

  afterEach(() => vi.restoreAllMocks());

  function submitReference(harness: RouterTestingHarness, fieldId: string, value: string): void {
    const input = harness.routeNativeElement!.querySelector<HTMLInputElement>(`#${fieldId}`)!;
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    harness.detectChanges();
    harness
      .routeNativeElement!.querySelector('form')!
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  }

  function actionButton(page: HTMLElement, action: string): HTMLButtonElement {
    const labels: Record<string, string> = {
      [FINES_SUSPENSE_ITEM_ACTIONS.transferToDefendant]: 'Transfer to defendant',
      [FINES_SUSPENSE_ITEM_ACTIONS.transferToHmctsOrOther]: 'Transfer to HMCTS/Other',
      [FINES_SUSPENSE_ITEM_ACTIONS.repayToDefendant]: 'Repay to defendant',
      [FINES_SUSPENSE_ITEM_ACTIONS.repayToThirdParty]: 'Repay to third party',
      [FINES_SUSPENSE_ITEM_ACTIONS.reverse]: 'Reverse',
    };
    const button = Array.from(page.querySelectorAll<HTMLButtonElement>('button')).find(
      (candidate) => candidate.textContent?.trim() === labels[action],
    );
    expect(button).toBeDefined();
    return button!;
  }

  function setUserPermissions(permissionIds: number[]): void {
    const user = structuredClone(OPAL_USER_STATE_MOCK);
    user.business_unit_users = OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK.refData.map((unit) => ({
      business_unit_id: unit.business_unit_id,
      business_unit_user_id: `test-${unit.business_unit_id}`,
      permissions: permissionIds.map((permissionId) => ({
        permission_id: permissionId,
        permission_name: 'Test permission',
      })),
    }));
    getLoggedInUserState.mockReturnValue(of(user));
  }

  it('opens rejection through the management control and returns to the same item with its context retained', async () => {
    getSuspenseItemSummary.mockReturnValue(of(OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK));
    const harness = await RouterTestingHarness.create('/fines/suspense-item/search');
    const store = TestBed.inject(FinesSuspenseItemStore);
    submitReference(harness, 'fsis_suspense_reference_number', '1234');
    await harness.fixture.whenStable();
    harness.detectChanges();
    const criteria = store.searchCriteria();
    const link = actionButton(harness.routeNativeElement!, FINES_SUSPENSE_ITEM_ACTIONS.transferToDefendant);

    expect(link.textContent).toContain('Transfer to defendant');
    clearCache.mockClear();
    getBusinessUnitsByPermission.mockClear();
    link.click();
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(TestBed.inject(Router).url).toBe('/fines/suspense-item/1234/action-reject');
    expect(TestBed.inject(Title).getTitle()).toBe('OPAL - Cannot transfer, repay or reverse');
    expect(harness.routeNativeElement!.querySelectorAll('h1')).toHaveLength(1);
    expect(harness.routeNativeElement!.querySelector('h1')?.textContent).toContain(
      'You cannot transfer to the defendant from this suspense item',
    );
    expect(store.searchCriteria()).toEqual(criteria);
    expect(store.selectedBusinessUnitId()).toBe(criteria!.businessUnitId);
    expect(store.selectedBusinessUnitName()).toBe(criteria!.businessUnitName);
    expect(clearCache).not.toHaveBeenCalled();
    expect(getSuspenseItemSummary).toHaveBeenCalledOnce();
    expect(getBusinessUnitsByPermission).not.toHaveBeenCalled();
    expect(window.confirm).not.toHaveBeenCalled();
    expect(harness.routeNativeElement!.querySelector('.govuk-caption-l')?.textContent).toBe(
      `1234 – ${criteria!.businessUnitName}`,
    );
    expect(harness.routeNativeElement!.querySelector('p')?.textContent).toBe('There is no money to transfer.');

    const backLink = harness.routeNativeElement!.querySelector<HTMLAnchorElement>('opal-lib-govuk-cancel-link a')!;
    expect(backLink.textContent?.trim()).toBe('Go back');
    backLink.click();
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(TestBed.inject(Router).url).toBe('/fines/suspense-item/1234/results');
    expect(harness.routeNativeElement?.querySelector('app-fines-suspense-item-results-found')).not.toBeNull();
    expect(store.searchCriteria()).toEqual(criteria);
    expect(getSuspenseItemSummary).toHaveBeenLastCalledWith(criteria!.businessUnitId, '1234');
    expect(clearCache).toHaveBeenCalledExactlyOnceWith('suspenseItemSummaryCache$');
    expect(window.confirm).not.toHaveBeenCalled();
  });

  it.each(['0.00', '125.50'])(
    'opens all five management actions and returns to the same item with balance %s',
    async (balance) => {
      getSuspenseItemSummary.mockReturnValue(of({ ...OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK, balance }));
      const harness = await RouterTestingHarness.create('/fines/suspense-item/1234/results');
      const store = TestBed.inject(FinesSuspenseItemStore);
      const criteria = store.searchCriteria();
      const router = TestBed.inject(Router);
      const scenarios = [
        {
          action: FINES_SUSPENSE_ITEM_ACTIONS.transferToDefendant,
          label: 'Transfer to defendant',
          heading: 'You cannot transfer to the defendant from this suspense item',
          reason: 'There is no money to transfer.',
        },
        {
          action: FINES_SUSPENSE_ITEM_ACTIONS.transferToHmctsOrOther,
          label: 'Transfer to HMCTS/Other',
          heading: 'You cannot transfer to HMCTS/Other from this suspense item',
          reason: 'There is no money to transfer.',
        },
        {
          action: FINES_SUSPENSE_ITEM_ACTIONS.repayToDefendant,
          label: 'Repay to defendant',
          heading: 'You cannot repay to the defendant from this suspense item',
          reason: 'There is no money to repay.',
        },
        {
          action: FINES_SUSPENSE_ITEM_ACTIONS.repayToThirdParty,
          label: 'Repay to third party',
          heading: 'You cannot repay to a third party from this suspense item',
          reason: 'There is no money to repay.',
        },
        {
          action: FINES_SUSPENSE_ITEM_ACTIONS.reverse,
          label: 'Reverse',
          heading: 'You cannot reverse this suspense item',
          reason: 'There is no money to reverse.',
        },
      ];
      for (const [index, { action, label, heading, reason }] of scenarios.entries()) {
        for (const scenario of scenarios) actionButton(harness.routeNativeElement!, scenario.action);
        const link = actionButton(harness.routeNativeElement!, action);
        expect(link.textContent?.trim()).toBe(label);
        link.click();
        // The store is updated synchronously, before Angular activates the destination.
        expect(store.selectedAction()).toBe(action);
        await harness.fixture.whenStable();
        harness.detectChanges();
        expect(router.url).toBe('/fines/suspense-item/1234/action-reject');
        expect(TestBed.inject(Title).getTitle()).toBe('OPAL - Cannot transfer, repay or reverse');
        const page = harness.routeNativeElement!;
        expect(page.querySelectorAll('h1')).toHaveLength(1);
        expect(page.querySelector('h1')?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
          `1234 – ${criteria!.businessUnitName} ${heading}`,
        );
        expect(page.querySelector('p')?.textContent).toBe(reason);
        expect(getSuspenseItemSummary).toHaveBeenCalledTimes(index + 1);
        expect(store.searchCriteria()).toEqual(criteria);
        expect(store.selectedBusinessUnitId()).toBe(criteria!.businessUnitId);
        expect(store.selectedBusinessUnitName()).toBe(criteria!.businessUnitName);
        page.querySelector<HTMLAnchorElement>('opal-lib-govuk-cancel-link a')!.click();
        await harness.fixture.whenStable();
        harness.detectChanges();
        expect(router.url).toBe('/fines/suspense-item/1234/results');
        expect(store.selectedAction()).toBe(action);
        expect(store.searchCriteria()).toEqual(criteria);
      }
      expect(window.confirm).not.toHaveBeenCalled();
    },
  );

  it.each([
    { page: 'search', fieldId: 'fsis_suspense_reference_number', reference: '5678' },
    { page: '1234/results', fieldId: 'fsir_suspense_reference_number', reference: '1234' },
  ])('clears the previous action on a submitted search from $page', async ({ page, fieldId, reference }) => {
    const harness = await RouterTestingHarness.create(`/fines/suspense-item/${page}`);
    const store = TestBed.inject(FinesSuspenseItemStore);
    store.setSelectedAction(FINES_SUSPENSE_ITEM_ACTIONS.reverse);
    submitReference(harness, fieldId, reference);
    expect(store.selectedAction()).toBeNull();
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe(`/fines/suspense-item/${reference}/results`);
    expect(store.selectedAction()).toBeNull();
  });

  describe.each(['0.00', '125.50'])('action rejection for balance %s', (balance) => {
    it.each([
      ['Transfer to defendant', FINES_SUSPENSE_ITEM_ACTIONS.transferToDefendant],
      ['Transfer to HMCTS/Other', FINES_SUSPENSE_ITEM_ACTIONS.transferToHmctsOrOther],
      ['Repay to defendant', FINES_SUSPENSE_ITEM_ACTIONS.repayToDefendant],
      ['Repay to third party', FINES_SUSPENSE_ITEM_ACTIONS.repayToThirdParty],
      ['Reverse', FINES_SUSPENSE_ITEM_ACTIONS.reverse],
    ])('opens the rejection page through the real router after clicking %s', async (label, action) => {
      const user = structuredClone(OPAL_USER_STATE_MOCK);
      user.business_unit_users = [
        {
          ...user.business_unit_users[0],
          business_unit_id: OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK.business_unit_details.business_unit_id,
          permissions: [
            { permission_id: FINES_PERMISSIONS['manage-suspense-items'], permission_name: 'Manage suspense items' },
          ],
        },
      ];
      getLoggedInUserState.mockReturnValue(of(user));
      TestBed.inject(GlobalStore).setUserState(user);
      TestBed.inject(FinesSuspenseItemStore).setSearchCriteria({
        businessUnitId: OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK.business_unit_details.business_unit_id,
        businessUnitName: OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK.business_unit_details.business_unit_name,
        reference: '1234',
      });
      getSuspenseItemSummary.mockReturnValue(of({ ...OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK, balance }));
      const harness = await RouterTestingHarness.create('/fines/suspense-item/1234/results');
      expect(harness.routeNativeElement!.querySelector('#suspense-item-balance')?.textContent).toContain(`£${balance}`);
      harness.routeNativeElement!.querySelector<HTMLButtonElement>('.moj-button-menu__toggle-button')!.click();
      harness.detectChanges();
      const button = Array.from(harness.routeNativeElement!.querySelectorAll('button')).find(
        (item) => item.textContent?.trim() === label,
      )!;

      button.click();
      await harness.fixture.whenStable();
      harness.detectChanges();

      expect(TestBed.inject(Router).url).toBe('/fines/suspense-item/1234/action-reject');
      expect(harness.routeDebugElement!.query(By.directive(FinesSuspenseItemActionRejectComponent))).not.toBeNull();
      expect(TestBed.inject(Title).getTitle()).toContain('Cannot transfer, repay or reverse');
      expect(TestBed.inject(FinesSuspenseItemStore).selectedAction()).toBe(action);
      expect(getSuspenseItemSummary).toHaveBeenCalledOnce();
    });
  });

  it.each(['missing search', 'different reference', 'missing action'])(
    'returns the rejection URL to Search with %s',
    async (context) => {
      setUserPermissions([FINES_PERMISSIONS['manage-suspense-items']]);
      const store = TestBed.inject(FinesSuspenseItemStore);
      store.setSelectedAction(FINES_SUSPENSE_ITEM_ACTIONS.reverse);
      if (context === 'missing search') {
        store.resetStore();
      } else if (context === 'different reference') {
        store.setSearchCriteria({ businessUnitId: 22, businessUnitName: 'Test BU', reference: '5678' });
        store.setSelectedAction(FINES_SUSPENSE_ITEM_ACTIONS.reverse);
      } else {
        store.setSearchCriteria({ businessUnitId: 22, businessUnitName: 'Test BU', reference: '1234' });
      }

      const harness = await RouterTestingHarness.create('/fines/suspense-item/1234/action-reject');

      expect(TestBed.inject(Router).url).toBe('/fines/suspense-item/search');
      expect(harness.routeDebugElement!.query(By.directive(FinesSuspenseItemActionRejectComponent))).toBeNull();
      expect(getSuspenseItemSummary).not.toHaveBeenCalled();
    },
  );

  it.each(['view only', 'manage another BU', 'no roles'])('denies direct rejection access with %s', async (access) => {
    const user = structuredClone(OPAL_USER_STATE_MOCK);
    user.business_unit_users =
      access === 'no roles'
        ? []
        : [
            {
              ...user.business_unit_users[0],
              business_unit_id: access === 'manage another BU' ? 35 : 22,
              permissions: [
                {
                  permission_id:
                    access === 'view only'
                      ? FINES_PERMISSIONS['view-suspense-items']
                      : FINES_PERMISSIONS['manage-suspense-items'],
                  permission_name: 'Test permission',
                },
              ],
            },
          ];
    getLoggedInUserState.mockReturnValue(of(user));
    TestBed.inject(FinesSuspenseItemStore).setSearchCriteria({
      businessUnitId: 22,
      businessUnitName: 'Test BU',
      reference: '1234',
    });
    TestBed.inject(FinesSuspenseItemStore).setSelectedAction(FINES_SUSPENSE_ITEM_ACTIONS.reverse);

    const harness = await RouterTestingHarness.create('/fines/suspense-item/1234/action-reject');

    expect(TestBed.inject(Router).url).toBe('/access-denied');
    expect(harness.routeDebugElement!.query(By.directive(FinesSuspenseItemActionRejectComponent))).toBeNull();
    expect(getSuspenseItemSummary).not.toHaveBeenCalled();
  });

  it.each(['results', 'action-reject'])('redirects a direct %s URL without context to Search', async (page) => {
    TestBed.inject(FinesSuspenseItemStore).resetStore();
    const harness = await RouterTestingHarness.create(`/fines/suspense-item/1234/${page}`);
    expect(TestBed.inject(Router).url).toBe('/fines/suspense-item/search');
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Search for suspense item');
    expect(getSuspenseItemSummary).not.toHaveBeenCalled();
    expect(harness.routeNativeElement?.querySelector('opal-lib-govuk-cancel-link')?.textContent).not.toContain(
      'Go back',
    );
  });

  it.each(['results', 'action-reject'])('requires a submitted search for %s even with a draft BU', async (page) => {
    const store = TestBed.inject(FinesSuspenseItemStore);
    const unit = OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK.refData[0];
    store.resetStore();
    store.setSelectedBusinessUnit(unit.business_unit_id, unit.business_unit_name);

    const harness = await RouterTestingHarness.create(`/fines/suspense-item/1234/${page}`);

    expect(TestBed.inject(Router).url).toBe('/fines/suspense-item/search');
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Search for suspense item');
    expect(store.selectedBusinessUnitId()).toBe(unit.business_unit_id);
    expect(getSuspenseItemSummary).not.toHaveBeenCalled();
    expect(harness.routeNativeElement?.querySelector('opal-lib-govuk-cancel-link')?.textContent).not.toContain(
      'Go back',
    );
  });

  it.each([
    { page: 'results', rejection: false, sameReference: false },
    { page: 'results', rejection: false, sameReference: true },
    { page: 'action-reject', rejection: true, sameReference: false },
    { page: 'action-reject', rejection: true, sameReference: true },
  ])(
    'uses the latest complete search through Back/Forward to $page (same reference: $sameReference)',
    async ({ page, rejection, sameReference }) => {
      if (rejection) {
        getSuspenseItemSummary.mockReturnValue(of(OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK));
      }
      const harness = await RouterTestingHarness.create('/fines/suspense-item/search');
      const router = TestBed.inject(Router);
      const location = TestBed.inject(Location);
      const store = TestBed.inject(FinesSuspenseItemStore);
      const [firstUnit, secondUnit] = OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK.refData;
      const secondReference = sameReference ? '1234' : '5678';
      // The harness starts routing explicitly; real application startup installs this listener.
      router.setUpLocationChangeListener();

      const navigateHistory = async (direction: 'back' | 'forward'): Promise<void> => {
        const finished = firstValueFrom(
          router.events.pipe(filter((event) => event instanceof NavigationEnd || event instanceof NavigationSkipped)),
        );
        location[direction]();
        await finished;
        await harness.fixture.whenStable();
        harness.detectChanges();
      };

      submitReference(harness, 'fsis_suspense_reference_number', '1234');
      await harness.fixture.whenStable();
      harness.detectChanges();
      if (rejection) {
        actionButton(harness.routeNativeElement!, FINES_SUSPENSE_ITEM_ACTIONS.transferToDefendant).click();
        await harness.fixture.whenStable();
        harness.detectChanges();
        expect(router.url).toBe('/fines/suspense-item/1234/action-reject');
        await harness.navigateByUrl('/fines/suspense-item/search');
      } else {
        harness.routeNativeElement!.querySelector<HTMLAnchorElement>('opal-lib-govuk-back-link a')!.click();
      }
      await harness.fixture.whenStable();
      harness.detectChanges();
      const autocomplete: AlphagovAccessibleAutocompleteComponent = harness.routeDebugElement!.query(
        By.directive(AlphagovAccessibleAutocompleteComponent),
      ).componentInstance;
      autocomplete.getControl.setValue(secondUnit.business_unit_id);
      submitReference(harness, 'fsis_suspense_reference_number', secondReference);
      await harness.fixture.whenStable();
      harness.detectChanges();
      expect(getSuspenseItemSummary.mock.calls).toEqual([
        [firstUnit.business_unit_id, '1234'],
        [secondUnit.business_unit_id, secondReference],
      ]);

      await navigateHistory('back');
      expect(router.url).toBe('/fines/suspense-item/search');
      await navigateHistory('back');

      if (sameReference && !rejection) {
        expect(router.url).toBe(`/fines/suspense-item/1234/${page}`);
        expect(getSuspenseItemSummary).toHaveBeenCalledTimes(rejection ? 2 : 3);
        expect(harness.routeNativeElement?.querySelector('.govuk-caption-l')?.textContent).toBe(
          secondUnit.business_unit_name,
        );
      } else {
        expect(router.url).toBe('/fines/suspense-item/search');
        expect(getSuspenseItemSummary).toHaveBeenCalledTimes(2);
        expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Search for suspense item');
        expect(harness.routeNativeElement?.textContent).not.toContain('You cannot transfer to the defendant');
      }
      expect(store.selectedBusinessUnitId()).toBe(secondUnit.business_unit_id);
      expect(store.searchCriteria()).toEqual({
        businessUnitId: secondUnit.business_unit_id,
        businessUnitName: secondUnit.business_unit_name,
        reference: secondReference,
      });

      await navigateHistory('forward');
      await navigateHistory('forward');
      expect(router.url).toBe(`/fines/suspense-item/${secondReference}/results`);
      expect(getSuspenseItemSummary).toHaveBeenLastCalledWith(secondUnit.business_unit_id, secondReference);
      expect(window.confirm).not.toHaveBeenCalled();
    },
  );

  it('returns an older results reference to Search after a results-page retry', async () => {
    const harness = await RouterTestingHarness.create('/fines/suspense-item/1234/results');
    submitReference(harness, 'fsir_suspense_reference_number', '5678');
    await harness.fixture.whenStable();

    await harness.navigateByUrl('/fines/suspense-item/1234/results');

    expect(TestBed.inject(Router).url).toBe('/fines/suspense-item/search');
    expect(getSuspenseItemSummary).toHaveBeenCalledTimes(2);
    expect(TestBed.inject(FinesSuspenseItemStore).searchCriteria()?.reference).toBe('5678');
  });

  it('uses the normalised reference for the URL and API on initial search and same-reference retry', async () => {
    const harness = await RouterTestingHarness.create('/fines/suspense-item/search');
    const businessUnitId = TestBed.inject(FinesSuspenseItemStore).selectedBusinessUnitId();
    submitReference(harness, 'fsis_suspense_reference_number', '001234');
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(TestBed.inject(Router).url).toBe('/fines/suspense-item/1234/results');
    expect(getSuspenseItemSummary).toHaveBeenCalledExactlyOnceWith(businessUnitId, '1234');
    expect(harness.routeNativeElement!.querySelector<HTMLInputElement>('#fsir_suspense_reference_number')!.value).toBe(
      '1234',
    );

    submitReference(harness, 'fsir_suspense_reference_number', '0001234');
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(TestBed.inject(Router).url).toBe('/fines/suspense-item/1234/results');
    expect(getSuspenseItemSummary).toHaveBeenCalledTimes(2);
    expect(getSuspenseItemSummary).toHaveBeenLastCalledWith(businessUnitId, '1234');
    expect(harness.routeNativeElement!.querySelector<HTMLInputElement>('#fsir_suspense_reference_number')!.value).toBe(
      '1234',
    );
    expect(window.confirm).not.toHaveBeenCalled();
  });

  it.each([
    { url: '/fines/suspense-item/search', fieldId: 'fsis_suspense_reference_number', requests: 0 },
    { url: '/fines/suspense-item/1234/results', fieldId: 'fsir_suspense_reference_number', requests: 1 },
  ])('blocks an all-zero reference on $url without a lookup', async ({ url, fieldId, requests }) => {
    const harness = await RouterTestingHarness.create(url);
    submitReference(harness, fieldId, '0000');
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(TestBed.inject(Router).url).toBe(url);
    expect(getSuspenseItemSummary).toHaveBeenCalledTimes(requests);
    expect(harness.routeNativeElement!.querySelector<HTMLInputElement>(`#${fieldId}`)!.value).toBe('');
    expect(harness.routeNativeElement!.querySelector('.govuk-error-summary')?.textContent).toContain(
      'Enter suspense reference number',
    );
  });

  describe.each([
    {
      page: 'search',
      url: '/fines/suspense-item/search',
      fieldId: 'fsis_suspense_reference_number',
      initialRequests: 0,
    },
    {
      page: 'results',
      url: '/fines/suspense-item/1234/results',
      fieldId: 'fsir_suspense_reference_number',
      initialRequests: 1,
    },
  ])('repeat submissions from $page', ({ url, fieldId, initialRequests }) => {
    it.each([false, true])(
      'finishes the first search and ignores a pending repeat (reference edited: %s)',
      async (edited) => {
        const harness = await RouterTestingHarness.create(url);
        const businessUnitId = TestBed.inject(FinesSuspenseItemStore).selectedBusinessUnitId();
        const pending = new Subject<typeof OPAL_FINES_SUSPENSE_ITEM_SUMMARY_EMPTY_MOCK>();
        getSuspenseItemSummary.mockReturnValueOnce(pending);

        submitReference(harness, fieldId, '5678');
        await vi.waitFor(() => expect(getSuspenseItemSummary).toHaveBeenCalledTimes(initialRequests + 1));
        if (edited) {
          const input = harness.routeNativeElement!.querySelector<HTMLInputElement>(`#${fieldId}`)!;
          input.value = '9999';
          input.dispatchEvent(new Event('input', { bubbles: true }));
          harness.detectChanges();
        }
        harness
          .routeNativeElement!.querySelector('form')!
          .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

        pending.next(OPAL_FINES_SUSPENSE_ITEM_SUMMARY_EMPTY_MOCK);
        pending.complete();
        await harness.fixture.whenStable();
        harness.detectChanges();

        expect(TestBed.inject(Router).url).toBe('/fines/suspense-item/5678/results');
        expect(getSuspenseItemSummary).toHaveBeenCalledTimes(initialRequests + 1);
        expect(getSuspenseItemSummary).toHaveBeenLastCalledWith(businessUnitId, '5678');
        expect(window.confirm).not.toHaveBeenCalled();
        expect(TestBed.inject(FinesSuspenseItemStore).unsavedChanges()).toBe(false);

        submitReference(harness, 'fsir_suspense_reference_number', '9999');
        await harness.fixture.whenStable();
        expect(TestBed.inject(Router).url).toBe('/fines/suspense-item/9999/results');
        expect(getSuspenseItemSummary).toHaveBeenCalledTimes(initialRequests + 2);
        expect(getSuspenseItemSummary).toHaveBeenLastCalledWith(businessUnitId, '9999');
        expect(window.confirm).not.toHaveBeenCalled();
      },
    );
  });

  it.each([false, true])(
    'retains unsearched edits after a same-reference retry (repeat submitted: %s)',
    async (resubmit) => {
      const harness = await RouterTestingHarness.create('/fines/suspense-item/1234/results');
      const pending = new Subject<typeof OPAL_FINES_SUSPENSE_ITEM_SUMMARY_EMPTY_MOCK>();
      getSuspenseItemSummary.mockReturnValueOnce(pending);

      submitReference(harness, 'fsir_suspense_reference_number', '1234');
      await vi.waitFor(() => expect(getSuspenseItemSummary).toHaveBeenCalledTimes(2));
      const input = harness.routeNativeElement!.querySelector<HTMLInputElement>('#fsir_suspense_reference_number')!;
      input.value = '5678';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      harness.detectChanges();
      if (resubmit) {
        harness
          .routeNativeElement!.querySelector('form')!
          .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      }

      pending.next(OPAL_FINES_SUSPENSE_ITEM_SUMMARY_EMPTY_MOCK);
      pending.complete();
      await harness.fixture.whenStable();
      harness.detectChanges();

      expect(TestBed.inject(Router).url).toBe('/fines/suspense-item/1234/results');
      expect(getSuspenseItemSummary).toHaveBeenCalledTimes(2);
      expect(input.value).toBe('5678');
      expect(TestBed.inject(FinesSuspenseItemStore).unsavedChanges()).toBe(true);
      await TestBed.inject(Router).navigateByUrl('/fines/suspense-item/search');
      expect(window.confirm).toHaveBeenCalledOnce();
      expect(TestBed.inject(Router).url).toBe('/fines/suspense-item/1234/results');

      submitReference(harness, 'fsir_suspense_reference_number', '5678');
      await harness.fixture.whenStable();
      expect(TestBed.inject(Router).url).toBe('/fines/suspense-item/5678/results');
      expect(getSuspenseItemSummary).toHaveBeenCalledTimes(3);
      expect(TestBed.inject(FinesSuspenseItemStore).unsavedChanges()).toBe(false);
      expect(window.confirm).toHaveBeenCalledOnce();
    },
  );

  it.each([false, true])(
    'uses the submitted BU after an edit during a pending permission check (BU cleared: %s)',
    async (clearSelection) => {
      const harness = await RouterTestingHarness.create('/fines/suspense-item/search');
      const [submittedUnit, amendedUnit] = OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK.refData;
      const pendingPermissions = new Subject<typeof OPAL_USER_STATE_MOCK>();
      getLoggedInUserState.mockReturnValueOnce(pendingPermissions);

      submitReference(harness, 'fsis_suspense_reference_number', '1234');
      await vi.waitFor(() => expect(getLoggedInUserState).toHaveBeenCalledTimes(2));
      expect(getSuspenseItemSummary).not.toHaveBeenCalled();
      const autocomplete: AlphagovAccessibleAutocompleteComponent = harness.routeDebugElement!.query(
        By.directive(AlphagovAccessibleAutocompleteComponent),
      ).componentInstance;
      autocomplete.getControl.setValue(clearSelection ? null : amendedUnit.business_unit_id);
      const user = structuredClone(OPAL_USER_STATE_MOCK);
      user.business_unit_users[0].permissions = [
        { permission_id: FINES_PERMISSIONS['view-suspense-items'], permission_name: 'View suspense items' },
      ];
      pendingPermissions.next(user);
      pendingPermissions.complete();
      await harness.fixture.whenStable();
      harness.detectChanges();

      expect(getSuspenseItemSummary).toHaveBeenCalledExactlyOnceWith(submittedUnit.business_unit_id, '1234');
      expect(TestBed.inject(FinesSuspenseItemStore).selectedBusinessUnitId()).toBe(submittedUnit.business_unit_id);
      expect(harness.routeNativeElement!.querySelector('.govuk-body-s strong')?.textContent).toBe(
        submittedUnit.business_unit_name,
      );

      harness.routeNativeElement!.querySelector<HTMLAnchorElement>('opal-lib-govuk-back-link a')!.click();
      await harness.fixture.whenStable();
      harness.detectChanges();
      const nextAutocomplete: AlphagovAccessibleAutocompleteComponent = harness.routeDebugElement!.query(
        By.directive(AlphagovAccessibleAutocompleteComponent),
      ).componentInstance;
      nextAutocomplete.getControl.setValue(amendedUnit.business_unit_id);
      submitReference(harness, 'fsis_suspense_reference_number', '5678');
      await harness.fixture.whenStable();
      expect(getSuspenseItemSummary).toHaveBeenLastCalledWith(amendedUnit.business_unit_id, '5678');
    },
  );

  it.each([false, true])(
    'retains the amended BU and allows another search after failure (permission check failed: %s)',
    async (permissionFailure) => {
      const harness = await RouterTestingHarness.create('/fines/suspense-item/search');
      const store = TestBed.inject(FinesSuspenseItemStore);
      const amendedUnit = OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK.refData[1];
      const pendingPermissions = new Subject<typeof OPAL_USER_STATE_MOCK>();
      const pendingSummary = new Subject<typeof OPAL_FINES_SUSPENSE_ITEM_SUMMARY_EMPTY_MOCK>();
      getLoggedInUserState.mockReturnValueOnce(pendingPermissions);
      getSuspenseItemSummary.mockReturnValueOnce(pendingSummary);

      submitReference(harness, 'fsis_suspense_reference_number', '1234');
      await vi.waitFor(() => expect(getLoggedInUserState).toHaveBeenCalledTimes(2));
      const autocomplete: AlphagovAccessibleAutocompleteComponent = harness.routeDebugElement!.query(
        By.directive(AlphagovAccessibleAutocompleteComponent),
      ).componentInstance;
      autocomplete.getControl.setValue(amendedUnit.business_unit_id);
      if (permissionFailure) {
        pendingPermissions.error(new HttpErrorResponse({ status: 500 }));
      } else {
        const user = structuredClone(OPAL_USER_STATE_MOCK);
        user.business_unit_users[0].permissions = [
          { permission_id: FINES_PERMISSIONS['view-suspense-items'], permission_name: 'View suspense items' },
        ];
        pendingPermissions.next(user);
        pendingPermissions.complete();
        await vi.waitFor(() => expect(getSuspenseItemSummary).toHaveBeenCalledOnce());
        pendingSummary.error(new HttpErrorResponse({ status: 500 }));
      }
      await harness.fixture.whenStable();
      harness.detectChanges();

      expect(TestBed.inject(Router).url).toBe('/fines/suspense-item/search');
      expect(store.selectedBusinessUnitId()).toBe(amendedUnit.business_unit_id);
      expect(store.searchCriteria()?.reference).toBe('1234');
      expect(store.unsavedChanges()).toBe(true);
      expect(autocomplete.getControl.value).toBe(amendedUnit.business_unit_id);

      getSuspenseItemSummary.mockReset().mockReturnValue(of(OPAL_FINES_SUSPENSE_ITEM_SUMMARY_EMPTY_MOCK));
      submitReference(harness, 'fsis_suspense_reference_number', '5678');
      await harness.fixture.whenStable();
      expect(TestBed.inject(Router).url).toBe('/fines/suspense-item/5678/results');
      expect(getSuspenseItemSummary).toHaveBeenCalledExactlyOnceWith(amendedUnit.business_unit_id, '5678');
      expect(store.unsavedChanges()).toBe(false);
    },
  );

  it.each([
    {
      outcome: 'not-found',
      summary: OPAL_FINES_SUSPENSE_ITEM_SUMMARY_EMPTY_MOCK,
      heading: 'Suspense item not found',
    },
    {
      outcome: 'found',
      summary: OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK,
      heading: `${OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK.business_unit_details.business_unit_name} 1234`,
    },
  ])(
    'uses the submitted BU for $outcome results and retries after an in-flight BU edit',
    async ({ summary, heading }) => {
      const [submittedUnit, amendedUnit] = OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK.refData;
      const store = TestBed.inject(FinesSuspenseItemStore);
      const pending = new Subject<OpalFinesSuspenseItemSummaryResponse>();
      getSuspenseItemSummary.mockReturnValueOnce(pending);
      const harness = await RouterTestingHarness.create('/fines/suspense-item/search');

      submitReference(harness, 'fsis_suspense_reference_number', '1234');
      await vi.waitFor(() =>
        expect(getSuspenseItemSummary).toHaveBeenCalledExactlyOnceWith(submittedUnit.business_unit_id, '1234'),
      );
      const autocomplete: AlphagovAccessibleAutocompleteComponent = harness.routeDebugElement!.query(
        By.directive(AlphagovAccessibleAutocompleteComponent),
      ).componentInstance;
      autocomplete.getControl.setValue(amendedUnit.business_unit_id);
      expect(store.selectedBusinessUnitId()).toBe(amendedUnit.business_unit_id);

      pending.next(summary);
      pending.complete();
      await harness.fixture.whenStable();
      harness.detectChanges();

      expect(TestBed.inject(Router).url).toBe('/fines/suspense-item/1234/results');
      expect(harness.routeNativeElement!.querySelector('h1')?.textContent?.replace(/\s+/g, ' ').trim()).toBe(heading);
      expect(
        harness.routeNativeElement!.querySelector('app-fines-suspense-item-results-search-form strong')?.textContent,
      ).toBe(submittedUnit.business_unit_name);
      expect(store.selectedBusinessUnitId()).toBe(submittedUnit.business_unit_id);
      expect(store.selectedBusinessUnitName()).toBe(submittedUnit.business_unit_name);

      submitReference(harness, 'fsir_suspense_reference_number', '5678');
      await harness.fixture.whenStable();
      expect(getSuspenseItemSummary).toHaveBeenLastCalledWith(submittedUnit.business_unit_id, '5678');
    },
  );

  it('waits for the lookup and switches between found and empty successful summaries on retry', async () => {
    const pending = new Subject<OpalFinesSuspenseItemSummaryResponse>();
    getSuspenseItemSummary.mockReturnValueOnce(pending);
    const harness = await RouterTestingHarness.create('/fines/suspense-item/search');
    submitReference(harness, 'fsis_suspense_reference_number', '1234');
    await vi.waitFor(() => expect(getSuspenseItemSummary).toHaveBeenCalledOnce());
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).not.toContain('Suspense item not found');
    pending.next(OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK);
    pending.complete();
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      `${OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK.business_unit_details.business_unit_name} 1234`,
    );
    expect(harness.routeNativeElement?.textContent).not.toContain('Suspense item not found');

    submitReference(harness, 'fsir_suspense_reference_number', '5678');
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Suspense item not found');
    expect(harness.routeNativeElement?.querySelector('app-fines-suspense-item-results-found')).toBeNull();
    expect(TestBed.inject(Router).url).toBe('/fines/suspense-item/5678/results');
    expect(TestBed.inject(FinesSuspenseItemStore).searchCriteria()?.reference).toBe('5678');

    getSuspenseItemSummary.mockReturnValueOnce(of(OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK));
    submitReference(harness, 'fsir_suspense_reference_number', '9999');
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      `${OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK.business_unit_details.business_unit_name} 1234`,
    );
    expect(harness.routeNativeElement?.textContent).not.toContain('Suspense item not found');
  });

  it.each([404, 500])('does not activate not-found results when the summary lookup fails with %s', async (status) => {
    const harness = await RouterTestingHarness.create('/fines/suspense-item/search');
    getSuspenseItemSummary.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status })));
    submitReference(harness, 'fsis_suspense_reference_number', '1234');
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(TestBed.inject(Router).url).toBe('/fines/suspense-item/search');
    expect(harness.routeNativeElement?.textContent).not.toContain('Suspense item not found');
    expect(TestBed.inject(FinesSuspenseItemStore).unsavedChanges()).toBe(true);

    await TestBed.inject(Router).navigateByUrl('/fines/dashboard/finance');
    expect(window.confirm).toHaveBeenCalledOnce();
    expect(TestBed.inject(Router).url).toBe('/fines/suspense-item/search');

    harness
      .routeNativeElement!.querySelector('form')!
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Suspense item not found');
    expect(TestBed.inject(Router).url).toBe('/fines/suspense-item/1234/results');
    expect(TestBed.inject(FinesSuspenseItemStore).unsavedChanges()).toBe(false);
    expect(window.confirm).toHaveBeenCalledOnce();
  });

  it.each([0, 500])(
    'opens rejection for the displayed item after a retry request fails with status %s',
    async (status) => {
      getSuspenseItemSummary.mockReturnValue(of(OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK));
      const harness = await RouterTestingHarness.create('/fines/suspense-item/1234/results');
      const store = TestBed.inject(FinesSuspenseItemStore);
      const previousCriteria = store.searchCriteria()!;
      getSuspenseItemSummary.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status })));

      submitReference(harness, 'fsir_suspense_reference_number', '5678');
      await harness.fixture.whenStable();
      harness.detectChanges();

      expect(TestBed.inject(Router).url).toBe('/fines/suspense-item/1234/results');
      expect(harness.routeNativeElement?.querySelector('app-fines-suspense-item-results-found')).not.toBeNull();
      expect(
        harness.routeNativeElement!.querySelector<HTMLInputElement>('#fsir_suspense_reference_number')!.value,
      ).toBe('5678');
      expect(store.unsavedChanges()).toBe(true);

      vi.mocked(window.confirm).mockReturnValue(true);
      actionButton(harness.routeNativeElement!, FINES_SUSPENSE_ITEM_ACTIONS.reverse).click();
      await harness.fixture.whenStable();
      harness.detectChanges();

      expect(window.confirm).toHaveBeenCalledOnce();
      expect(TestBed.inject(Router).url).toBe('/fines/suspense-item/1234/action-reject');
      expect(harness.routeNativeElement?.textContent).toContain('You cannot reverse this suspense item');
      expect(harness.routeNativeElement?.querySelector('.govuk-caption-l')?.textContent).toBe(
        `1234 – ${previousCriteria.businessUnitName}`,
      );
      expect(store.searchCriteria()).toEqual(previousCriteria);
      expect(getSuspenseItemSummary).toHaveBeenCalledTimes(2);

      harness.routeNativeElement!.querySelector<HTMLAnchorElement>('opal-lib-govuk-cancel-link a')!.click();
      await harness.fixture.whenStable();
      harness.detectChanges();

      expect(TestBed.inject(Router).url).toBe('/fines/suspense-item/1234/results');
      expect(getSuspenseItemSummary).toHaveBeenLastCalledWith(previousCriteria.businessUnitId, '1234');
      expect(store.searchCriteria()).toEqual(previousCriteria);
      expect(store.unsavedChanges()).toBe(false);
    },
  );

  it('restores the leave warning after a failed search on results and allows another attempt', async () => {
    const harness = await RouterTestingHarness.create('/fines/suspense-item/1234/results');
    getSuspenseItemSummary.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 500 })));
    submitReference(harness, 'fsir_suspense_reference_number', '5678');
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(TestBed.inject(Router).url).toBe('/fines/suspense-item/1234/results');
    expect(TestBed.inject(FinesSuspenseItemStore).unsavedChanges()).toBe(true);
    expect(harness.routeNativeElement!.querySelector<HTMLInputElement>('#fsir_suspense_reference_number')!.value).toBe(
      '5678',
    );

    await TestBed.inject(Router).navigateByUrl('/fines/dashboard/finance');
    expect(window.confirm).toHaveBeenCalledOnce();
    expect(TestBed.inject(Router).url).toBe('/fines/suspense-item/1234/results');

    harness
      .routeNativeElement!.querySelector('form')!
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(window.confirm).toHaveBeenCalledOnce();
    expect(TestBed.inject(Router).url).toBe('/fines/suspense-item/5678/results');
    expect(TestBed.inject(FinesSuspenseItemStore).unsavedChanges()).toBe(false);
  });

  describe.each([
    { destination: 'Finance', url: '/fines/dashboard/finance', retainsBusinessUnit: false },
    { destination: 'Search', url: '/fines/suspense-item/search', retainsBusinessUnit: true },
  ])('leaving results for $destination', ({ url, retainsBusinessUnit }) => {
    it.each([false, true])('confirms navigation after editing the reference (leave: %s)', async (leave) => {
      vi.mocked(window.confirm).mockReturnValue(leave);
      const resultsUrl = '/fines/suspense-item/1234/results';
      const harness = await RouterTestingHarness.create(resultsUrl);
      const store = TestBed.inject(FinesSuspenseItemStore);
      const businessUnitId = store.selectedBusinessUnitId();
      const businessUnitName = store.selectedBusinessUnitName();
      const input = harness.routeNativeElement!.querySelector<HTMLInputElement>('#fsir_suspense_reference_number')!;
      input.value = '5678';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      harness.detectChanges();

      await TestBed.inject(Router).navigateByUrl(url);
      harness.detectChanges();

      expect(window.confirm).toHaveBeenCalledOnce();
      expect(TestBed.inject(Router).url).toBe(leave ? url : resultsUrl);
      expect(store.selectedBusinessUnitId()).toBe(leave && !retainsBusinessUnit ? null : businessUnitId);
      expect(store.selectedBusinessUnitName()).toBe(leave && !retainsBusinessUnit ? null : businessUnitName);
      expect(getSuspenseItemSummary).toHaveBeenCalledOnce();
      if (!leave) {
        expect(input.value).toBe('5678');
        expect(store.unsavedChanges()).toBe(true);
      }
    });

    it('allows navigation without confirmation when the reference has not been edited', async () => {
      await RouterTestingHarness.create('/fines/suspense-item/1234/results');

      await TestBed.inject(Router).navigateByUrl(url);

      expect(window.confirm).not.toHaveBeenCalled();
      expect(TestBed.inject(Router).url).toBe(url);
    });
  });

  it('searches another reference on the reused results page while retaining the BU', async () => {
    const store = TestBed.inject(FinesSuspenseItemStore);
    const unit = OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK.refData[0];
    store.setSelectedBusinessUnit(unit.business_unit_id, unit.business_unit_name);
    const harness = await RouterTestingHarness.create('/fines/suspense-item/1234/results');
    const results = harness.routeDebugElement!.query(By.directive(FinesSuspenseItemResultsComponent)).componentInstance;

    submitReference(harness, 'fsir_suspense_reference_number', '5678');
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(TestBed.inject(Router).url).toBe('/fines/suspense-item/5678/results');
    expect(harness.routeDebugElement!.query(By.directive(FinesSuspenseItemResultsComponent)).componentInstance).toBe(
      results,
    );
    expect(harness.routeNativeElement!.querySelector<HTMLInputElement>('#fsir_suspense_reference_number')!.value).toBe(
      '5678',
    );
    expect(harness.routeNativeElement!.querySelector('.govuk-caption-l')?.textContent).toBe(unit.business_unit_name);
    expect(store.selectedBusinessUnitId()).toBe(unit.business_unit_id);
    expect(store.unsavedChanges()).toBe(false);
    expect(harness.routeNativeElement!.querySelector('h1')?.textContent).toBe('Suspense item not found');
    expect(getSuspenseItemSummary).toHaveBeenCalled();
  });

  it('requests the same reference again without an unsaved-change warning', async () => {
    const harness = await RouterTestingHarness.create('/fines/suspense-item/1234/results');
    submitReference(harness, 'fsir_suspense_reference_number', '1234');
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(TestBed.inject(Router).url).toBe('/fines/suspense-item/1234/results');
    expect(harness.routeNativeElement!.querySelector('h1')?.textContent).toBe('Suspense item not found');
    expect(TestBed.inject(FinesSuspenseItemStore).unsavedChanges()).toBe(false);
    expect(getSuspenseItemSummary).toHaveBeenCalledTimes(2);

    const input = harness.routeNativeElement!.querySelector<HTMLInputElement>('#fsir_suspense_reference_number')!;
    input.value = '5678';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    expect(TestBed.inject(FinesSuspenseItemStore).unsavedChanges()).toBe(true);
  });

  it('keeps invalid retry input on the current results page with validation feedback', async () => {
    const harness = await RouterTestingHarness.create('/fines/suspense-item/1234/results');
    submitReference(harness, 'fsir_suspense_reference_number', 'abc');
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(TestBed.inject(Router).url).toBe('/fines/suspense-item/1234/results');
    expect(harness.routeNativeElement!.querySelector('.govuk-error-summary')?.textContent).toContain(
      'Enter suspense reference number in the correct format',
    );
    expect(getSuspenseItemSummary).toHaveBeenCalledOnce();
  });

  describe.each([
    { page: 'search', url: '/fines/suspense-item/search' },
    { page: 'results with retained business-unit context', url: '/fines/suspense-item/1234/results' },
  ])('permissions for $page', ({ url }) => {
    it.each([FINES_PERMISSIONS['view-suspense-items'], FINES_PERMISSIONS['manage-suspense-items']])(
      'allows access with only permission %s',
      async (permissionId) => {
        setUserPermissions([permissionId]);
        const harness = await RouterTestingHarness.create();
        await harness.navigateByUrl(url);
        expect(TestBed.inject(Router).url).toBe(url);
      },
    );

    it.each([{ permissionIds: [] }, { permissionIds: [24] }])(
      'denies access with permissions %j before requesting business units or a summary',
      async ({ permissionIds }) => {
        setUserPermissions(permissionIds);
        const harness = await RouterTestingHarness.create();
        await harness.navigateByUrl(url);
        expect(TestBed.inject(Router).url).toBe('/access-denied');
        expect(getBusinessUnitsByPermission).not.toHaveBeenCalled();
        expect(getSuspenseItemSummary).not.toHaveBeenCalled();
      },
    );
  });

  it('rechecks permissions before requesting a summary when the same reference is searched again', async () => {
    const harness = await RouterTestingHarness.create('/fines/suspense-item/1234/results');
    expect(getSuspenseItemSummary).toHaveBeenCalledOnce();
    setUserPermissions([]);

    submitReference(harness, 'fsir_suspense_reference_number', '1234');
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(TestBed.inject(Router).url).toBe('/access-denied');
    expect(getSuspenseItemSummary).toHaveBeenCalledOnce();
  });

  it('returns to Search when rejection has a submitted search but no selected action', async () => {
    const harness = await RouterTestingHarness.create('/fines/suspense-item/1234/action-reject');
    expect(TestBed.inject(Router).url).toBe('/fines/suspense-item/search');
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Search for suspense item');
    expect(getSuspenseItemSummary).not.toHaveBeenCalled();
  });

  it('returns to Search when the rejection reference differs from the submitted search', async () => {
    TestBed.inject(FinesSuspenseItemStore).setSelectedAction(FINES_SUSPENSE_ITEM_ACTIONS.reverse);
    const harness = await RouterTestingHarness.create('/fines/suspense-item/9999/action-reject');
    expect(TestBed.inject(Router).url).toBe('/fines/suspense-item/search');
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Search for suspense item');
    expect(getSuspenseItemSummary).not.toHaveBeenCalled();
  });

  it.each(['missing', 'different'])('uses the submitted BU when the draft BU is %s', async (draft) => {
    const store = TestBed.inject(FinesSuspenseItemStore);
    const criteria = store.searchCriteria()!;
    store.setSelectedAction(FINES_SUSPENSE_ITEM_ACTIONS.reverse);
    store.setSelectedBusinessUnit(draft === 'missing' ? null : 9999, draft === 'missing' ? null : 'Other');
    const harness = await RouterTestingHarness.create('/fines/suspense-item/1234/action-reject');
    expect(TestBed.inject(Router).url).toBe('/fines/suspense-item/1234/action-reject');
    expect(harness.routeNativeElement?.querySelector('.govuk-caption-l')?.textContent).toBe(
      `${criteria.reference} – ${criteria.businessUnitName}`,
    );
    expect(harness.routeNativeElement?.textContent).toContain('You cannot reverse this suspense item');
    expect(getSuspenseItemSummary).not.toHaveBeenCalled();
  });

  it.each([0, -1, Number.NaN])('denies rejection when the submitted BU ID is invalid (%s)', async (businessUnitId) => {
    const store = TestBed.inject(FinesSuspenseItemStore);
    store.setSearchCriteria({ ...store.searchCriteria()!, businessUnitId });
    store.setSelectedAction(FINES_SUSPENSE_ITEM_ACTIONS.reverse);
    const user = structuredClone(OPAL_USER_STATE_MOCK);
    user.business_unit_users = [
      {
        business_unit_user_id: 'invalid-bu',
        business_unit_id: businessUnitId,
        permissions: [
          { permission_id: FINES_PERMISSIONS['manage-suspense-items'], permission_name: 'Manage suspense items' },
        ],
      },
    ];
    getLoggedInUserState.mockReturnValue(of(user));
    const harness = await RouterTestingHarness.create('/fines/suspense-item/1234/action-reject');
    expect(TestBed.inject(Router).url).toBe('/access-denied');
    expect(harness.routeNativeElement?.textContent).not.toContain('You cannot reverse');
    expect(getSuspenseItemSummary).not.toHaveBeenCalled();
  });

  it('uses the rejection route provider to check Manage permission in the submitted BU', async () => {
    setUserPermissions([FINES_PERMISSIONS['manage-suspense-items']]);
    TestBed.inject(FinesSuspenseItemStore).setSelectedAction(FINES_SUSPENSE_ITEM_ACTIONS.reverse);
    const harness = await RouterTestingHarness.create('/fines/suspense-item/1234/action-reject');
    expect(TestBed.inject(Router).url).toBe('/fines/suspense-item/1234/action-reject');
    expect(harness.routeNativeElement?.textContent).toContain('You cannot reverse this suspense item');
    expect(getSuspenseItemSummary).not.toHaveBeenCalled();
  });

  it.each(['view only', 'manage in another BU', 'no roles'])('denies rejection with %s', async (scenario) => {
    const user = structuredClone(OPAL_USER_STATE_MOCK);
    const businessUnitId = TestBed.inject(FinesSuspenseItemStore).searchCriteria()!.businessUnitId;
    user.business_unit_users = [
      {
        business_unit_user_id: 'selected-bu',
        business_unit_id: businessUnitId,
        permissions: [
          { permission_id: FINES_PERMISSIONS['view-suspense-items'], permission_name: 'View suspense items' },
        ],
      },
    ];
    if (scenario === 'manage in another BU') {
      user.business_unit_users.push({
        business_unit_user_id: 'other-bu',
        business_unit_id: businessUnitId + 1000,
        permissions: [
          { permission_id: FINES_PERMISSIONS['manage-suspense-items'], permission_name: 'Manage suspense items' },
        ],
      });
    }
    TestBed.inject(GlobalStore).setUserState(user);
    getLoggedInUserState.mockReturnValue(of(user));
    getSuspenseItemSummary.mockReturnValue(of(OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK));
    const harness = await RouterTestingHarness.create('/fines/suspense-item/1234/results');
    expect(harness.routeNativeElement?.querySelector('app-fines-suspense-item-results-found')).not.toBeNull();
    expect(harness.routeNativeElement!.querySelector('#suspense-item-management-actions')).toBeNull();
    if (scenario === 'no roles') {
      user.business_unit_users = [];
      getLoggedInUserState.mockReturnValue(of(user));
    }
    TestBed.inject(FinesSuspenseItemStore).setSelectedAction(FINES_SUSPENSE_ITEM_ACTIONS.reverse);
    await TestBed.inject(Router).navigateByUrl('/fines/suspense-item/1234/action-reject');
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/access-denied');
    expect(harness.routeNativeElement?.textContent).not.toContain('You cannot reverse');
    expect(getSuspenseItemSummary).toHaveBeenCalledOnce();
  });

  it('rechecks permissions if Manage access is lost after the controls render', async () => {
    getSuspenseItemSummary.mockReturnValue(of(OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK));
    const harness = await RouterTestingHarness.create('/fines/suspense-item/1234/results');
    const link = actionButton(harness.routeNativeElement!, FINES_SUSPENSE_ITEM_ACTIONS.reverse);
    expect(link).not.toBeNull();
    setUserPermissions([FINES_PERMISSIONS['view-suspense-items']]);
    link.click();
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/access-denied');
  });
  it.each([25, 26])('allows search with only permission %s', async (permissionId) => {
    const user = structuredClone(OPAL_USER_STATE_MOCK);
    user.business_unit_users = [user.business_unit_users[0]];
    user.business_unit_users[0].permissions = [{ permission_id: permissionId, permission_name: 'Suspense permission' }];
    getLoggedInUserState.mockReturnValue(of(user));
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/fines/suspense-item/search');
    expect(TestBed.inject(Router).url).toBe('/fines/suspense-item/search');
  });

  it.each([{ permissionIds: [] }, { permissionIds: [24] }])(
    'denies direct access with permissions %j before requesting business units',
    async ({ permissionIds }) => {
      const user = structuredClone(OPAL_USER_STATE_MOCK);
      user.business_unit_users.forEach((unit) => {
        unit.permissions = permissionIds.map((permissionId) => ({
          permission_id: permissionId,
          permission_name: 'Non-suspense permission',
        }));
      });
      getLoggedInUserState.mockReturnValue(of(user));
      const harness = await RouterTestingHarness.create();
      await harness.navigateByUrl('/fines/suspense-item/search');
      expect(TestBed.inject(Router).url).toBe('/access-denied');
      expect(getBusinessUnitsByPermission).not.toHaveBeenCalled();
    },
  );

  it('redirects the suspense root to the search screen', async () => {
    const harness = await RouterTestingHarness.create();

    await harness.navigateByUrl('/fines/suspense-item');

    expect(TestBed.inject(Router).url).toBe('/fines/suspense-item/search');
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Search for suspense item');
  });

  it('opens the search URL with a page title, reference input and Continue and Cancel actions', async () => {
    const harness = await RouterTestingHarness.create();

    await harness.navigateByUrl('/fines/suspense-item/search');

    expect(TestBed.inject(Title).getTitle()).toBe('OPAL - Search for suspense item');
    expect(harness.routeNativeElement?.querySelector('#fsis_suspense_reference_number')).not.toBeNull();
    expect(harness.routeNativeElement?.querySelector('button[type="submit"]')?.textContent?.trim()).toBe('Continue');
    expect(harness.routeNativeElement?.querySelector('opal-lib-govuk-cancel-link a')?.textContent?.trim()).toBe(
      'Cancel',
    );
  });

  it('opens the parameterised results URL with its page title and not-found screen', async () => {
    const harness = await RouterTestingHarness.create();

    await harness.navigateByUrl('/fines/suspense-item/1234/results');

    expect(TestBed.inject(Router).url).toBe('/fines/suspense-item/1234/results');
    expect(TestBed.inject(Router).routerState.snapshot.root.firstChild?.firstChild?.params['suspenseItemId']).toBe(
      '1234',
    );
    expect(TestBed.inject(Title).getTitle()).toBe('OPAL - Suspense item results');
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Suspense item not found');
    expect(harness.routeNativeElement?.querySelector('opal-lib-govuk-back-link a')?.textContent?.trim()).toBe('Back');
    expect(getBusinessUnitsByPermission).not.toHaveBeenCalled();
  });

  it('returns from results to a fresh search with the selected business unit retained', async () => {
    const store = TestBed.inject(FinesSuspenseItemStore);
    const unit = OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK.refData[0];
    store.setSelectedBusinessUnit(unit.business_unit_id, unit.business_unit_name);
    const harness = await RouterTestingHarness.create('/fines/suspense-item/1234/results');
    expect(harness.routeNativeElement!.querySelector<HTMLInputElement>('#fsir_suspense_reference_number')!.value).toBe(
      '1234',
    );
    expect(harness.routeNativeElement!.querySelector('.govuk-caption-l')!.textContent).toBe(unit.business_unit_name);

    harness.routeNativeElement!.querySelector<HTMLAnchorElement>('opal-lib-govuk-back-link a')!.click();
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(TestBed.inject(Router).url).toBe('/fines/suspense-item/search');
    expect(TestBed.inject(Title).getTitle()).toBe('OPAL - Search for suspense item');
    expect(store.selectedBusinessUnitId()).toBe(unit.business_unit_id);
    expect(store.selectedBusinessUnitName()).toBe(unit.business_unit_name);
    const search: FinesSuspenseItemSearchComponent = harness.routeDebugElement!.query(
      By.directive(FinesSuspenseItemSearchComponent),
    ).componentInstance;
    expect(search.initialBusinessUnitId).toBe(unit.business_unit_id);
    const reference = harness.routeNativeElement!.querySelector<HTMLInputElement>('#fsis_suspense_reference_number')!;
    expect(reference.value).toBe('');
    expect(clearCache).toHaveBeenCalledWith('suspenseItemSummaryCache$');
  });

  it('uses the new BU ID and matching name after returning from results and changing the selection', async () => {
    const units = OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK.refData;
    const store = TestBed.inject(FinesSuspenseItemStore);
    store.setSelectedBusinessUnit(units[0].business_unit_id, units[0].business_unit_name);
    const harness = await RouterTestingHarness.create('/fines/suspense-item/1234/results');
    harness.routeNativeElement!.querySelector<HTMLAnchorElement>('opal-lib-govuk-back-link a')!.click();
    await harness.fixture.whenStable();
    harness.detectChanges();
    const autocomplete: AlphagovAccessibleAutocompleteComponent = harness.routeDebugElement!.query(
      By.directive(AlphagovAccessibleAutocompleteComponent),
    ).componentInstance;
    autocomplete.getControl.setValue(units[1].business_unit_id);
    expect(store.selectedBusinessUnitId()).toBe(units[1].business_unit_id);
    expect(store.selectedBusinessUnitName()).toBe(units[1].business_unit_name);
    submitReference(harness, 'fsis_suspense_reference_number', '5678');
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(TestBed.inject(Router).url).toBe('/fines/suspense-item/5678/results');
    expect(harness.routeNativeElement!.querySelector('.govuk-caption-l')!.textContent).toBe(
      units[1].business_unit_name,
    );
    expect(harness.routeNativeElement!.querySelector('.govuk-body-s strong')!.textContent).toBe(
      units[1].business_unit_name,
    );
    expect(harness.routeNativeElement!.querySelector<HTMLInputElement>('#fsir_suspense_reference_number')!.value).toBe(
      '5678',
    );
  });

  it('passes resolved business units to the search component', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/fines/suspense-item/search');
    const component: FinesSuspenseItemSearchComponent = harness.routeDebugElement!.query(
      By.directive(FinesSuspenseItemSearchComponent),
    ).componentInstance;

    expect(getBusinessUnitsByPermission).toHaveBeenCalledWith('VIEW_SUSPENSE_ITEMS');
    expect(getBusinessUnitsByPermission).toHaveBeenCalledWith('MANAGE_SUSPENSE_ITEMS');
    expect(component.businessUnitAutoCompleteItems).toEqual(
      OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK.refData.map((unit) => ({
        value: unit.business_unit_id,
        name: unit.business_unit_name,
      })),
    );
    expect(harness.routeNativeElement?.querySelector('opal-lib-alphagov-accessible-autocomplete')).not.toBeNull();
  });

  it('displays and selects the single resolved business unit', async () => {
    const unit = OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK.refData[0];
    TestBed.inject(FinesSuspenseItemStore).resetStore();
    getBusinessUnitsByPermission.mockReturnValue(of({ count: 1, refData: [unit] }));
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/fines/suspense-item/search');
    const component: FinesSuspenseItemSearchComponent = harness.routeDebugElement!.query(
      By.directive(FinesSuspenseItemSearchComponent),
    ).componentInstance;

    expect(component.initialBusinessUnitId).toBe(unit.business_unit_id);
    expect(harness.routeNativeElement?.querySelector('.govuk-summary-list__value')?.textContent).toContain(
      unit.business_unit_name,
    );
    expect(harness.routeNativeElement?.querySelector('opal-lib-alphagov-accessible-autocomplete')).toBeNull();
  });

  it('does not activate the search page when business unit loading fails', async () => {
    const error = new Error('Business unit request failed');
    getBusinessUnitsByPermission.mockReturnValue(throwError(() => error));
    const harness = await RouterTestingHarness.create('/fines/dashboard/finance');

    await expect(harness.navigateByUrl('/fines/suspense-item/search')).rejects.toThrow(error);
    expect(TestBed.inject(Router).url).toBe('/fines/dashboard/finance');
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Finance');
  });

  it('returns to Finance when Cancel is selected', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/fines/suspense-item/search');

    TestBed.inject(FinesSuspenseItemStore).setSelectedBusinessUnit(22, 'Test business unit');
    const cancelLink = harness.routeNativeElement?.querySelector<HTMLAnchorElement>('opal-lib-govuk-cancel-link a');
    expect(cancelLink).not.toBeNull();
    cancelLink!.click();
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(TestBed.inject(Router).url).toBe('/fines/dashboard/finance');
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Finance');
    expect(clearCache).toHaveBeenCalledWith('suspenseItemSummaryCache$');
    expect(TestBed.inject(FinesSuspenseItemStore).selectedBusinessUnitId()).toBeNull();
    expect(window.confirm).not.toHaveBeenCalled();
  });

  it.each([false, true])('confirms Cancel after entering a reference (leave: %s)', async (leave) => {
    vi.mocked(window.confirm).mockReturnValue(leave);
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/fines/suspense-item/search');
    const reference = harness.routeNativeElement!.querySelector<HTMLInputElement>('#fsis_suspense_reference_number')!;
    reference.value = '001234';
    reference.dispatchEvent(new Event('input'));
    harness.detectChanges();

    harness.routeNativeElement!.querySelector<HTMLAnchorElement>('opal-lib-govuk-cancel-link a')!.click();
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(window.confirm).toHaveBeenCalledOnce();
    if (leave) {
      expect(TestBed.inject(Router).url).toBe('/fines/dashboard/finance');
      expect(clearCache).toHaveBeenCalledWith('suspenseItemSummaryCache$');
    } else {
      expect(TestBed.inject(Router).url).toBe('/fines/suspense-item/search');
      expect(reference.value).toBe('001234');
      expect(clearCache).not.toHaveBeenCalled();
    }
  });

  it('confirms Cancel when only the business unit has been selected', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/fines/suspense-item/search');
    const autocomplete: AlphagovAccessibleAutocompleteComponent = harness.routeDebugElement!.query(
      By.directive(AlphagovAccessibleAutocompleteComponent),
    ).componentInstance;
    autocomplete.getControl.markAsDirty();
    autocomplete.getControl.setValue(OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK.refData[0].business_unit_id);

    harness.routeNativeElement!.querySelector<HTMLAnchorElement>('opal-lib-govuk-cancel-link a')!.click();
    await harness.fixture.whenStable();

    expect(window.confirm).toHaveBeenCalledOnce();
    expect(TestBed.inject(Router).url).toBe('/fines/suspense-item/search');
  });

  it('does not confirm Cancel for an automatically selected sole business unit', async () => {
    const unit = OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK.refData[0];
    TestBed.inject(FinesSuspenseItemStore).resetStore();
    getBusinessUnitsByPermission.mockReturnValue(of({ count: 1, refData: [unit] }));
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/fines/suspense-item/search');

    harness.routeNativeElement!.querySelector<HTMLAnchorElement>('opal-lib-govuk-cancel-link a')!.click();
    await harness.fixture.whenStable();

    expect(window.confirm).not.toHaveBeenCalled();
    expect(TestBed.inject(Router).url).toBe('/fines/dashboard/finance');
  });
});

@Component({ template: '<h1>Access denied</h1>' })
class TestAccessDeniedComponent {}

describe('Suspense entry access', () => {
  const getBusinessUnitsByPermission = vi.fn();
  const clearCache = vi.fn();
  let suspenseEnabled: boolean;
  let permissionIds: number[];

  beforeEach(() => {
    clearCache.mockReset();
    getBusinessUnitsByPermission.mockReset().mockReturnValue(of(OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK));
    suspenseEnabled = true;
    permissionIds = [25];
    const suspenseRoute = finesRouting
      .find((route) => route.children)
      ?.children?.find((route) => route.path === FINES_ROUTING_PATHS.children.suspenseItem.root);
    if (!suspenseRoute) {
      throw new Error('Suspense entry route is missing');
    }

    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          {
            ...suspenseRoute,
            path: 'fines/suspense-item',
            // Authentication is covered separately; retain the actual feature and permission guards.
            canActivate: suspenseRoute.canActivate?.filter((guard) => guard !== authGuard),
          },
          { path: 'fines/dashboard/finance', component: TestFinanceComponent },
          { path: 'access-denied', component: TestAccessDeniedComponent },
        ]),
        {
          provide: GlobalStore,
          useValue: { featureFlags: () => ({ [RELEASE_1C_SUSPENSE_FEATURE_FLAG]: suspenseEnabled }) },
        },
        { provide: LaunchDarklyService, useValue: {} },
        { provide: OpalFines, useValue: { getBusinessUnitsByPermission, clearCache } },
        {
          provide: OpalUserService,
          useValue: {
            getLoggedInUserState: () => {
              const userState = structuredClone(OPAL_USER_STATE_MOCK);
              userState.business_unit_users = [
                {
                  ...userState.business_unit_users[0],
                  permissions: permissionIds.map((id) => ({ permission_id: id, permission_name: `Permission ${id}` })),
                },
              ];
              return of(userState);
            },
          },
        },
      ],
    });
  });

  afterEach(() => vi.restoreAllMocks());

  it.each([
    { enabled: true, permissions: [25], allowed: true },
    { enabled: true, permissions: [26], allowed: true },
    { enabled: true, permissions: [25, 26], allowed: true },
    { enabled: true, permissions: [], allowed: false },
    { enabled: true, permissions: [24], allowed: false },
    { enabled: true, permissions: [16, 18, 19], allowed: false },
    { enabled: false, permissions: [25], allowed: false },
    { enabled: false, permissions: [26], allowed: false },
    { enabled: false, permissions: [25, 26], allowed: false },
    { enabled: false, permissions: [], allowed: false },
  ])(
    'direct entry: enabled=$enabled, permissions=$permissions, allowed=$allowed',
    async ({ enabled, permissions, allowed }) => {
      suspenseEnabled = enabled;
      permissionIds = permissions;
      const harness = await RouterTestingHarness.create();

      await harness.navigateByUrl('/fines/suspense-item/search');

      expect(TestBed.inject(Router).url).toBe(allowed ? '/fines/suspense-item/search' : '/access-denied');
      expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe(
        allowed ? 'Search for suspense item' : 'Access denied',
      );
      if (allowed) {
        expect(harness.routeNativeElement?.querySelector('#fsis_suspense_reference_number')).not.toBeNull();
        expect(getBusinessUnitsByPermission).toHaveBeenCalledWith('VIEW_SUSPENSE_ITEMS');
        expect(getBusinessUnitsByPermission).toHaveBeenCalledWith('MANAGE_SUSPENSE_ITEMS');
      } else {
        expect(getBusinessUnitsByPermission).not.toHaveBeenCalled();
      }
    },
  );

  it.each([true, false])('checks permissions when a Finance link is clicked (allowed=%s)', async (allowed) => {
    permissionIds = allowed ? [26] : [24];
    const harness = await RouterTestingHarness.create('/fines/dashboard/finance');

    harness.routeNativeElement?.querySelector<HTMLAnchorElement>('a')?.click();
    await harness.fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe(allowed ? '/fines/suspense-item/search' : '/access-denied');
  });
});

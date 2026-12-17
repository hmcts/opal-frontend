import { HttpErrorResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { canDeactivateGuard } from '@hmcts/opal-frontend-common/guards/can-deactivate';
import { httpErrorInterceptor } from '@hmcts/opal-frontend-common/interceptors/http-error';
import { AppInsightsService } from '@hmcts/opal-frontend-common/services/app-insights-service';
import { UtilsService } from '@hmcts/opal-frontend-common/services/utils-service';
import { IOpalFinesEnforcementAccountTypesResponse } from '@services/fines/opal-fines-service/interfaces/opal-fines-enforcement-account-types-response.interface';
import { OPAL_FINES_ENFORCEMENT_ACCOUNT_TYPES_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-enforcement-account-types.mock';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { of, Subject } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { IFinesAecAccountTypeRow } from '../interfaces/fines-aec-account-type-row.interface';
import { FinesAecStore } from '../stores/fines-aec.store';
import { FinesAecAmendValuesComponent } from './fines-aec-amend-values.component';

@Component({ selector: 'app-test-aec-account-types', template: '<p>Account types destination</p>' })
class AccountTypesPageComponent {}

@Component({ selector: 'app-test-aec-error', template: '<p>Error destination</p>' })
class ErrorPageComponent {}

@Component({ selector: 'app-test-aec-outside', template: '<p>Outside destination</p>' })
class OutsidePageComponent {}

describe('FinesAecAmendValuesComponent', () => {
  let api: { updateEnforcementAccountTypes: ReturnType<typeof vi.fn> };
  let utils: { scrollToTop: ReturnType<typeof vi.fn> };
  let store: InstanceType<typeof FinesAecStore>;
  let rows: Map<number, IFinesAecAccountTypeRow>;
  let destinationReady: Subject<boolean>;
  let canActivateConfig: ReturnType<typeof vi.fn>;
  const amendUrl = '/fines/auto-enforcement/amend-values?enforcementAccountTypeId=101';
  const configUrl = '/fines/auto-enforcement/config#account-types';

  /** Renders the routed parent with its real nested form after the API and resolved rows are arranged. */
  const render = async () => {
    const harness = await RouterTestingHarness.create();
    const component = await harness.navigateByUrl(amendUrl, FinesAecAmendValuesComponent);
    const input = (field: 'minimum_balance' | 'high_value') =>
      harness.routeNativeElement!.querySelector<HTMLInputElement>(`#${field}`)!;
    const enter = (field: 'minimum_balance' | 'high_value', value: string) => {
      input(field).value = value;
      input(field).dispatchEvent(new Event('input', { bubbles: true }));
    };
    const submit = () =>
      harness
        .routeNativeElement!.querySelector('form')!
        .dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true }));
    const cancel = () =>
      harness.routeNativeElement!.querySelector<HTMLAnchorElement>('opal-lib-govuk-cancel-link a')!.click();
    const saveButton = () => harness.routeNativeElement!.querySelector<HTMLButtonElement>('#aec-amend-save')!;
    return { harness, component, input, enter, submit, cancel, saveButton };
  };

  beforeEach(async () => {
    const firstRow: IFinesAecAccountTypeRow = {
      id: 101,
      version: 7,
      accountType: 'COL',
      accountTypeName: 'Adult - Collection order',
      minimumBalance: 100,
      highValue: 1000,
      lowValueAccountType: {
        id: 101,
        version: 7,
        account_type: 'COL',
        enforcement_account_type: 'COLL',
        path: 'L',
        minimum_balance: 100,
      },
      highValueAccountType: {
        id: 102,
        version: 9,
        account_type: 'COL',
        enforcement_account_type: 'COLH',
        path: 'H',
        minimum_balance: 1000,
      },
    };
    rows = new Map([
      [101, firstRow],
      [
        201,
        {
          ...firstRow,
          id: 201,
          version: 17,
          accountType: 'Y',
          accountTypeName: 'Youth',
          lowValueAccountType: {
            ...firstRow.lowValueAccountType,
            id: 201,
            version: 17,
            account_type: 'Y',
            enforcement_account_type: 'YL',
          },
          highValueAccountType: {
            ...firstRow.highValueAccountType!,
            id: 202,
            version: 19,
            account_type: 'Y',
            enforcement_account_type: 'YH',
          },
        },
      ],
    ]);
    api = { updateEnforcementAccountTypes: vi.fn().mockReturnValue(of(OPAL_FINES_ENFORCEMENT_ACCOUNT_TYPES_MOCK)) };
    utils = { scrollToTop: vi.fn() };
    destinationReady = new Subject<boolean>();
    canActivateConfig = vi.fn(() => true);
    await TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([httpErrorInterceptor])),
        provideHttpClientTesting(),
        { provide: AppInsightsService, useValue: { logException: vi.fn() } },
        { provide: OpalFines, useValue: api },
        { provide: UtilsService, useValue: utils },
        provideRouter([
          {
            path: 'fines/auto-enforcement',
            children: [
              { path: 'config', component: AccountTypesPageComponent, canActivate: [canActivateConfig] },
              {
                path: 'amend-values',
                component: FinesAecAmendValuesComponent,
                canDeactivate: [canDeactivateGuard],
                runGuardsAndResolvers: 'paramsOrQueryParamsChange',
                resolve: {
                  enforcementAccountType: (route: ActivatedRouteSnapshot) =>
                    rows.get(Number(route.queryParamMap.get('enforcementAccountTypeId'))),
                },
              },
            ],
          },
          { path: 'outside', component: OutsidePageComponent, resolve: { ready: () => destinationReady } },
          { path: 'error', component: ErrorPageComponent },
          { path: 'error/concurrency-failure', component: ErrorPageComponent },
        ]),
      ],
    }).compileComponents();
    store = TestBed.inject(FinesAecStore);
  });

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
    vi.restoreAllMocks();
  });

  it('shows the resolved account type and prefilled values, clearing an earlier success message', async () => {
    store.setSuccessMessage('Earlier confirmation');
    const { harness, component, input } = await render();

    expect(harness.routeNativeElement!.querySelector('h1')?.textContent).toContain('Adult - Collection order');
    expect(input('minimum_balance').value).toBe('100.00');
    expect(input('high_value').value).toBe('1000.00');
    expect(component.accountType()?.id).toBe(101);
    expect(component.stateUnsavedChanges).toBe(false);
    expect(store.successMessage()).toBeNull();
  });

  it('saves both original path versions, clears a blank high value and returns with success feedback', async () => {
    const { harness, component, enter, submit } = await render();
    enter('minimum_balance', '150');
    enter('high_value', '');
    expect(component.stateUnsavedChanges).toBe(true);

    submit();
    await harness.fixture.whenStable();

    expect(api.updateEnforcementAccountTypes).toHaveBeenCalledExactlyOnceWith([
      { id: 101, minimum_balance: 150, version: 7 },
      { id: 102, minimum_balance: null, version: 9 },
    ]);
    expect(store.successMessage()).toBe('Enforcement values updated.');
    expect(component.stateUnsavedChanges).toBe(false);
    expect(TestBed.inject(Router).url).toBe(configUrl);
    expect(harness.routeNativeElement!.textContent).toContain('Account types destination');
  });

  it('allows only one save while a request is pending and disables Save', async () => {
    const result = new Subject<IOpalFinesEnforcementAccountTypesResponse>();
    api.updateEnforcementAccountTypes.mockReturnValue(result);
    const { harness, component, enter, submit, saveButton } = await render();
    enter('minimum_balance', '150');

    submit();
    submit();
    harness.detectChanges();

    expect(component.pending()).toBe(true);
    expect(component.stateUnsavedChanges).toBe(true);
    expect(api.updateEnforcementAccountTypes).toHaveBeenCalledOnce();
    expect(saveButton().disabled).toBe(true);
    expect(harness.routeNativeElement!.querySelector('form')!.getAttribute('aria-busy')).toBe('true');
  });

  it.each(['cancelled', 'rejected'] as const)(
    'retries a %s post-save return through Save without sending another PATCH',
    async (navigationOutcome) => {
      canActivateConfig.mockImplementationOnce(() => {
        if (navigationOutcome === 'rejected') throw new Error('Account types destination unavailable');
        return false;
      });
      const row = rows.get(101)!;
      api.updateEnforcementAccountTypes.mockReturnValueOnce(
        of({
          enforcement_account_types: [
            { ...row.lowValueAccountType, minimum_balance: 150, version: 8 },
            { ...row.highValueAccountType!, version: 10 },
          ],
        }),
      );
      const confirm = vi.spyOn(window, 'confirm');
      const { harness, component, input, enter, submit, saveButton } = await render();
      enter('minimum_balance', '150');

      submit();
      await harness.fixture.whenStable();
      harness.detectChanges();

      expect(TestBed.inject(Router).url).toBe(amendUrl);
      expect(api.updateEnforcementAccountTypes).toHaveBeenCalledOnce();
      expect(component.pending()).toBe(false);
      expect(component.stateUnsavedChanges).toBe(false);
      expect(input('minimum_balance').value).toBe('150.00');
      expect(saveButton().disabled).toBe(false);
      expect(harness.routeNativeElement!.querySelector('opal-lib-govuk-cancel-link a')).not.toBeNull();

      submit();
      await harness.fixture.whenStable();
      harness.detectChanges();

      expect(canActivateConfig).toHaveBeenCalledTimes(2);
      expect(api.updateEnforcementAccountTypes).toHaveBeenCalledOnce();
      expect(confirm).not.toHaveBeenCalled();
      expect(TestBed.inject(Router).url).toBe(configUrl);
      expect(harness.routeNativeElement!.textContent).toContain('Account types destination');
    },
  );

  it('returns without PATCH or success feedback when the numeric balances have not changed', async () => {
    const { harness, component, enter, submit } = await render();
    enter('minimum_balance', '100');
    enter('high_value', '1000.0');

    submit();
    await harness.fixture.whenStable();

    expect(api.updateEnforcementAccountTypes).not.toHaveBeenCalled();
    expect(store.successMessage()).toBeNull();
    expect(component.stateUnsavedChanges).toBe(false);
    expect(TestBed.inject(Router).url).toBe(configUrl);
  });

  it('retains edits and dirty state after a retryable error and permits a successful manual retry', async () => {
    const result = new Subject<IOpalFinesEnforcementAccountTypesResponse>();
    api.updateEnforcementAccountTypes.mockReturnValue(result);
    const { harness, component, input, enter, submit, saveButton } = await render();
    enter('minimum_balance', '150.00');
    enter('high_value', '1200.00');
    submit();
    harness.detectChanges();
    expect(saveButton().disabled).toBe(true);

    result.error(new HttpErrorResponse({ status: 503, error: { retriable: true } }));
    harness.detectChanges();

    expect(input('minimum_balance').value).toBe('150.00');
    expect(input('high_value').value).toBe('1200.00');
    expect(component.stateUnsavedChanges).toBe(true);
    expect(component.pending()).toBe(false);
    expect(saveButton().disabled).toBe(false);
    expect(store.successMessage()).toBeNull();
    expect(utils.scrollToTop).toHaveBeenCalledOnce();
    expect(TestBed.inject(Router).url).toBe(amendUrl);

    api.updateEnforcementAccountTypes.mockReturnValue(of(OPAL_FINES_ENFORCEMENT_ACCOUNT_TYPES_MOCK));
    submit();
    await harness.fixture.whenStable();

    expect(api.updateEnforcementAccountTypes).toHaveBeenCalledTimes(2);
    expect(api.updateEnforcementAccountTypes).toHaveBeenLastCalledWith([
      { id: 101, minimum_balance: 150, version: 7 },
      { id: 102, minimum_balance: 1200, version: 9 },
    ]);
    expect(store.successMessage()).toBe('Enforcement values updated.');
    expect(TestBed.inject(Router).url).toBe(configUrl);
  });

  it('allows the HTTP interceptor to redirect after a non-retryable save error', async () => {
    const realApi = TestBed.runInInjectionContext(() => new OpalFines());
    api.updateEnforcementAccountTypes.mockImplementation(realApi.updateEnforcementAccountTypes.bind(realApi));
    const confirm = vi.spyOn(window, 'confirm');
    const { harness, component, enter, submit } = await render();
    enter('minimum_balance', '150');
    submit();
    expect(component.pending()).toBe(true);

    TestBed.inject(HttpTestingController)
      .expectOne('/opal-fines-service/enforcement-accounts-types')
      .flush({ retriable: false }, { status: 409, statusText: 'Conflict' });
    await harness.fixture.whenStable();

    expect(component.pending()).toBe(false);
    expect(component.stateUnsavedChanges).toBe(false);
    expect(store.successMessage()).toBeNull();
    expect(confirm).not.toHaveBeenCalled();
    expect(TestBed.inject(Router).url).toBe('/error/concurrency-failure');
  });

  it('blocks Cancel during a save and restores dirty Cancel confirmation after a retryable error', async () => {
    const result = new Subject<IOpalFinesEnforcementAccountTypesResponse>();
    api.updateEnforcementAccountTypes.mockReturnValue(result);
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    const { harness, component, input, enter, submit, cancel } = await render();
    enter('minimum_balance', '150');
    submit();

    component.handleCancel();
    await harness.fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe(amendUrl);
    expect(component.pending()).toBe(true);
    expect(result.observed).toBe(true);
    expect(confirm).not.toHaveBeenCalled();
    expect(store.successMessage()).toBeNull();

    result.error(new HttpErrorResponse({ status: 503, error: { retriable: true } }));
    harness.detectChanges();

    expect(input('minimum_balance').value).toBe('150');
    expect(component.pending()).toBe(false);
    expect(component.stateUnsavedChanges).toBe(true);

    cancel();
    await harness.fixture.whenStable();

    expect(confirm).toHaveBeenCalledOnce();
    expect(store.successMessage()).toBeNull();
    expect(TestBed.inject(Router).url).toBe(configUrl);
  });

  it.each([
    {
      outcome: 'preserves the confirmed destination',
      activatesDestination: true,
      expectedUrl: '/outside',
      expectedText: 'Outside destination',
    },
    {
      outcome: 'returns to Account types after the confirmed destination is cancelled',
      activatesDestination: false,
      expectedUrl: configUrl,
      expectedText: 'Account types destination',
    },
  ])(
    '$outcome when PATCH succeeds while the destination resolver is pending',
    async ({ activatesDestination, expectedUrl, expectedText }) => {
      const result = new Subject<IOpalFinesEnforcementAccountTypesResponse>();
      api.updateEnforcementAccountTypes.mockReturnValue(result);
      const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
      const router = TestBed.inject(Router);
      const { harness, component, enter, submit } = await render();
      enter('minimum_balance', '150');
      submit();

      const departure = router.navigateByUrl('/outside');
      await vi.waitFor(() => expect(destinationReady.observed).toBe(true));

      expect(confirm).toHaveBeenCalledOnce();
      expect(component.pending()).toBe(true);
      expect(router.url).toBe(amendUrl);

      result.next(OPAL_FINES_ENFORCEMENT_ACCOUNT_TYPES_MOCK);
      result.complete();
      expect(destinationReady.observed).toBe(true);
      if (activatesDestination) destinationReady.next(true);
      destinationReady.complete();

      expect(await departure).toBe(activatesDestination);
      await harness.fixture.whenStable();
      harness.detectChanges();

      expect(router.url).toBe(expectedUrl);
      expect(harness.routeNativeElement!.textContent).toContain(expectedText);
    },
  );

  it('unsubscribes on destruction so a late save cannot create a message or navigation', async () => {
    const result = new Subject<IOpalFinesEnforcementAccountTypesResponse>();
    api.updateEnforcementAccountTypes.mockReturnValue(result);
    const { harness, enter, submit } = await render();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate');
    enter('minimum_balance', '150');
    submit();
    expect(result.observed).toBe(true);

    harness.fixture.destroy();
    result.next(OPAL_FINES_ENFORCEMENT_ACCOUNT_TYPES_MOCK);
    result.complete();

    expect(result.observed).toBe(false);
    expect(store.successMessage()).toBeNull();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('cancels through the return route without saving or setting a success message', async () => {
    const { harness, cancel } = await render();

    cancel();
    await harness.fixture.whenStable();

    expect(api.updateEnforcementAccountTypes).not.toHaveBeenCalled();
    expect(store.successMessage()).toBeNull();
    expect(TestBed.inject(Router).url).toBe(configUrl);
  });
});

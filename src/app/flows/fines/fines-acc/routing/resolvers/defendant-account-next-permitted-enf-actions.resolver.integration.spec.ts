import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, convertToParamMap } from '@angular/router';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { OPAL_FINES_PATHS } from '@services/fines/opal-fines-service/constants/opal-fines-paths.constant';
import { IOpalFinesResultsRefData } from '@services/fines/opal-fines-service/interfaces/opal-fines-results-ref-data.interface';
import { firstValueFrom, Observable } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { IS_LEGACY_MODE_FEATURE_FLAG } from '../../../constants/environment-feature-flags.constant';
import { RELEASE_1B_1_1_FEATURE_FLAG } from '../../../constants/release-feature-flags.constant';
import { FINES_ACC_ENF_ACTION_SELECT_ENFORCEMENT_STATUS_MOCK } from '../../fines-acc-enf-action-select/mocks/fines-acc-enf-action-select-enforcement-status.mock';
import { FINES_ACC_ENF_ACTION_SELECT_NEXT_PERMITTED_ENF_ACTIONS_MOCK } from '../../fines-acc-enf-action-select/mocks/fines-acc-enf-action-select-next-permitted-enf-actions.mock';
import { nextPermittedEnfActionsResolver } from './defendant-account-next-permitted-enf-actions.resolver';

describe.each([
  { mode: 'Legacy', isLegacy: true },
  { mode: 'Opal', isLegacy: false },
])('PO-12054: permitted enforcement results HTTP requests in $mode mode', ({ isLegacy }) => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    TestBed.inject(GlobalStore).setFeatureFlags({
      [IS_LEGACY_MODE_FEATURE_FLAG]: isLegacy,
      [RELEASE_1B_1_1_FEATURE_FLAG]: true,
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it.each([
    { lookup: 'no previous action', previous: false, next: 'SUMM', ids: [], empty: false },
    { lookup: 'All permitted actions', previous: true, next: 'All', ids: [], empty: false },
    {
      lookup: 'explicit permitted IDs',
      previous: true,
      next: 'SUMM, WOC, WOA',
      ids: ['SUMM', 'WOC', 'WOA'],
      empty: false,
    },
    { lookup: 'only hearing-generating actions permitted', previous: true, next: 'SUMM', ids: ['SUMM'], empty: true },
  ])('excludes hearing-generating actions when resolving $lookup', async ({ previous, next, ids, empty }) => {
    const status = structuredClone(FINES_ACC_ENF_ACTION_SELECT_ENFORCEMENT_STATUS_MOCK);
    status.next_enforcement_action_data = next;
    if (!previous) status.last_enforcement_action = null;
    const route = { paramMap: convertToParamMap({ accountId: '12345' }) } as ActivatedRouteSnapshot;

    const resolved = TestBed.runInInjectionContext(() =>
      firstValueFrom(nextPermittedEnfActionsResolver(route, {} as never) as Observable<IOpalFinesResultsRefData>),
    );

    const enforcementStatus = http.expectOne(`${OPAL_FINES_PATHS.defendantAccounts}/12345/enforcement-status`);
    expect(enforcementStatus.request.method).toBe('GET');
    enforcementStatus.flush(status, { headers: { ETag: '"1"' } });

    const results = http.expectOne((request) => request.url === OPAL_FINES_PATHS.resultsRefData);
    expect(results.request.method).toBe('GET');
    expect(results.request.params.getAll('result_ids') ?? []).toEqual(ids);
    expect(results.request.params.get('active')).toBe('true');
    expect(results.request.params.get('enforcement')).toBe('true');
    expect(results.request.params.get('manual_enforcement_only')).toBe('true');
    expect(results.request.params.get('generates_hearing')).toBe('false');
    expect(results.request.params.has('enforcement_override')).toBe(false);

    const response: IOpalFinesResultsRefData = empty
      ? { count: 0, refData: [] }
      : structuredClone(FINES_ACC_ENF_ACTION_SELECT_NEXT_PERMITTED_ENF_ACTIONS_MOCK);
    results.flush(response);

    expect(await resolved).toEqual(response);
    http.expectNone((request) => request.url === OPAL_FINES_PATHS.resultsRefData);
  });
});

import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { RELEASE_1B_1_1_FEATURE_FLAG } from '../../../constants/release-feature-flags.constant';
import type { Mock } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot } from '@angular/router';
import { firstValueFrom, of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { IOpalFinesResultsRefData } from '@services/fines/opal-fines-service/interfaces/opal-fines-results-ref-data.interface';
import { nextPermittedEnfActionsResolver } from './defendant-account-next-permitted-enf-actions.resolver';
import { FINES_ACC_ENF_ACTION_SELECT_ENFORCEMENT_STATUS_MOCK } from '../../fines-acc-enf-action-select/mocks/fines-acc-enf-action-select-enforcement-status.mock';
import { FINES_ACC_ENF_ACTION_SELECT_NEXT_PERMITTED_ENF_ACTIONS_MOCK } from '../../fines-acc-enf-action-select/mocks/fines-acc-enf-action-select-next-permitted-enf-actions.mock';

describe('nextPermittedEnfActionsResolver', () => {
  const permittedActionFilters = {
    active: true,
    enforcement: true,
    manual_enforcement_only: true,
    generates_hearing: false,
  };
  const emptyResultsResponse: IOpalFinesResultsRefData = {
    count: 0,
    refData: [],
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let mockOpalFinesService: any;
  let flags: Record<string, boolean>;
  let mockRoute: ActivatedRouteSnapshot;

  beforeEach(() => {
    const opalFinesServiceSpy = {
      getDefendantAccountEnforcementStatus: vi.fn().mockName('OpalFines.getDefendantAccountEnforcementStatus'),
      getResults: vi.fn().mockName('OpalFines.getResults'),
    };

    flags = { [RELEASE_1B_1_1_FEATURE_FLAG]: true };
    TestBed.configureTestingModule({
      providers: [
        { provide: OpalFines, useValue: opalFinesServiceSpy },
        { provide: GlobalStore, useValue: { featureFlags: () => flags } },
      ],
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    mockOpalFinesService = TestBed.inject(OpalFines) as any;

    mockRoute = {
      paramMap: {
        get: vi.fn(),
      },
    } as unknown as ActivatedRouteSnapshot;
  });

  it('should fetch filtered results for permitted actions on the last enforcement action', async () => {
    (mockRoute.paramMap.get as Mock).mockReturnValue('12345');
    mockOpalFinesService.getDefendantAccountEnforcementStatus.mockReturnValue(
      of(FINES_ACC_ENF_ACTION_SELECT_ENFORCEMENT_STATUS_MOCK),
    );
    mockOpalFinesService.getResults.mockReturnValue(of(FINES_ACC_ENF_ACTION_SELECT_NEXT_PERMITTED_ENF_ACTIONS_MOCK));

    const result = await TestBed.runInInjectionContext(() =>
      firstValueFrom(nextPermittedEnfActionsResolver(mockRoute, {} as never) as never),
    );

    expect(mockOpalFinesService.getDefendantAccountEnforcementStatus).toHaveBeenCalledWith(12345);
    expect(mockOpalFinesService.getResults).toHaveBeenCalledExactlyOnceWith(['WOC', 'WOA'], permittedActionFilters);
    expect(result).toEqual(FINES_ACC_ENF_ACTION_SELECT_NEXT_PERMITTED_ENF_ACTIONS_MOCK);
  });

  it('should omit populated IDs when there is no last enforcement action', async () => {
    const enforcementStatus = structuredClone(FINES_ACC_ENF_ACTION_SELECT_ENFORCEMENT_STATUS_MOCK);
    enforcementStatus.last_enforcement_action = null;
    enforcementStatus.next_enforcement_action_data = 'NOENF, PRIS, WOC';

    (mockRoute.paramMap.get as Mock).mockReturnValue('12345');
    mockOpalFinesService.getDefendantAccountEnforcementStatus.mockReturnValue(of(enforcementStatus));
    mockOpalFinesService.getResults.mockReturnValue(of(FINES_ACC_ENF_ACTION_SELECT_NEXT_PERMITTED_ENF_ACTIONS_MOCK));

    const result = await TestBed.runInInjectionContext(() =>
      firstValueFrom(nextPermittedEnfActionsResolver(mockRoute, {} as never) as never),
    );

    expect(mockOpalFinesService.getResults).toHaveBeenCalledExactlyOnceWith([], permittedActionFilters);
    expect(result).toEqual(FINES_ACC_ENF_ACTION_SELECT_NEXT_PERMITTED_ENF_ACTIONS_MOCK);
  });

  it.each(['All', 'ALL', ' all '])('should send the four filters without IDs for %j', async (nextActions) => {
    const enforcementStatus = structuredClone(FINES_ACC_ENF_ACTION_SELECT_ENFORCEMENT_STATUS_MOCK);
    enforcementStatus.next_enforcement_action_data = nextActions;

    (mockRoute.paramMap.get as Mock).mockReturnValue('12345');
    mockOpalFinesService.getDefendantAccountEnforcementStatus.mockReturnValue(of(enforcementStatus));
    mockOpalFinesService.getResults.mockReturnValue(of(FINES_ACC_ENF_ACTION_SELECT_NEXT_PERMITTED_ENF_ACTIONS_MOCK));

    const result = await TestBed.runInInjectionContext(() =>
      firstValueFrom(nextPermittedEnfActionsResolver(mockRoute, {} as never) as never),
    );

    expect(mockOpalFinesService.getResults).toHaveBeenCalledExactlyOnceWith([], permittedActionFilters);
    expect(result).toEqual(FINES_ACC_ENF_ACTION_SELECT_NEXT_PERMITTED_ENF_ACTIONS_MOCK);
  });

  it('should fetch all enforcement results when there is no last enforcement action and no explicit next actions', async () => {
    const enforcementStatus = structuredClone(FINES_ACC_ENF_ACTION_SELECT_ENFORCEMENT_STATUS_MOCK);
    enforcementStatus.last_enforcement_action = null;
    enforcementStatus.next_enforcement_action_data = null;

    (mockRoute.paramMap.get as Mock).mockReturnValue('12345');
    mockOpalFinesService.getDefendantAccountEnforcementStatus.mockReturnValue(of(enforcementStatus));
    mockOpalFinesService.getResults.mockReturnValue(of(FINES_ACC_ENF_ACTION_SELECT_NEXT_PERMITTED_ENF_ACTIONS_MOCK));

    const result = await TestBed.runInInjectionContext(() =>
      firstValueFrom(nextPermittedEnfActionsResolver(mockRoute, {} as never) as never),
    );

    expect(mockOpalFinesService.getResults).toHaveBeenCalledExactlyOnceWith([], permittedActionFilters);
    expect(result).toEqual(FINES_ACC_ENF_ACTION_SELECT_NEXT_PERMITTED_ENF_ACTIONS_MOCK);
  });

  it('should return an empty filtered result without retrying with fewer filters', async () => {
    (mockRoute.paramMap.get as Mock).mockReturnValue('12345');
    mockOpalFinesService.getDefendantAccountEnforcementStatus.mockReturnValue(
      of(FINES_ACC_ENF_ACTION_SELECT_ENFORCEMENT_STATUS_MOCK),
    );
    mockOpalFinesService.getResults.mockReturnValue(of(emptyResultsResponse));

    const result = await TestBed.runInInjectionContext(() =>
      firstValueFrom(nextPermittedEnfActionsResolver(mockRoute, {} as never) as never),
    );

    expect(mockOpalFinesService.getResults).toHaveBeenCalledExactlyOnceWith(['WOC', 'WOA'], permittedActionFilters);
    expect(result).toEqual(emptyResultsResponse);
  });

  it('should return empty results without calling results ref data when the status payload does not contain ids', async () => {
    const enforcementStatus = structuredClone(FINES_ACC_ENF_ACTION_SELECT_ENFORCEMENT_STATUS_MOCK);
    enforcementStatus.next_enforcement_action_data = null;

    (mockRoute.paramMap.get as Mock).mockReturnValue('12345');
    mockOpalFinesService.getDefendantAccountEnforcementStatus.mockReturnValue(of(enforcementStatus));

    const result = await TestBed.runInInjectionContext(() =>
      firstValueFrom(nextPermittedEnfActionsResolver(mockRoute, {} as never) as never),
    );

    expect(mockOpalFinesService.getResults).not.toHaveBeenCalled();
    expect(result).toEqual(emptyResultsResponse);
  });
  describe.each([false, undefined])('with release-1b-1-1 set to %s', (flag) => {
    it.each([
      { next: 'WOC, WOA', previous: true, ids: ['WOC', 'WOA'], params: { active: true } },
      { next: 'WOC, WOA', previous: false, ids: ['WOC', 'WOA'], params: { active: true } },
      {
        next: ' All ',
        previous: true,
        ids: [],
        params: { active: true, enforcement: true, enforcement_override: false },
      },
      {
        next: null,
        previous: false,
        ids: [],
        params: { active: true, enforcement: true, enforcement_override: false },
      },
      { next: null, previous: true, ids: null, params: null },
    ])(
      'preserves the pre-PR lookup for $next and previous action $previous',
      async ({ next, previous, ids, params }) => {
        flags = flag === undefined ? {} : { [RELEASE_1B_1_1_FEATURE_FLAG]: flag };
        const status = structuredClone(FINES_ACC_ENF_ACTION_SELECT_ENFORCEMENT_STATUS_MOCK);
        status.next_enforcement_action_data = next;
        if (!previous) status.last_enforcement_action = null;
        (mockRoute.paramMap.get as Mock).mockReturnValue('12345');
        mockOpalFinesService.getDefendantAccountEnforcementStatus.mockReturnValue(of(status));
        mockOpalFinesService.getResults.mockReturnValue(of(emptyResultsResponse));

        await TestBed.runInInjectionContext(() =>
          firstValueFrom(nextPermittedEnfActionsResolver(mockRoute, {} as never) as never),
        );

        if (ids === null) {
          expect(mockOpalFinesService.getResults).not.toHaveBeenCalled();
        } else {
          expect(mockOpalFinesService.getResults).toHaveBeenCalledExactlyOnceWith(ids, params);
        }
      },
    );
  });
});

import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, ResolveFn } from '@angular/router';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { IOpalFinesResultsRefData } from '@services/fines/opal-fines-service/interfaces/opal-fines-results-ref-data.interface';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { RELEASE_1B_1_1_FEATURE_FLAG } from '../../../constants/release-feature-flags.constant';
import { of, switchMap } from 'rxjs';
import { FINES_ACC_ENF_ACTION_SELECT_ALL_PERMITTED_ACTIONS } from '../../fines-acc-enf-action-select/constants/fines-acc-enf-action-select-next-permitted-actions.constant';
import { getNextPermittedActionIds } from '../../fines-acc-enf-action-select/utils/fines-acc-enf-action-next-permitted-actions.utils';

const EMPTY_NEXT_PERMITTED_ENF_ACTIONS: IOpalFinesResultsRefData = {
  count: 0,
  refData: [],
};

/**
 * Loads the permitted results for Add enforcement action. The parent route's release-1b guard controls access.
 *
 * With release-1b-1-1 explicitly enabled, the lookup requests active, manual enforcement results that do not
 * generate hearings. It leaves override eligibility unrestricted. Without a last action, it ignores any supplied
 * next-action IDs. With a last action, it sends explicit IDs, omits IDs for All, or skips the results request if
 * there are no permitted next actions.
 *
 * When release-1b-1-1 is off or missing, explicit IDs are looked up with only the active filter. A broad lookup
 * retains the active, enforcement and enforcement_override=false filters. An empty API response never triggers
 * a fallback lookup.
 */
export const nextPermittedEnfActionsResolver: ResolveFn<IOpalFinesResultsRefData> = (route: ActivatedRouteSnapshot) => {
  const accountId = route.paramMap.get('accountId');
  const opalFinesService = inject(OpalFines);

  const flags = inject(GlobalStore).featureFlags() as Record<string, unknown>;
  const useRevisedLookup = flags[RELEASE_1B_1_1_FEATURE_FLAG] === true;

  return opalFinesService.getDefendantAccountEnforcementStatus(Number(accountId)).pipe(
    switchMap((enforcementStatus) => {
      const nextPermittedActionIds = getNextPermittedActionIds(
        useRevisedLookup && !enforcementStatus.last_enforcement_action
          ? null
          : enforcementStatus.next_enforcement_action_data,
        FINES_ACC_ENF_ACTION_SELECT_ALL_PERMITTED_ACTIONS,
      );

      if (nextPermittedActionIds?.length === 0 && enforcementStatus.last_enforcement_action) {
        return of(EMPTY_NEXT_PERMITTED_ENF_ACTIONS);
      }

      if (!useRevisedLookup) {
        return nextPermittedActionIds?.length
          ? opalFinesService.getResults(nextPermittedActionIds, { active: true })
          : opalFinesService.getResults([], { active: true, enforcement: true, enforcement_override: false });
      }

      return opalFinesService.getResults(nextPermittedActionIds ?? [], {
        active: true,
        enforcement: true,
        manual_enforcement_only: true,
        generates_hearing: false,
      });
    }),
  );
};

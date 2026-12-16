import { IOpalUserState } from '@hmcts/opal-frontend-common/services/opal-user-service/interfaces';
import { OPAL_FINES_DRAFT_ACCOUNT_STATUSES } from '@services/fines/opal-fines-service/constants/opal-fines-draft-account-statues.constant';
import { IOpalFinesDraftAccountsSummary } from '@services/fines/opal-fines-service/interfaces/opal-fines-draft-accounts-summary.interface';
import { getFinesFpuPublishBusinessUnitIds } from './fines-fpu-publish-business-unit-ids.utils';

/** Applies the same eligibility and deduplication rules to ticket totals and publication requests. */
export function getFinesFpuEligibleDraftAccounts(
  summaries: IOpalFinesDraftAccountsSummary[],
  userState: IOpalUserState,
): IOpalFinesDraftAccountsSummary[] {
  const permittedBusinessUnitIds = new Set(getFinesFpuPublishBusinessUnitIds(userState));
  const eligibleDrafts = new Map<number, IOpalFinesDraftAccountsSummary>();

  for (const draft of summaries) {
    if (
      permittedBusinessUnitIds.has(draft.business_unit_id) &&
      draft.account_status === OPAL_FINES_DRAFT_ACCOUNT_STATUSES.submitted &&
      !eligibleDrafts.has(draft.draft_account_id)
    ) {
      eligibleDrafts.set(draft.draft_account_id, draft);
    }
  }

  return [...eligibleDrafts.values()];
}

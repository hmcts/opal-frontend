import { IOpalUserState } from '@hmcts/opal-frontend-common/services/opal-user-service/interfaces';
import { OPAL_FINES_DRAFT_ACCOUNT_STATUSES } from '@services/fines/opal-fines-service/constants/opal-fines-draft-account-statues.constant';
import { IOpalFinesDraftAccountsBulkPatchRequestItem } from '@services/fines/opal-fines-service/interfaces/opal-fines-draft-accounts-bulk-patch-request-item.interface';
import { IOpalFinesDraftAccountsSummary } from '@services/fines/opal-fines-service/interfaces/opal-fines-draft-accounts-summary.interface';
import { getFinesFpuEligibleDraftAccounts } from './fines-fpu-eligible-draft-accounts.utils';

/** Maps eligible drafts in the selected business units to bulk publish request items. */
export function buildFinesFpuPublishPayload(
  drafts: IOpalFinesDraftAccountsSummary[],
  userState: IOpalUserState,
  selectedBusinessUnitIds: readonly number[],
): IOpalFinesDraftAccountsBulkPatchRequestItem[] {
  const selected = new Set(selectedBusinessUnitIds);
  return getFinesFpuEligibleDraftAccounts(drafts, userState)
    .filter((draft) => selected.has(draft.business_unit_id))
    .map((draft) => ({
      draftAccountId: draft.draft_account_id,
      accountStatus: OPAL_FINES_DRAFT_ACCOUNT_STATUSES.publishPending,
      reasonText: null,
      timelineData: null,
    }));
}

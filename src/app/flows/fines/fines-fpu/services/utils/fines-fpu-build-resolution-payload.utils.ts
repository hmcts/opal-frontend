import { OPAL_FINES_DRAFT_ACCOUNT_STATUSES } from '@services/fines/opal-fines-service/constants/opal-fines-draft-account-statues.constant';
import { IOpalFinesDraftAccountPatchRequestPayload } from '@services/fines/opal-fines-service/interfaces/opal-fines-draft-account-patch-request-payload.interface';
import { FinesFpuResolution } from '../../types/fines-fpu-resolution.type';

/**
 * Builds the status and reason the service uses to record a ticket history entry.
 *
 * @param outcome - Further action keeps the publishing failure open. Resolution closes it.
 * @param details - Supporting note from the validated form.
 * @returns The API status label and the trimmed note, with null for an empty note.
 */
export function buildFinesFpuResolutionPayload(
  outcome: FinesFpuResolution,
  details: string,
): IOpalFinesDraftAccountPatchRequestPayload {
  return {
    account_status:
      outcome === 'furtherAction'
        ? OPAL_FINES_DRAFT_ACCOUNT_STATUSES.publishFailed
        : OPAL_FINES_DRAFT_ACCOUNT_STATUSES.publishFailureResolved,
    reason_text: details.trim() || null,
  };
}

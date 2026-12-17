import { OPAL_FINES_DRAFT_ACCOUNT_STATUSES } from '@services/fines/opal-fines-service/constants/opal-fines-draft-account-statues.constant';
import { IOpalFinesDraftAccountsSummary } from '@services/fines/opal-fines-service/interfaces/opal-fines-draft-accounts-summary.interface';
import { FINES_ACCOUNT_TYPES } from '../../../constants/fines-account-types.constant';
import { IFinesFpuUploadErrorRow } from '../../interfaces/fines-fpu-upload-error-row.interface';

export function mapFinesFpuUploadErrors(
  summaries: readonly IOpalFinesDraftAccountsSummary[],
  businessUnitIds: readonly number[],
): IFinesFpuUploadErrorRow[] {
  const permittedIds = new Set(businessUnitIds);
  const failedStatuses = [OPAL_FINES_DRAFT_ACCOUNT_STATUSES.publishFailed, 'PUBLISHING_FAILED'];

  return summaries
    .filter(
      (summary) =>
        permittedIds.has(summary.business_unit_id) &&
        summary.account_type === FINES_ACCOUNT_TYPES['Fixed Penalty'] &&
        failedStatuses.includes(summary.account_status),
    )
    .map(({ draft_account_id, account_snapshot, status_message }) => ({
      draftAccountId: draft_account_id,
      name: account_snapshot.defendant_name || null,
      error: status_message || null,
      ticketNumber: account_snapshot.ticket_number || null,
      issuingAuthority: account_snapshot.issuing_authority || null,
      businessUnitName: account_snapshot.business_unit_name || null,
    }));
}

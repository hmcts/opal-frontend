import { type IOpalUserBusinessUnitUser } from '@hmcts/opal-frontend-common/services/opal-user-service/interfaces';
import { FINES_ACC_RESTRICTED_ACCOUNT_STATUS_CODES } from '../constants/fines-acc-restricted-account-status-codes.constant';
import { type IOpalFinesAccountDefendantDetailsHeader } from '../fines-acc-defendant-details/interfaces/fines-acc-defendant-details-header.interface';
import { type TFinesAccWriteOffEntryDecision } from './types/fines-acc-write-off-entry-decision.type';

/** Gives a grant in the owning business unit precedence over grants elsewhere. */
export function getWriteOffEntryDecision({
  heading,
  permissionId,
  releaseEnabled,
  businessUnits,
}: {
  heading: IOpalFinesAccountDefendantDetailsHeader;
  permissionId: number | undefined;
  releaseEnabled: boolean;
  businessUnits: readonly IOpalUserBusinessUnitUser[] | undefined;
}): TFinesAccWriteOffEntryDecision {
  if (
    !releaseEnabled ||
    permissionId === undefined ||
    !Number.isSafeInteger(permissionId) ||
    permissionId <= 0 ||
    heading.allow_writeoffs !== true
  ) {
    return 'unavailable';
  }

  const businessUnitId = Number(heading.business_unit_summary?.business_unit_id);
  const balance = heading.payment_state_summary?.account_balance;
  const statusCode = heading.account_status_reference?.account_status_code;
  if (
    !Number.isSafeInteger(businessUnitId) ||
    businessUnitId <= 0 ||
    balance == null ||
    !Number.isFinite(balance) ||
    balance >= 0 ||
    !statusCode ||
    (statusCode !== 'TS' && FINES_ACC_RESTRICTED_ACCOUNT_STATUS_CODES.includes(statusCode))
  ) {
    return 'unavailable';
  }

  let hasOtherBusinessUnitGrant = false;

  for (const businessUnit of businessUnits ?? []) {
    if (businessUnit.permissions?.some((permission) => permission.permission_id === permissionId)) {
      if (businessUnit.business_unit_id === businessUnitId) {
        return 'allowed';
      }

      hasOtherBusinessUnitGrant = true;
    }
  }

  return hasOtherBusinessUnitGrant ? 'denied' : 'unavailable';
}

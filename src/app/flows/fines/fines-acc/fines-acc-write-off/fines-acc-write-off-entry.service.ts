import { inject, Injectable } from '@angular/core';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { RELEASE_1C_WRITE_OFF_FEATURE_FLAG } from '../../constants/release-feature-flags.constant';
import { FINES_ACC_RESTRICTED_ACCOUNT_STATUS_CODES } from '../constants/fines-acc-restricted-account-status-codes.constant';
import { IOpalFinesAccountDefendantDetailsHeader } from '../fines-acc-defendant-details/interfaces/fines-acc-defendant-details-header.interface';
import { TFinesAccWriteOffEntryDecision } from './types/fines-acc-write-off-entry-decision.type';

@Injectable({ providedIn: 'root' })
export class FinesAccWriteOffEntryService {
  private readonly globalStore = inject(GlobalStore);

  public getDecision(
    heading: IOpalFinesAccountDefendantDetailsHeader,
    permissionId: number | undefined,
  ): TFinesAccWriteOffEntryDecision {
    const flags = this.globalStore.featureFlags() as Record<string, unknown>;
    if (
      flags[RELEASE_1C_WRITE_OFF_FEATURE_FLAG] !== true ||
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

    const businessUnits = this.globalStore.userState()?.business_unit_users ?? [];
    let hasOtherBusinessUnitGrant = false;

    for (const businessUnit of businessUnits) {
      if (businessUnit.permissions?.some((permission) => permission.permission_id === permissionId)) {
        if (businessUnit.business_unit_id === businessUnitId) {
          return 'allowed';
        }

        hasOtherBusinessUnitGrant = true;
      }
    }

    return hasOtherBusinessUnitGrant ? 'denied' : 'unavailable';
  }
}

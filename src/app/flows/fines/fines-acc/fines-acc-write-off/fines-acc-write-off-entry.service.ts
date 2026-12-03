import { inject, Injectable } from '@angular/core';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { catchError, defaultIfEmpty, defer, EMPTY, filter, map, Observable, of, take, throwError } from 'rxjs';
import { RELEASE_1C_WRITE_OFF_FEATURE_FLAG } from '../../constants/release-feature-flags.constant';
import { FINES_ACC_RESTRICTED_ACCOUNT_STATUS_CODES } from '../constants/fines-acc-restricted-account-status-codes.constant';
import { IOpalFinesAccountDefendantDetailsHeader } from '../fines-acc-defendant-details/interfaces/fines-acc-defendant-details-header.interface';
import { IFinesAccWriteOffHeading } from '../interfaces/fines-acc-write-off-heading.interface';
import { FinesAccountStore } from '../stores/fines-acc.store';
import { TFinesAccWriteOffEntryDecision } from './types/fines-acc-write-off-entry-decision.type';

@Injectable({ providedIn: 'root' })
export class FinesAccWriteOffEntryService {
  private readonly accountStore = inject(FinesAccountStore);
  private readonly globalStore = inject(GlobalStore);
  private readonly opalFines = inject(OpalFines);

  private isEntryConfigured(permissionId: number | undefined): permissionId is number {
    const flags = this.globalStore.featureFlags() as Record<string, unknown>;

    return (
      flags[RELEASE_1C_WRITE_OFF_FEATURE_FLAG] === true &&
      permissionId !== undefined &&
      Number.isSafeInteger(permissionId) &&
      permissionId > 0
    );
  }

  private isEligibleHeading(
    accountId: number,
    heading: IFinesAccWriteOffHeading | null,
  ): heading is IFinesAccWriteOffHeading {
    return (
      heading?.accountId === accountId &&
      heading.allowWriteOffs === true &&
      heading.businessUnitId !== null &&
      heading.accountBalance !== null &&
      Number.isFinite(heading.accountBalance) &&
      heading.accountBalance < 0 &&
      !!heading.statusCode &&
      (heading.statusCode === 'TS' || !FINES_ACC_RESTRICTED_ACCOUNT_STATUS_CODES.includes(heading.statusCode))
    );
  }

  private loadHeading(accountId: number): Observable<IOpalFinesAccountDefendantDetailsHeader | null> {
    return defer(() => {
      const isCurrentRead = this.accountStore.startWriteOffHeadingRead(accountId);
      if (!isCurrentRead) {
        return of(null);
      }

      return this.opalFines.getDefendantAccountHeadingData(accountId).pipe(
        take(1),
        catchError((error: unknown) => (isCurrentRead() ? throwError(() => error) : EMPTY)),
        map((header) => {
          if (!isCurrentRead()) {
            return null;
          }

          this.setHeadingFromHeader(accountId, header);
          return header;
        }),
      );
    });
  }

  public setHeadingFromHeader(accountId: number, header: IOpalFinesAccountDefendantDetailsHeader): void {
    const businessUnitId = Number(header.business_unit_summary?.business_unit_id);

    this.accountStore.setWriteOffHeading({
      accountId,
      allowWriteOffs: header.allow_writeoffs === true,
      statusCode: header.account_status_reference?.account_status_code ?? null,
      accountBalance: header.payment_state_summary?.account_balance ?? null,
      businessUnitId: Number.isSafeInteger(businessUnitId) && businessUnitId > 0 ? businessUnitId : null,
    });
  }

  public refreshHeading(accountId: number): Observable<IOpalFinesAccountDefendantDetailsHeader> {
    return this.loadHeading(accountId).pipe(filter((header) => header !== null));
  }

  public getDecision(accountId: number, permissionId: number | undefined): TFinesAccWriteOffEntryDecision {
    const heading = this.accountStore.writeOffHeading();
    if (!this.isEntryConfigured(permissionId) || !this.isEligibleHeading(accountId, heading)) {
      return 'unavailable';
    }

    const businessUnits = this.globalStore.userState()?.business_unit_users ?? [];
    let hasOtherBusinessUnitGrant = false;

    for (const businessUnit of businessUnits) {
      if (businessUnit.permissions?.some((permission) => permission.permission_id === permissionId)) {
        if (businessUnit.business_unit_id === heading.businessUnitId) {
          return 'allowed';
        }

        hasOtherBusinessUnitGrant = true;
      }
    }

    return hasOtherBusinessUnitGrant ? 'denied' : 'unavailable';
  }

  public getDecisionForRoute(
    accountId: number,
    permissionId: number | undefined,
  ): Observable<TFinesAccWriteOffEntryDecision> {
    return defer(() => {
      if (accountId !== this.accountStore.account_id() || !this.isEntryConfigured(permissionId)) {
        return of('unavailable' as const);
      }

      if (this.accountStore.writeOffHeading()?.accountId === accountId) {
        return of(this.getDecision(accountId, permissionId));
      }

      return this.loadHeading(accountId).pipe(
        map(
          (header): TFinesAccWriteOffEntryDecision =>
            header === null ? 'unavailable' : this.getDecision(accountId, permissionId),
        ),
        defaultIfEmpty('unavailable' as const),
        catchError(() => of('unavailable' as const)),
      );
    });
  }
}

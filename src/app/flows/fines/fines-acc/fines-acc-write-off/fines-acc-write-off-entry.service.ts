import { HttpContext } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { SUPPRESS_HTTP_ERROR_PRESENTATION } from '@app/interceptors/http-error-presentation.interceptor';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { catchError, defaultIfEmpty, defer, EMPTY, finalize, map, Observable, of, take, takeUntil } from 'rxjs';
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

  private loadHeading(
    accountId: number,
    source: 'details' | 'route',
  ): Observable<IOpalFinesAccountDefendantDetailsHeader> {
    return defer(() => {
      const read = this.accountStore.startWriteOffHeadingRead(accountId, source === 'details');
      if (!read) return EMPTY;

      const heading$ =
        source === 'details'
          ? this.opalFines.getDefendantAccountHeadingData(accountId)
          : this.opalFines.getDefendantAccountHeadingData(
              accountId,
              new HttpContext().set(SUPPRESS_HTTP_ERROR_PRESENTATION, true),
            );

      return heading$.pipe(
        takeUntil(read.cancelled$),
        take(1),
        map((header) => {
          read.setHeading(this.toWriteOffHeading(accountId, header), header.version);
          return header;
        }),
        finalize(read.finish),
      );
    });
  }

  private toWriteOffHeading(
    accountId: number,
    header: IOpalFinesAccountDefendantDetailsHeader,
  ): IFinesAccWriteOffHeading | null {
    if (header.defendant_account_id !== String(accountId)) return null;

    const businessUnitId = Number(header.business_unit_summary?.business_unit_id);

    return {
      accountId,
      allowWriteOffs: header.allow_writeoffs === true,
      statusCode: header.account_status_reference?.account_status_code ?? null,
      accountBalance: header.payment_state_summary?.account_balance ?? null,
      businessUnitId: Number.isSafeInteger(businessUnitId) && businessUnitId > 0 ? businessUnitId : null,
    };
  }

  public setHeadingFromHeader(accountId: number, header: IOpalFinesAccountDefendantDetailsHeader): void {
    if (accountId === this.accountStore.defendantAccountId()) {
      this.accountStore.setWriteOffHeading(this.toWriteOffHeading(accountId, header));
    }
  }

  public refreshHeading(accountId: number): Observable<IOpalFinesAccountDefendantDetailsHeader> {
    return this.loadHeading(accountId, 'details');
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
      if (accountId !== this.accountStore.defendantAccountId() || !this.isEntryConfigured(permissionId)) {
        return of('unavailable' as const);
      }

      if (this.accountStore.writeOffHeading()?.accountId === accountId) {
        return of(this.getDecision(accountId, permissionId));
      }

      if (this.accountStore.hasPendingDetailsHeadingRead()) {
        return of('unavailable' as const);
      }

      return this.loadHeading(accountId, 'route').pipe(
        map(() => this.getDecision(accountId, permissionId)),
        defaultIfEmpty('unavailable' as const),
        catchError(() => of('unavailable' as const)),
      );
    });
  }
}

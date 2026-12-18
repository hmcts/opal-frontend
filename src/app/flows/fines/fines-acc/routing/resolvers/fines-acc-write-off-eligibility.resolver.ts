import { HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, RedirectCommand, ResolveFn, Router } from '@angular/router';
import { FINES_PERMISSIONS } from '@constants/fines-permissions.constant';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { map, Observable } from 'rxjs';
import { RELEASE_1C_WRITE_OFF_FEATURE_FLAG } from '../../../constants/release-feature-flags.constant';
import { IOpalFinesAccountDefendantDetailsHeader } from '../../fines-acc-defendant-details/interfaces/fines-acc-defendant-details-header.interface';
import { getWriteOffEntryDecision } from '../../fines-acc-write-off/fines-acc-write-off-entry-decision.utils';
import { getWriteOffImpositionsUrl } from '../../fines-acc-write-off/fines-acc-write-off-navigation';
import { FinesAccountStore } from '../../stores/fines-acc.store';

/** Rechecks the current account after the account context and release guards have passed. */
export function resolveFinesAccWriteOffEligibility(
  route: ActivatedRouteSnapshot,
  expectedDecision: 'allowed' | 'denied',
  http?: HttpClient,
): Observable<IOpalFinesAccountDefendantDetailsHeader | RedirectCommand> {
  const accountId = Number(route.paramMap.get('accountId'));
  const accountStore = inject(FinesAccountStore);
  const globalStore = inject(GlobalStore);
  const router = inject(Router);
  const returnToImpositions = () => new RedirectCommand(getWriteOffImpositionsUrl(router, accountId));

  const api = inject(OpalFines);
  const heading$ = http
    ? api.getDefendantAccountHeadingData(accountId, http)
    : api.getDefendantAccountHeadingData(accountId);
  return heading$.pipe(
    map((heading) => {
      if (heading.defendant_account_id !== String(accountId) || accountStore.account_id() !== accountId) {
        return returnToImpositions();
      }
      if (heading.version === null) {
        return returnToImpositions();
      }

      accountStore.compareVersion(heading.version);
      if (accountStore.hasVersionMismatch()) return returnToImpositions();

      const flags = globalStore.featureFlags() as Record<string, unknown>;
      const decision = getWriteOffEntryDecision({
        heading,
        permissionId: FINES_PERMISSIONS['write-off'],
        releaseEnabled: flags[RELEASE_1C_WRITE_OFF_FEATURE_FLAG] === true,
        businessUnits: globalStore.userState()?.business_unit_users,
      });
      return decision === expectedDecision ? heading : returnToImpositions();
    }),
  );
}

export const finesAccWriteOffEligibilityResolver =
  (expectedDecision: 'allowed' | 'denied'): ResolveFn<true> =>
  (route) =>
    resolveFinesAccWriteOffEligibility(route, expectedDecision).pipe(
      map((result) => (result instanceof RedirectCommand ? result : true)),
    );

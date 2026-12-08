import { inject } from '@angular/core';
import { RedirectCommand, ResolveFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { FINES_PERMISSIONS } from '@constants/fines-permissions.constant';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { FinesAccWriteOffEntryService } from '../../fines-acc-write-off/fines-acc-write-off-entry.service';
import {
  getDefendantAccountRoute,
  getWriteOffImpositionsUrl,
} from '../../fines-acc-write-off/fines-acc-write-off-navigation';
import { FinesAccPayloadService } from '../../services/fines-acc-payload.service';
import { FinesAccountStore } from '../../stores/fines-acc.store';
import { FINES_ACC_DEFENDANT_ROUTING_PATHS } from '../constants/fines-acc-defendant-routing-paths.constant';
import { FINES_ACC_WRITE_OFF_ROUTING_PATHS } from '../constants/fines-acc-write-off-routing-paths.constant';

/** Resolves the write-off entry decision after the account and release guards pass. */
export const finesAccWriteOffEntryResolver: ResolveFn<true | RedirectCommand> = (route) => {
  const accountStore = inject(FinesAccountStore);
  const entry = inject(FinesAccWriteOffEntryService);
  const router = inject(Router);
  const opalFines = inject(OpalFines);
  const payloadService = inject(FinesAccPayloadService);
  const accountId = Number(route.paramMap.get('accountId'));
  const accountDetails = () =>
    new RedirectCommand(
      router.createUrlTree([
        ...getDefendantAccountRoute(accountId),
        FINES_ACC_DEFENDANT_ROUTING_PATHS.children.details,
      ]),
    );
  // Creditor and defendant account IDs share the generic account store.
  if (accountStore.writeOffAccountId() !== accountId) {
    return accountDetails();
  }

  const cachedHeading = accountStore.hasVersionMismatch() ? null : accountStore.writeOffHeading();
  const refresh$ = cachedHeading
    ? of(null)
    : opalFines.getDefendantAccountHeadingData(accountId).pipe(catchError(() => of(null)));

  return refresh$.pipe(
    map((refreshedHeading) => {
      if (accountStore.writeOffAccountId() !== accountId) {
        return accountDetails();
      }
      const heading = cachedHeading ?? refreshedHeading;
      if (heading?.defendant_account_id !== String(accountId)) {
        return new RedirectCommand(getWriteOffImpositionsUrl(router, accountId));
      }

      const decision = entry.getDecision(heading, FINES_PERMISSIONS['write-off']);
      if (decision === 'allowed') {
        if (refreshedHeading) {
          accountStore.setAccountState(
            payloadService.transformDefendantAccountHeaderForStore(accountId, refreshedHeading),
            refreshedHeading,
          );
        }
        return true as const;
      }
      if (decision === 'denied') {
        const { root, denied } = FINES_ACC_WRITE_OFF_ROUTING_PATHS;
        return new RedirectCommand(router.createUrlTree([...getDefendantAccountRoute(accountId), root, denied]));
      }
      return new RedirectCommand(getWriteOffImpositionsUrl(router, accountId));
    }),
  );
};

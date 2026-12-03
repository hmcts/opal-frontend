import { inject, Injector } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { FINES_PERMISSIONS } from '@constants/fines-permissions.constant';
import { FINES_ROUTING_PATHS } from '@routing/fines/constants/fines-routing-paths.constant';
import { from, isObservable, map, of, switchMap, take } from 'rxjs';
import { FINES_ACC_DEFENDANT_DETAILS_TABS_KEYS } from '../../fines-acc-defendant-details/constants/fines-acc-defendant-details-tabs-keys.constant';
import { FinesAccWriteOffEntryService } from '../../fines-acc-write-off/fines-acc-write-off-entry.service';
import { FinesAccountStore } from '../../stores/fines-acc.store';
import { FINES_ACC_DEFENDANT_ROUTING_PATHS } from '../constants/fines-acc-defendant-routing-paths.constant';
import { FINES_ACC_ROUTING_PATHS } from '../constants/fines-acc-routing-paths.constant';
import { FINES_ACC_WRITE_OFF_ROUTING_PATHS } from '../constants/fines-acc-write-off-routing-paths.constant';
import { finesAccStateGuard } from './fines-acc-state-guard/fines-acc-state.guard';

export const finesAccWriteOffEntryGuard: CanActivateFn = (route, state) => {
  const injector = inject(Injector);
  // Angular can run guards in the same array concurrently. Wait for account context before checking Write Off.
  const accountContext = finesAccStateGuard(route, state);
  const accountContext$ = isObservable(accountContext) ? accountContext : from(Promise.resolve(accountContext));

  return accountContext$.pipe(
    take(1),
    switchMap((contextResult) => {
      if (contextResult !== true) {
        return of(contextResult);
      }

      const accountId = route.paramMap.get('accountId');
      const router = injector.get(Router);
      const accountPath = [
        `/${FINES_ROUTING_PATHS.root}`,
        FINES_ACC_ROUTING_PATHS.root,
        FINES_ACC_DEFENDANT_ROUTING_PATHS.root,
        accountId,
      ];
      const detailsPath = [...accountPath, FINES_ACC_DEFENDANT_ROUTING_PATHS.children.details];
      if (injector.get(FinesAccountStore).defendantAccountId() !== Number(accountId)) {
        return of(
          router.createUrlTree(detailsPath, { queryParams: route.queryParams, fragment: route.fragment ?? undefined }),
        );
      }

      const entry = route.data['writeOffEntry'];

      return injector
        .get(FinesAccWriteOffEntryService)
        .getDecisionForRoute(Number(accountId), FINES_PERMISSIONS['write-off'])
        .pipe(
          map((decision) => {
            if (entry === 'denied' && decision === 'denied') {
              return true;
            }

            if (entry === 'form') {
              if (decision === 'allowed') {
                return true;
              }

              if (decision === 'denied') {
                return router.createUrlTree([
                  ...accountPath,
                  FINES_ACC_WRITE_OFF_ROUTING_PATHS.root,
                  FINES_ACC_WRITE_OFF_ROUTING_PATHS.denied,
                ]);
              }
            }

            return router.createUrlTree(detailsPath, {
              fragment: FINES_ACC_DEFENDANT_DETAILS_TABS_KEYS.impositions,
            });
          }),
        );
    }),
  );
};

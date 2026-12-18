import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, createUrlTreeFromSnapshot, RedirectCommand, ResolveFn, Router } from '@angular/router';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { IOpalFinesResultRefData } from '@services/fines/opal-fines-service/interfaces/opal-fines-result-ref-data.interface';
import { catchError, map, of, switchMap } from 'rxjs';
import { FINES_ACC_DEFENDANT_ROUTING_PATHS } from '../../constants/fines-acc-defendant-routing-paths.constant';
import { IOpalFinesAccountDefendantDetailsHeader } from '../../../fines-acc-defendant-details/interfaces/fines-acc-defendant-details-header.interface';

export interface IEnforcementActionAddRouteData {
  heading: IOpalFinesAccountDefendantDetailsHeader;
  result: IOpalFinesResultRefData;
}

function redirectToEnforcement(route: ActivatedRouteSnapshot): RedirectCommand {
  const { children } = FINES_ACC_DEFENDANT_ROUTING_PATHS;
  return new RedirectCommand(
    createUrlTreeFromSnapshot(route.parent ?? route, [children.details], null, children.enforcement),
  );
}

/** Resolves the selected action using the current defendant's document language preference. */
export const enforcementActionResultResolver: ResolveFn<IEnforcementActionAddRouteData> = (route) => {
  const opalFines = inject(OpalFines);
  const router = inject(Router);
  const accountId = Number(route.paramMap.get('accountId'));
  const resultId = route.queryParamMap.get('resultId');

  if (!Number.isSafeInteger(accountId) || accountId <= 0) {
    return new RedirectCommand(router.parseUrl('/'));
  }
  if (!resultId) {
    return redirectToEnforcement(route);
  }

  const readOptions = { handleErrorsLocally: true };
  return opalFines.getDefendantAccountHeadingData(accountId, readOptions).pipe(
    switchMap((heading) => {
      const partyId = heading.defendant_account_party_id;
      if (!partyId) {
        return of(redirectToEnforcement(route));
      }

      return opalFines.getDefendantAccountParty(accountId, partyId, { ...readOptions, refresh: true }).pipe(
        switchMap(({ defendant_account_party: party }) => {
          if (!party) {
            return of(redirectToEnforcement(route));
          }

          const includeWelsh = party.language_preferences?.document_language_preference?.language_code === 'CY';
          return opalFines
            .getResult(resultId, true, { ...readOptions, includeWelsh })
            .pipe(map((result) => (result.active ? { heading, result } : redirectToEnforcement(route))));
        }),
      );
    }),
    catchError(() => of(redirectToEnforcement(route))),
  );
};

/** The employment-data denied page only needs the selected action's title. */
export const enforcementActionDeniedResultResolver: ResolveFn<IOpalFinesResultRefData> = (route) => {
  const opalFines = inject(OpalFines);
  const resultId = route.queryParamMap.get('resultId');
  if (!resultId) {
    return redirectToEnforcement(route);
  }

  return opalFines.getResult(resultId, true).pipe(
    map((result) => (result.active ? result : redirectToEnforcement(route))),
    catchError(() => of(redirectToEnforcement(route))),
  );
};

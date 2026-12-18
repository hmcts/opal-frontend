import { HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';
import { RedirectCommand, ResolveFn, Router } from '@angular/router';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { catchError, map, of, switchMap } from 'rxjs';
import {
  getWriteOffImpositionsUrl,
  getWriteOffSelectImpositionsUrl,
} from '../../fines-acc-write-off/fines-acc-write-off-navigation';
import { IFinesAccWriteOffAmountContext } from '../../fines-acc-write-off/interfaces/fines-acc-write-off-amount-context.interface';
import { TFinesAccWriteOffType } from '../../fines-acc-write-off/types/fines-acc-write-off-type.type';
import { getOutstandingImpositionBalance } from '../../fines-acc-write-off/utils/get-outstanding-imposition-balance.util';
import { FinesAccountStore } from '../../stores/fines-acc.store';
import { resolveFinesAccWriteOffEligibility } from './fines-acc-write-off-eligibility.resolver';
import { finesAccWriteOffPartialAmountResolver } from './fines-acc-write-off-partial-amount.resolver';

export const finesAccWriteOffAmountResolver =
  (type: TFinesAccWriteOffType): ResolveFn<IFinesAccWriteOffAmountContext> =>
  (route) => {
    const router = inject(Router);
    const api = inject(OpalFines);
    const http = inject(HttpClient);
    const store = inject(FinesAccountStore);
    const accountId = Number(route.paramMap.get('accountId'));
    const selection = type === 'partial' ? finesAccWriteOffPartialAmountResolver(route) : null;
    const returnToImpositions = new RedirectCommand(getWriteOffImpositionsUrl(router, accountId));

    return resolveFinesAccWriteOffEligibility(route, 'allowed', http).pipe(
      switchMap((heading) => {
        if (heading instanceof RedirectCommand) return of(heading);
        if (selection instanceof RedirectCommand) return of(selection);

        const snapshot = selection
          ? of(selection)
          : api
              .getDefendantAccountImpositionsTabData(accountId, http)
              .pipe(map(({ version }) => ({ rows: [], version, impositionIds: [] })));

        return snapshot.pipe(
          map(({ rows, version, impositionIds }) => {
            if (!version || version !== heading.version || store.account_id() !== accountId) {
              if (store.account_id() === accountId) store.setHasVersionMismatch(true);
              return returnToImpositions;
            }

            const eligibleRows = rows.filter(
              (row) => impositionIds.includes(row.imposition_id) && getOutstandingImpositionBalance(row) > 0,
            );
            if (eligibleRows.length !== impositionIds.length) {
              return new RedirectCommand(getWriteOffSelectImpositionsUrl(router, accountId));
            }
            return { accountId, type, heading, version, rows: eligibleRows };
          }),
        );
      }),
      catchError(() => of(returnToImpositions)),
    );
  };

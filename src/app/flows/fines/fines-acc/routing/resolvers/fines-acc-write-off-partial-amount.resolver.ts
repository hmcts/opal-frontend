import { inject } from '@angular/core';
import { RedirectCommand, ResolveFn, Router } from '@angular/router';
import { getDefendantAccountRoute } from '../../fines-acc-write-off/fines-acc-write-off-navigation';
import { IFinesAccWriteOffSelection } from '../../fines-acc-write-off/interfaces/fines-acc-write-off-selection.interface';
import { FinesAccountStore } from '../../stores/fines-acc.store';
import { FINES_ACC_WRITE_OFF_ROUTING_PATHS } from '../constants/fines-acc-write-off-routing-paths.constant';

export const finesAccWriteOffPartialAmountResolver: ResolveFn<IFinesAccWriteOffSelection | RedirectCommand> = (
  route,
) => {
  const selection = inject(FinesAccountStore).writeOffSelection();
  if (selection?.impositionIds.length) {
    return selection;
  }

  const { root, selectImpositions } = FINES_ACC_WRITE_OFF_ROUTING_PATHS;
  const accountId = Number(route.paramMap.get('accountId'));
  return new RedirectCommand(
    inject(Router).createUrlTree([...getDefendantAccountRoute(accountId), root, ...selectImpositions.split('/')]),
  );
};

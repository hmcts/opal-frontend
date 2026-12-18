import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, RedirectCommand, Router } from '@angular/router';
import { getWriteOffSelectImpositionsUrl } from '../../fines-acc-write-off/fines-acc-write-off-navigation';
import { IFinesAccWriteOffSelection } from '../../fines-acc-write-off/interfaces/fines-acc-write-off-selection.interface';
import { FinesAccountStore } from '../../stores/fines-acc.store';

export function finesAccWriteOffPartialAmountResolver(
  route: ActivatedRouteSnapshot,
): IFinesAccWriteOffSelection | RedirectCommand {
  const store = inject(FinesAccountStore);
  const accountId = Number(route.paramMap.get('accountId'));
  const selection = store.writeOffSelection();
  if (store.account_id() === accountId && selection?.impositionIds.length) {
    return selection;
  }

  return new RedirectCommand(getWriteOffSelectImpositionsUrl(inject(Router), accountId));
}

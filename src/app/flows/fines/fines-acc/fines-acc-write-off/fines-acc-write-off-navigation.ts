import { Router } from '@angular/router';
import { FINES_ROUTING_PATHS } from '@routing/fines/constants/fines-routing-paths.constant';
import { FINES_ACC_DEFENDANT_DETAILS_TABS_KEYS } from '../fines-acc-defendant-details/constants/fines-acc-defendant-details-tabs-keys.constant';
import { FINES_ACC_DEFENDANT_ROUTING_PATHS } from '../routing/constants/fines-acc-defendant-routing-paths.constant';
import { FINES_ACC_ROUTING_PATHS } from '../routing/constants/fines-acc-routing-paths.constant';

export function getDefendantAccountRoute(accountId: number) {
  return [
    `/${FINES_ROUTING_PATHS.root}`,
    FINES_ACC_ROUTING_PATHS.root,
    FINES_ACC_DEFENDANT_ROUTING_PATHS.root,
    accountId,
  ];
}

export function getWriteOffImpositionsUrl(router: Router, accountId: number) {
  return router.createUrlTree(
    [...getDefendantAccountRoute(accountId), FINES_ACC_DEFENDANT_ROUTING_PATHS.children.details],
    { fragment: FINES_ACC_DEFENDANT_DETAILS_TABS_KEYS.impositions },
  );
}

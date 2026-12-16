import { Router } from '@angular/router';
import { FINES_ROUTING_PATHS } from '@routing/fines/constants/fines-routing-paths.constant';
import { FINES_ACC_DEFENDANT_DETAILS_TABS_KEYS } from '../fines-acc-defendant-details/constants/fines-acc-defendant-details-tabs-keys.constant';
import { FINES_ACC_DEFENDANT_ROUTING_PATHS } from '../routing/constants/fines-acc-defendant-routing-paths.constant';
import { FINES_ACC_ROUTING_PATHS } from '../routing/constants/fines-acc-routing-paths.constant';

/** Builds the URL tree for returning from Write Off to the selected account's Impositions tab. */
export function getWriteOffImpositionsUrl(router: Router, accountId: number) {
  return router.createUrlTree(
    [
      `/${FINES_ROUTING_PATHS.root}`,
      FINES_ACC_ROUTING_PATHS.root,
      FINES_ACC_DEFENDANT_ROUTING_PATHS.root,
      accountId,
      FINES_ACC_DEFENDANT_ROUTING_PATHS.children.details,
    ],
    { fragment: FINES_ACC_DEFENDANT_DETAILS_TABS_KEYS.impositions },
  );
}

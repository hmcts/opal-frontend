import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { FINES_ROUTING_PATHS } from '@routing/fines/constants/fines-routing-paths.constant';
import { FINES_SUSPENSE_ITEM_ROUTING_PATHS } from '../constants/fines-suspense-item-routing-paths.constant';
import { FinesSuspenseItemStore } from '../../stores/fines-suspense-item.store';

/**
 * Requires the latest submitted search before opening results or rejection. Older browser-history
 * URLs return to Search so an old reference cannot be paired with a newer business unit.
 * A browser refresh also returns to Search because the criteria are held in memory.
 */
export const finesSuspenseItemFlowStateGuard: CanActivateFn = (route) => {
  const searchCriteria = inject(FinesSuspenseItemStore).searchCriteria();
  return searchCriteria?.reference === route.paramMap.get('suspenseItemId')
    ? true
    : inject(Router).createUrlTree([
        '/',
        FINES_ROUTING_PATHS.root,
        FINES_SUSPENSE_ITEM_ROUTING_PATHS.root,
        FINES_SUSPENSE_ITEM_ROUTING_PATHS.children.search,
      ]);
};

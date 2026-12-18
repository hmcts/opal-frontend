import { inject } from '@angular/core';
import { hasFlowStateGuard } from '@hmcts/opal-frontend-common/guards/has-flow-state';
import { FINES_ROUTING_PATHS } from '@routing/fines/constants/fines-routing-paths.constant';
import { FINES_SUSPENSE_ITEM_ROUTING_PATHS } from '../constants/fines-suspense-item-routing-paths.constant';
import { FinesSuspenseItemStore } from '../../stores/fines-suspense-item.store';

/** Requires a selected action before entering the rejection page. */
export const finesSuspenseItemActionRejectContextGuard = hasFlowStateGuard(
  () => inject(FinesSuspenseItemStore).selectedAction(),
  (action) => action !== null,
  () =>
    `/${FINES_ROUTING_PATHS.root}/${FINES_SUSPENSE_ITEM_ROUTING_PATHS.root}/${FINES_SUSPENSE_ITEM_ROUTING_PATHS.children.search}`,
);

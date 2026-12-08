import { inject } from '@angular/core';
import { hasFlowStateGuard } from '@hmcts/opal-frontend-common/guards/has-flow-state';
import { FINES_ROUTING_PATHS } from '@routing/fines/constants/fines-routing-paths.constant';
import { FINES_SUSPENSE_ITEM_ROUTING_PATHS } from '../constants/fines-suspense-item-routing-paths.constant';
import { FinesSuspenseItemStore } from '../../stores/fines-suspense-item.store';

/**
 * Requires a selected action so the rejection page can display the correct heading and reason.
 * The shared helper returns a redirect to Search when the in-memory action is absent, preserving
 * query parameters and the fragment. The separate flow-state and business-unit permission guards
 * validate the submitted reference and Manage permission; this guard only owns the action prerequisite.
 * @returns True when an action is selected, otherwise a UrlTree redirecting to Search.
 */
export const finesSuspenseItemActionRejectContextGuard = hasFlowStateGuard(
  () => inject(FinesSuspenseItemStore).selectedAction(),
  (action) => action !== null,
  () =>
    `/${FINES_ROUTING_PATHS.root}/${FINES_SUSPENSE_ITEM_ROUTING_PATHS.root}/${FINES_SUSPENSE_ITEM_ROUTING_PATHS.children.search}`,
);

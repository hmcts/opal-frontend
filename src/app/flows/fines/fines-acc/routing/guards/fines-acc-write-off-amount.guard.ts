import { CanDeactivateFn } from '@angular/router';
import { canDeactivateGuard } from '@hmcts/opal-frontend-common/guards/can-deactivate';
import type { FinesAccWriteOffAmountComponent } from '../../fines-acc-write-off/fines-acc-write-off-amount/fines-acc-write-off-amount.component';

/** Keep the amount page active until the write responds. */
export const canDeactivateWriteOffAmountGuard: CanDeactivateFn<FinesAccWriteOffAmountComponent> = (
  component,
  currentRoute,
  currentState,
  nextState,
) => !component.isWriteOffPending() && canDeactivateGuard(component, currentRoute, currentState, nextState);

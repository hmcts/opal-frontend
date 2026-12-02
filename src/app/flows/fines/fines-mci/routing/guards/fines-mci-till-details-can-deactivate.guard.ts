import { inject } from '@angular/core';
import { CanDeactivateFn } from '@angular/router';
import { canDeactivateGuard } from '@hmcts/opal-frontend-common/guards/can-deactivate';
import { FinesMciStore } from '../../stores/fines-mci.store';
import type { FinesMciCreateTillDetailsComponent } from '../../fines-mci-create-till/fines-mci-create-till-details/fines-mci-create-till-details.component';

/** Blocks departure during a till POST, then applies the usual unsaved-draft confirmation. */
export const finesMciTillDetailsCanDeactivateGuard: CanDeactivateFn<FinesMciCreateTillDetailsComponent> = (
  component,
  currentRoute,
  currentState,
  nextState,
) =>
  inject(FinesMciStore).pendingTillId() === null &&
  canDeactivateGuard(component, currentRoute, currentState, nextState);

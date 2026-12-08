import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';
import { FinesSuspenseItemStore } from '../../stores/fines-suspense-item.store';
import { FINES_SUSPENSE_ITEM_ACTIONS } from '../../constants/fines-suspense-item-actions.constant';
import { finesSuspenseItemActionRejectContextGuard } from './fines-suspense-item-action-reject-context.guard';

describe('finesSuspenseItemActionRejectContextGuard', () => {
  let store: InstanceType<typeof FinesSuspenseItemStore>;
  const runGuard = () =>
    TestBed.runInInjectionContext(() =>
      finesSuspenseItemActionRejectContextGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    store = TestBed.inject(FinesSuspenseItemStore);
  });

  it.each(Object.values(FINES_SUSPENSE_ITEM_ACTIONS))('allows the selected action %s', (action) => {
    store.setSelectedAction(action);
    expect(runGuard()).toBe(true);
  });

  it('returns to Search when no action is selected', () => {
    expect(runGuard()).toEqual(TestBed.inject(Router).createUrlTree(['/fines/suspense-item/search']));
  });
});

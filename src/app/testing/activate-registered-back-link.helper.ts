import { TestBed } from '@angular/core/testing';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';

/** Activates a page-owned callback in tests that mount the route without AppComponent. */
export function activateRegisteredBackLink(expectedId?: string): void {
  const link = TestBed.inject(GlobalStore).pageBackLink();
  if (!link?.onClick || link.hidden?.() || (expectedId && link.id !== expectedId)) {
    throw new Error(`Expected a visible Back action${expectedId ? ` with ID ${expectedId}` : ''}`);
  }
  link.onClick(new MouseEvent('click', { cancelable: true }));
}

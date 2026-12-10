import { TestBed } from '@angular/core/testing';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';

/** Checks registration in component mounts that do not render the application shell. */
export function expectRegisteredPageBackLink(): void {
  cy.wrap(null, { log: false }).should(() => {
    const link = TestBed.inject(GlobalStore).pageBackLink();
    expect(link, 'registered page Back link').to.exist;
    expect(link?.hidden?.(), 'page Back link visibility').not.to.equal(true);
  });
}

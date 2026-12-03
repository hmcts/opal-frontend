import { provideHttpClient } from '@angular/common/http';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { mount } from 'cypress/angular';
import { FinesSuspenseItemSearchComponent } from 'src/app/flows/fines/fines-suspense-item/fines-suspense-item-search/fines-suspense-item-search.component';
import { FinesSuspenseItemStore } from 'src/app/flows/fines/fines-suspense-item/stores/fines-suspense-item.store';
import { IOpalFinesBusinessUnitRefData } from 'src/app/flows/fines/services/opal-fines-service/interfaces/opal-fines-business-unit-ref-data.interface';
import { OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK } from 'src/app/flows/fines/services/opal-fines-service/mocks/opal-fines-suspense-item-summary.mock';
import { SEARCH_BUSINESS_UNITS } from '../mocks/search.mock';

interface SearchSetupOptions {
  businessUnits?: IOpalFinesBusinessUnitRefData;
  retainedBusinessUnitId?: number;
}

/** Mounts the real coordinating parent; resolved BU data is the external boundary. */
export const setupSuspenseSearch = (options: SearchSetupOptions = {}): void => {
  cy.intercept('GET', '**/suspense-accounts/*/suspense-items/*/summary', {
    statusCode: 200,
    body: structuredClone(OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK),
  }).as('summary');

  cy.document().then((document) => {
    // Representative document shell for component Axe checks; this does not test the route title resolver.
    document.documentElement.lang = 'en';
    document.title = 'OPAL - Search for suspense item';
  });

  mount('<main><app-fines-suspense-item-search /></main>', {
    imports: [FinesSuspenseItemSearchComponent],
    providers: [
      provideHttpClient(),
      provideRouter([]),
      {
        provide: ActivatedRoute,
        useValue: {
          snapshot: { data: { businessUnits: structuredClone(options.businessUnits ?? SEARCH_BUSINESS_UNITS) } },
        },
      },
      {
        provide: FinesSuspenseItemStore,
        useFactory: () => {
          const store = new FinesSuspenseItemStore();
          store.setSelectedBusinessUnitId(options.retainedBusinessUnitId ?? null);
          return store;
        },
      },
    ],
  }).then(({ fixture }) => {
    cy.wrap(fixture.debugElement.injector.get(FinesSuspenseItemStore)).as('suspenseStore');
  });
};

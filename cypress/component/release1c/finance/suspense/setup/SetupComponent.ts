import { provideHttpClient } from '@angular/common/http';
import { ActivatedRoute, provideRouter, Router } from '@angular/router';
import { mount } from 'cypress/angular';
import { FinesSuspenseItemSearchComponent } from 'src/app/flows/fines/fines-suspense-item/fines-suspense-item-search/fines-suspense-item-search.component';
import { FinesSuspenseItemStore } from 'src/app/flows/fines/fines-suspense-item/stores/fines-suspense-item.store';
import { IOpalFinesBusinessUnitRefData } from 'src/app/flows/fines/services/opal-fines-service/interfaces/opal-fines-business-unit-ref-data.interface';
import { SEARCH_BUSINESS_UNITS } from '../mocks/search.mock';

interface SearchSetupOptions {
  businessUnits?: IOpalFinesBusinessUnitRefData;
  retainedBusinessUnitId?: number;
}

/** Mounts the real coordinating parent; resolved BU data is the external boundary. */
export const setupSuspenseSearch = (options: SearchSetupOptions = {}): void => {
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
          const retainedId = options.retainedBusinessUnitId ?? null;
          const unit = (options.businessUnits ?? SEARCH_BUSINESS_UNITS).refData.find(
            (businessUnit) => businessUnit.business_unit_id === retainedId,
          );
          store.setSelectedBusinessUnit(retainedId, unit?.business_unit_name ?? null);
          return store;
        },
      },
    ],
  }).then(({ fixture }) => {
    const injector = fixture.debugElement.injector;
    cy.stub(injector.get(Router), 'navigate').as('navigateToResults').resolves(true);
    cy.wrap(injector.get(FinesSuspenseItemStore)).as('suspenseStore');
  });
};

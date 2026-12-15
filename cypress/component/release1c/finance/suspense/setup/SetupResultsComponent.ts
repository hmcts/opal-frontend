import { provideHttpClient } from '@angular/common/http';
import { provideRouter, Router } from '@angular/router';
import { routePermissionsGuard } from '@hmcts/opal-frontend-common/guards/route-permissions';
import { mount } from 'cypress/angular';
import { FinesSuspenseItemComponent } from 'src/app/flows/fines/fines-suspense-item/fines-suspense-item.component';
import { routing } from 'src/app/flows/fines/fines-suspense-item/routing/fines-suspense-item.routes';
import { FinesSuspenseItemStore } from 'src/app/flows/fines/fines-suspense-item/stores/fines-suspense-item.store';
import { FINES_SUSPENSE_ITEM_ROUTING_PATHS } from 'src/app/flows/fines/fines-suspense-item/routing/constants/fines-suspense-item-routing-paths.constant';
import { RESULTS_BUSINESS_UNITS_MOCK, RESULTS_SEARCH_MOCK } from '../mocks/results.mock';
import { resultsPath, SUSPENSE_ROOT } from './results-paths';

export const setupResultsComponent = () => {
  // Exercise the production results resolver, flow guard, leave guard and route reuse.
  // Login/permissions and BU retrieval are outside this component boundary.
  const routes = routing.map((route) => ({
    ...route,
    canActivate: route.canActivate?.filter((guard) => guard !== routePermissionsGuard),
    resolve:
      route.path === FINES_SUSPENSE_ITEM_ROUTING_PATHS.children.search
        ? { ...route.resolve, businessUnits: () => structuredClone(RESULTS_BUSINESS_UNITS_MOCK) }
        : route.resolve,
  }));

  return mount(FinesSuspenseItemComponent, {
    providers: [
      provideHttpClient(),
      provideRouter([{ path: SUSPENSE_ROOT.slice(1), children: routes }]),
      {
        provide: FinesSuspenseItemStore,
        useFactory: () => {
          const store = new FinesSuspenseItemStore();
          const criteria = structuredClone(RESULTS_SEARCH_MOCK);
          store.setSelectedBusinessUnit(criteria.businessUnitId, criteria.businessUnitName);
          store.setSearchCriteria(criteria);
          return store;
        },
      },
    ],
  }).then(({ fixture }) => {
    // Represent the application's main landmark in the isolated component document.
    fixture.nativeElement.setAttribute('role', 'main');
    fixture.nativeElement.ownerDocument.documentElement.lang = 'en';
    const router = fixture.componentRef.injector.get(Router);
    cy.wrap(router).as('suspenseRouter');
    cy.wrap(fixture.componentRef.injector.get(FinesSuspenseItemStore)).as('suspenseStore');
    return cy.then(() => router.navigateByUrl(resultsPath(RESULTS_SEARCH_MOCK.reference)));
  });
};

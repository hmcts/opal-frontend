import { Routes } from '@angular/router';
import { authGuard } from '@hmcts/opal-frontend-common/guards/auth';
import { canDeactivateGuard } from '@hmcts/opal-frontend-common/guards/can-deactivate';
import { routePermissionsGuard } from '@hmcts/opal-frontend-common/guards/route-permissions';
import { TitleResolver } from '@hmcts/opal-frontend-common/resolvers/title';
import { PRIMARY_NAV_HIDDEN_ROUTE_DATA } from '@app/constants/route-data.constant';
import { FINES_PERMISSIONS } from '@app/constants/fines-permissions.constant';
import { FINES_FPU_ROUTE_DATA_KEYS } from '../constants/fines-fpu-route-data-keys.constant';
import { FINES_FPU_ROUTING_PATHS } from './constants/fines-fpu-routing-paths.constant';
import { FINES_FPU_ROUTING_TITLES } from './constants/fines-fpu-routing-titles.constant';
import { finesFpuTabResolver } from './resolvers/fines-fpu-tab.resolver';
import { finesFpuTicketResolver } from './resolvers/fines-fpu-ticket.resolver';

export const routing: Routes = [
  {
    path: '',
    pathMatch: 'full',
    /** Lazily loads the fixed penalty uploads tab container. */
    loadComponent: () => import('../fines-fpu-tabs/fines-fpu-tabs.component').then((c) => c.FinesFpuTabsComponent),
    canActivate: [authGuard, routePermissionsGuard],
    data: {
      routePermissionId: [FINES_PERMISSIONS['publish-fixed-penalty']],
      title: FINES_FPU_ROUTING_TITLES.root,
    },
    resolve: {
      title: TitleResolver,
      [FINES_FPU_ROUTE_DATA_KEYS.draftAccounts]: finesFpuTabResolver,
    },
  },
  {
    path: FINES_FPU_ROUTING_PATHS.children['ticketHistoryDetails'],
    loadComponent: () =>
      import('../fines-fpu-ticket-history-details/fines-fpu-ticket-history-details.component').then(
        (c) => c.FinesFpuTicketHistoryDetailsComponent,
      ),
    canActivate: [authGuard, routePermissionsGuard],
    canDeactivate: [canDeactivateGuard],
    runGuardsAndResolvers: (current, next) =>
      current.queryParamMap.get('draftAccountId') !== next.queryParamMap.get('draftAccountId'),
    data: {
      routePermissionId: [FINES_PERMISSIONS['publish-fixed-penalty']],
      title: FINES_FPU_ROUTING_TITLES.ticketHistoryDetails,
      ...PRIMARY_NAV_HIDDEN_ROUTE_DATA,
    },
    resolve: {
      title: TitleResolver,
      [FINES_FPU_ROUTE_DATA_KEYS.ticket]: finesFpuTicketResolver,
    },
  },
];

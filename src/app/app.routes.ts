import { routing as pagesRouting } from '@routing/pages/pages.routes';
import { routing as flowsRouting } from '@routing/flows/flows.routes';
import { routing as commonRouting } from '@hmcts/opal-frontend-common/pages';
import { authGuard } from '@hmcts/opal-frontend-common/guards/auth';
import { accountGuard } from '@hmcts/opal-frontend-common/guards/account';
import { Routes } from '@angular/router';

export const routes: Routes = [
  ...commonRouting,
  ...pagesRouting,
  // Angular can run peer guards concurrently. Finish authentication before loading account or permission data.
  {
    path: '',
    canActivate: [authGuard],
    runGuardsAndResolvers: 'always',
    children: [
      {
        path: '',
        canActivate: [accountGuard],
        runGuardsAndResolvers: 'always',
        children: flowsRouting,
      },
    ],
  },
];

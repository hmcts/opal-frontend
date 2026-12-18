import { EnvironmentProviders, Provider } from '@angular/core';
import { Routes } from '@angular/router';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { FinesAccountStore } from 'src/app/flows/fines/fines-acc/stores/fines-acc.store';

export interface IComponentProperties {
  accountId: string | `${number}`;
  routeRoot?: 'defendant' | 'minor-creditor';
  routeSegments?: string[];
  targetPath?: string;
  routerConfig?: Routes;
  httpClientProvider?: EnvironmentProviders;
  additionalProviders?: Provider[];
  globalStoreFactory?: () => InstanceType<typeof GlobalStore>;
  finesAccountStoreFactory?: () => InstanceType<typeof FinesAccountStore>;
  userStateDomain?: string;
  fragments:
    | 'at-a-glance'
    | 'creditor'
    | 'defendant'
    | 'parent-or-guardian'
    | 'payment-terms'
    | 'enforcement'
    | 'impositions'
    | 'history-and-notes'
    | 'consolidated-accounts'
    | 'fixed-penalty'
    | 'payment-terms'
    | undefined;
  interceptedRoutes?: string[];
}

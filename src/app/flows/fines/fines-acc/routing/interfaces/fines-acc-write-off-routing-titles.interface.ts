import { IChildRoutingPaths } from '@hmcts/opal-frontend-common/pages/routing/interfaces';

export interface IFinesAccWriteOffRoutingTitles extends IChildRoutingPaths {
  root: string;
  children: {
    selectType: string;
    fullAmount: string;
    partialAmount: string;
    selectImpositions: string;
    denied: string;
  };
}

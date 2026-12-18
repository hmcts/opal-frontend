import { IFinesSuspenseItemRoutingPaths } from '../interfaces/fines-suspense-item-routing-paths.interface';

export const FINES_SUSPENSE_ITEM_ROUTING_PATHS: IFinesSuspenseItemRoutingPaths = {
  root: 'suspense-item',
  children: {
    search: 'search',
    results: ':suspenseItemId/results',
    actionReject: ':suspenseItemId/action-reject',
  },
};

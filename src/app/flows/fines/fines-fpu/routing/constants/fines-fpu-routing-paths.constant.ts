import { IChildRoutingPaths } from '@hmcts/opal-frontend-common/pages/routing/interfaces';

export const FINES_FPU_ROUTING_PATHS: IChildRoutingPaths = {
  root: 'accounts/fixed-penalty-uploads',
  children: { ticketHistoryDetails: 'ticket-history-details' },
};

import { IFinesAccWriteOffRoutingTitles } from '../interfaces/fines-acc-write-off-routing-titles.interface';

export const FINES_ACC_WRITE_OFF_ROUTING_TITLES: IFinesAccWriteOffRoutingTitles = {
  root: 'Write Off',
  children: {
    selectType: 'Select Write Off Type',
    fullAmount: 'Full write-off amount',
    partialAmount: 'Partial write-off amount',
    selectImpositions: 'Select impositions',
    denied: 'You cannot write off this account',
  },
};

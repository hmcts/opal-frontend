import { IAbstractTableData } from '@hmcts/opal-frontend-common/components/abstract/abstract-sortable-table/interfaces';
import { SortableValuesType } from '@hmcts/opal-frontend-common/components/abstract/abstract-sortable-table/types';

export interface IFinesFpuPublishedAccount extends IAbstractTableData<SortableValuesType> {
  draftAccountId: number;
  accountRoute: string | null;
  Account: string | null;
  Name: string | null;
  'Ticket number': string | null;
  Defendant: string | null;
  'Date of birth': string | null;
  'Address line 1': string | null;
  'Business unit': string | null;
  Imposed: number | null;
}

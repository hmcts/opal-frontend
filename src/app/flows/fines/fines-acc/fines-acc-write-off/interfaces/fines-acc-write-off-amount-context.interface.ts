import { IOpalFinesAccountDefendantDetailsImposition } from '@services/fines/opal-fines-service/interfaces/opal-fines-account-defendant-details-imposition.interface';
import { IOpalFinesAccountDefendantDetailsHeader } from '../../fines-acc-defendant-details/interfaces/fines-acc-defendant-details-header.interface';
import { TFinesAccWriteOffType } from '../types/fines-acc-write-off-type.type';

export interface IFinesAccWriteOffAmountContext {
  accountId: number;
  type: TFinesAccWriteOffType;
  heading: IOpalFinesAccountDefendantDetailsHeader;
  version: string;
  rows: readonly IOpalFinesAccountDefendantDetailsImposition[];
}

import { TFinesAccWriteOffType } from '../../types/fines-acc-write-off-type.type';

export interface IFinesAccWriteOffAmountValues {
  type: TFinesAccWriteOffType;
  category: 'ADMIN' | 'JUDICIAL';
  reasonCode: string;
  details: string;
  amounts: readonly { impositionId: number; amount: string }[];
}

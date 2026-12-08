import { IFinesAccountState } from './fines-acc-state-interface';
import { TFinesAccWriteOffHeading } from '../fines-acc-write-off/types/fines-acc-write-off-heading.type';
import { TFinesAccWriteOffType } from '../fines-acc-write-off/types/fines-acc-write-off-type.type';

export interface IFinesAccStoreState extends IFinesAccountState {
  hasVersionMismatch: boolean;
  hasPaymentHold: boolean;
  successMessage: string | null;
  aprManageReturnUrl: string | null;
  writeOffAccountId: number | null;
  writeOffHeading: TFinesAccWriteOffHeading | null;
  writeOffType: TFinesAccWriteOffType | null;
}

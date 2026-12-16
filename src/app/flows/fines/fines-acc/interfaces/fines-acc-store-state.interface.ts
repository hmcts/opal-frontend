import { IFinesAccountState } from './fines-acc-state-interface';
import { TFinesAccWriteOffType } from '../fines-acc-write-off/types/fines-acc-write-off-type.type';
import { IFinesAccWriteOffSelection } from '../fines-acc-write-off/interfaces/fines-acc-write-off-selection.interface';

export interface IFinesAccStoreState extends IFinesAccountState {
  hasVersionMismatch: boolean;
  hasPaymentHold: boolean;
  successMessage: string | null;
  aprManageReturnUrl: string | null;
  writeOffType: TFinesAccWriteOffType | null;
  writeOffSelection: IFinesAccWriteOffSelection | null;
}

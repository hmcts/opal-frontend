import { IFinesAccountState } from './fines-acc-state-interface';
import { IFinesAccWriteOffHeading } from './fines-acc-write-off-heading.interface';

export interface IFinesAccStoreState extends IFinesAccountState {
  hasVersionMismatch: boolean;
  hasPaymentHold: boolean;
  successMessage: string | null;
  aprManageReturnUrl: string | null;
  writeOffHeading: IFinesAccWriteOffHeading | null;
}

import { IOpalFinesAccountDefendantDetailsHeader } from '../../fines-acc-defendant-details/interfaces/fines-acc-defendant-details-header.interface';

export type TFinesAccWriteOffHeading = Pick<
  IOpalFinesAccountDefendantDetailsHeader,
  | 'defendant_account_id'
  | 'allow_writeoffs'
  | 'business_unit_summary'
  | 'payment_state_summary'
  | 'account_status_reference'
>;

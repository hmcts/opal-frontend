import { IOpalFinesAccountDefendantDetailsImposition } from './opal-fines-account-defendant-details-imposition.interface';
import { IOpalFinesDefendantAccountAddress } from './opal-fines-defendant-account-address.interface';

export interface IOpalFinesSuspenseCreditorSummaryDetails {
  creditor_summary: IOpalFinesAccountDefendantDetailsImposition['creditor'];
  creditor_address: IOpalFinesDefendantAccountAddress;
}

import { IOpalFinesDefendantAccountAddress } from './opal-fines-defendant-account-address.interface';
import { IOpalFinesDefendantAccountPartyDetails } from './opal-fines-defendant-account-party-details.interface';

export interface IOpalFinesMinorCreditorAccountResponse {
  party_details: IOpalFinesDefendantAccountPartyDetails;
  address: IOpalFinesDefendantAccountAddress;
  creditor_account_id: string;
  repayment: boolean;
  payment: {
    pay_by_bacs: boolean;
    hold_payment: boolean;
    sort_code?: string | null;
    account_number?: string | null;
    account_name?: string | null;
    account_reference?: string | null;
  };
}

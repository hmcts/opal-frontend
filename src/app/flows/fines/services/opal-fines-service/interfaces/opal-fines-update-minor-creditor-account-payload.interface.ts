import { IOpalFinesDefendantAccountAddress } from './opal-fines-defendant-account-address.interface';
import { IOpalFinesDefendantAccountPartyDetails } from './opal-fines-defendant-account-party-details.interface';

export interface IOpalFinesUpdateMinorCreditorAccountPayload {
  party_details?: IOpalFinesDefendantAccountPartyDetails | null;
  address?: IOpalFinesDefendantAccountAddress | null;
  payment?: IOpalFinesMinorCreditorPaymentUpdate | null;
  pay_by_bacs?: { pay_by_bacs: boolean };
  payment_hold?: { hold_payment: boolean } | null;
}

export interface IOpalFinesMinorCreditorPaymentUpdate {
  account_name: string | null;
  sort_code: string | null;
  account_number: string | null;
  account_reference: string | null;
}

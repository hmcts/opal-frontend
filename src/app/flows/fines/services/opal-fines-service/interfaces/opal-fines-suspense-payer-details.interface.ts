import { IOpalFinesAccountPartyDetails } from './opal-fines-account-party-details.interface';

export interface IOpalFinesSuspensePayerDetails {
  payer_type: 'Individual' | 'Organisation';
  defendant_details: Pick<IOpalFinesAccountPartyDetails, 'party_details' | 'address'> | null;
  payer_name: string | null;
  payer_address: string | null;
}

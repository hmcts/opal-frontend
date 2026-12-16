export interface IOpalFinesSuspensePayerDetails {
  payer_type: 'Individual' | 'Organisation';
  payer_name: string;
  payer_address: string | null;
}

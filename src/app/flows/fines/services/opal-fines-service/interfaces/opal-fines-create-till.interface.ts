export interface IOpalFinesCreateTillRequest {
  business_unit_id: number;
  payments_in: {
    defendant_account_id: number;
    payment_details: {
      amount: string;
      method: 'Notes & Coins' | 'Cheque' | 'Creditor Transfer' | 'Postal Order';
      destination_type: 'Fines';
      allocation_type: 'FULL';
      additional_information: 'Defendant' | 'Third Party';
      third_party_payer_name?: string;
    };
  }[];
}

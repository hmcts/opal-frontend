// Unidentified payments and overpayments supply different account references; consumers use the combined type.
interface IOpalFinesSuspenseUnidentifiedAutomaticPaymentDetails {
  originator_reference: string;
  payment_source: string | null;
}

interface IOpalFinesSuspenseOverpaymentAutomaticPaymentDetails {
  defendant_account_number: number;
  payment_source: string | null;
}

export type OpalFinesSuspenseAutomaticPaymentDetails =
  | IOpalFinesSuspenseUnidentifiedAutomaticPaymentDetails
  | IOpalFinesSuspenseOverpaymentAutomaticPaymentDetails;

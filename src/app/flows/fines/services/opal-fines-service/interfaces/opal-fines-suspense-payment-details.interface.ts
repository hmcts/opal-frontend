export interface IOpalFinesSuspensePaymentDetails {
  received_from: 'Defendant' | 'Third Party' | 'Applicant' | null;
  payment_method: 'NC' | 'PO' | 'CQ' | 'CT';
  payment_source: { payment_source: string } | null;
  payment_reference: string | null;
}

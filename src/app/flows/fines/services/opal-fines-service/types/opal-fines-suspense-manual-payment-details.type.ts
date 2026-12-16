import { IOpalFinesSuspensePaymentDetails } from '../interfaces/opal-fines-suspense-payment-details.interface';
import { IOpalFinesSuspensePayerDetails } from '../interfaces/opal-fines-suspense-payer-details.interface';

// These alternative manual-payment layouts are used through the union below; their individual names stay local.
interface IOpalFinesSuspenseManualPayerPaymentDetails {
  payment_details: IOpalFinesSuspensePaymentDetails;
  payer_details: IOpalFinesSuspensePayerDetails | null;
}

interface IOpalFinesSuspenseManualRelevantPaymentDetails {
  payment_details: IOpalFinesSuspensePaymentDetails;
  relevant_details: string | null;
}

interface IOpalFinesSuspenseCourtFeePaymentDetails {
  court_fee_code: string;
  payment_details: IOpalFinesSuspensePaymentDetails;
  payer_details: IOpalFinesSuspensePayerDetails;
}

export type OpalFinesSuspenseManualPaymentDetails =
  | IOpalFinesSuspenseManualPayerPaymentDetails
  | IOpalFinesSuspenseManualRelevantPaymentDetails
  | IOpalFinesSuspenseCourtFeePaymentDetails;

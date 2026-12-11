import { IOpalFinesSuspensePaymentDetails } from './opal-fines-suspense-payment-details.interface';
import { IOpalFinesSuspensePayerDetails } from './opal-fines-suspense-payer-details.interface';

export interface IOpalFinesSuspenseCourtFeePaymentDetails {
  court_fee_code: string;
  payment_details: IOpalFinesSuspensePaymentDetails;
  payer_details: IOpalFinesSuspensePayerDetails;
}

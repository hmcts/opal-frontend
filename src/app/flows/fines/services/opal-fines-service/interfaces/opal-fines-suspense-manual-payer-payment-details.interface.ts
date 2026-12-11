import { IOpalFinesSuspensePaymentDetails } from './opal-fines-suspense-payment-details.interface';
import { IOpalFinesSuspensePayerDetails } from './opal-fines-suspense-payer-details.interface';

export interface IOpalFinesSuspenseManualPayerPaymentDetails {
  payment_details: IOpalFinesSuspensePaymentDetails;
  payer_details: IOpalFinesSuspensePayerDetails | null;
}

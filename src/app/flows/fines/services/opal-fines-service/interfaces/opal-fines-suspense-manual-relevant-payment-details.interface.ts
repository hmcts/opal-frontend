import { IOpalFinesSuspensePaymentDetails } from './opal-fines-suspense-payment-details.interface';

export interface IOpalFinesSuspenseManualRelevantPaymentDetails {
  payment_details: IOpalFinesSuspensePaymentDetails;
  relevant_details: string | null;
}

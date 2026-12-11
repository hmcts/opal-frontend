import { IOpalFinesSuspenseCreditorDetails } from './opal-fines-suspense-creditor-details.interface';

export interface IOpalFinesSuspenseRepaymentDetails extends IOpalFinesSuspenseCreditorDetails {
  creditor_payment_method: 'Pay by BACS' | 'Pay by Cheque';
}

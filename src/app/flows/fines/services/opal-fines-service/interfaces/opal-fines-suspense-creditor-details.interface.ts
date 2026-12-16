import { IOpalFinesSuspenseCreditorSummaryDetails } from './opal-fines-suspense-creditor-summary-details.interface';

export interface IOpalFinesSuspenseCreditorDetails extends IOpalFinesSuspenseCreditorSummaryDetails {
  creditor_account_number: string;
}

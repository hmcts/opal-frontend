import { IOpalFinesSuspenseDefendantDetails } from './opal-fines-suspense-defendant-details.interface';
import { IOpalFinesSuspenseCreditorSummaryDetails } from './opal-fines-suspense-creditor-summary-details.interface';

export interface IOpalFinesSuspenseAdjustmentDetails
  extends IOpalFinesSuspenseDefendantDetails, IOpalFinesSuspenseCreditorSummaryDetails {
  imposition_id: number;
}

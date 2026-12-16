import { IOpalFinesSuspenseDefendantDetails } from '../interfaces/opal-fines-suspense-defendant-details.interface';
import { IOpalFinesSuspenseRepaymentDetails } from '../interfaces/opal-fines-suspense-repayment-details.interface';
import { IOpalFinesSuspenseAdjustmentDetails } from '../interfaces/opal-fines-suspense-adjustment-details.interface';
import { IOpalFinesSuspenseCreditorDetails } from '../interfaces/opal-fines-suspense-creditor-details.interface';
import { OpalFinesSuspenseManualPaymentDetails } from './opal-fines-suspense-manual-payment-details.type';
import { OpalFinesSuspenseAutomaticPaymentDetails } from './opal-fines-suspense-automatic-payment-details.type';

interface IOpalFinesSuspenseReversalDetails {
  reversal_description: string;
}

/**
 * All supported History transaction Details layouts. Formatters import the narrower layouts from their own
 * files; the transaction response uses this combined type. The reversal layout is only needed here.
 */
export type OpalFinesSuspenseItemHistoryDetails =
  | OpalFinesSuspenseManualPaymentDetails
  | OpalFinesSuspenseAutomaticPaymentDetails
  | IOpalFinesSuspenseDefendantDetails
  | IOpalFinesSuspenseRepaymentDetails
  | IOpalFinesSuspenseReversalDetails
  | IOpalFinesSuspenseAdjustmentDetails
  | IOpalFinesSuspenseCreditorDetails;

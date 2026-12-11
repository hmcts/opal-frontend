import { IOpalFinesSuspenseManualPayerPaymentDetails } from '../interfaces/opal-fines-suspense-manual-payer-payment-details.interface';
import { IOpalFinesSuspenseManualRelevantPaymentDetails } from '../interfaces/opal-fines-suspense-manual-relevant-payment-details.interface';
import { IOpalFinesSuspenseCourtFeePaymentDetails } from '../interfaces/opal-fines-suspense-court-fee-payment-details.interface';
import { IOpalFinesSuspenseAutomaticPaymentDetails } from '../interfaces/opal-fines-suspense-automatic-payment-details.interface';
import { IOpalFinesSuspenseDefendantDetails } from '../interfaces/opal-fines-suspense-defendant-details.interface';
import { IOpalFinesSuspenseRepaymentDetails } from '../interfaces/opal-fines-suspense-repayment-details.interface';
import { IOpalFinesSuspenseReversalDetails } from '../interfaces/opal-fines-suspense-reversal-details.interface';
import { IOpalFinesSuspenseAdjustmentDetails } from '../interfaces/opal-fines-suspense-adjustment-details.interface';
import { IOpalFinesSuspenseCreditorDetails } from '../interfaces/opal-fines-suspense-creditor-details.interface';

export type OpalFinesSuspenseManualPaymentDetails =
  | IOpalFinesSuspenseManualPayerPaymentDetails
  | IOpalFinesSuspenseManualRelevantPaymentDetails
  | IOpalFinesSuspenseCourtFeePaymentDetails;

/** Documented suspense history Details variants; transaction code determines applicability. */
export type OpalFinesSuspenseItemHistoryDetails =
  | OpalFinesSuspenseManualPaymentDetails
  | IOpalFinesSuspenseAutomaticPaymentDetails
  | IOpalFinesSuspenseDefendantDetails
  | IOpalFinesSuspenseRepaymentDetails
  | IOpalFinesSuspenseReversalDetails
  | IOpalFinesSuspenseAdjustmentDetails
  | IOpalFinesSuspenseCreditorDetails;

import {
  IOpalFinesSuspenseManualPayerPaymentDetails,
  IOpalFinesSuspenseManualRelevantPaymentDetails,
  IOpalFinesSuspenseCourtFeePaymentDetails,
  IOpalFinesSuspenseAutomaticPaymentDetails,
  IOpalFinesSuspenseDefendantDetails,
  IOpalFinesSuspenseRepaymentDetails,
  IOpalFinesSuspenseReversalDetails,
  IOpalFinesSuspenseAdjustmentDetails,
  IOpalFinesSuspenseCreditorDetails,
} from '../interfaces/opal-fines-suspense-item-history-details.interface';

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

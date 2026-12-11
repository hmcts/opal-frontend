import { IOpalFinesAccountPartyDetails } from '../interfaces/opal-fines-account-party-details.interface';
import { IOpalFinesCompanyName } from '../interfaces/opal-fines-company-name.interface';
import { IOpalFinesDefendantAccountIndividualDetails } from '../interfaces/opal-fines-defendant-account-individual-details.interface';
import { IOpalFinesDefendantAccountAddress } from '../interfaces/opal-fines-defendant-account-address.interface';
import { IOpalFinesAccountDefendantDetailsImposition } from '../interfaces/opal-fines-account-defendant-details-imposition.interface';

// Related Details layouts stay together; only the complete Details union is public.

// Shared payment, payer, defendant and creditor sections.
interface IOpalFinesSuspensePaymentDetails {
  received_from: 'Defendant' | 'Third Party' | 'Applicant' | null;
  payment_method: 'NC' | 'PO' | 'CQ' | 'CT';
  payment_source: { payment_source: string } | null;
  payment_reference: string | null;
}

interface IOpalFinesSuspensePayerDetails {
  payer_type: 'Individual' | 'Organisation';
  defendant_details: Pick<IOpalFinesAccountPartyDetails, 'party_details' | 'address'> | null;
  payer_name: string | null;
  payer_address: string | null;
}

interface IOpalFinesSuspenseDefendantDetails {
  defendant_account_number: number;
  defendant_name: {
    organisation_flag: boolean;
    organisation_details: IOpalFinesCompanyName | null;
    individual_details: Pick<IOpalFinesDefendantAccountIndividualDetails, 'title' | 'forenames' | 'surname'> | null;
  };
}

interface IOpalFinesSuspenseCreditorSummaryDetails {
  creditor_summary: IOpalFinesAccountDefendantDetailsImposition['creditor'];
  creditor_address: IOpalFinesDefendantAccountAddress;
}

interface IOpalFinesSuspenseCreditorDetails extends IOpalFinesSuspenseCreditorSummaryDetails {
  creditor_account_number: string;
}

// Alternative manual-payment layouts.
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

// Other transaction layouts.
interface IOpalFinesSuspenseAutomaticPaymentDetails {
  defendant_account_number: number | null;
  originator_reference: string | null;
  payment_source: string | null;
}

interface IOpalFinesSuspenseRepaymentDetails extends IOpalFinesSuspenseCreditorDetails {
  creditor_payment_method: 'Pay by BACS' | 'Pay by Cheque';
}

interface IOpalFinesSuspenseAdjustmentDetails
  extends IOpalFinesSuspenseDefendantDetails, IOpalFinesSuspenseCreditorSummaryDetails {
  imposition_id: number;
}

interface IOpalFinesSuspenseReversalDetails {
  reversal_description: string;
}

type OpalFinesSuspenseManualPaymentDetails =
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

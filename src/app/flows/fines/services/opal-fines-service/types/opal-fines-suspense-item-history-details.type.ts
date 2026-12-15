import { IOpalFinesCompanyName } from '../interfaces/opal-fines-company-name.interface';
import { IOpalFinesDefendantAccountIndividualDetails } from '../interfaces/opal-fines-defendant-account-individual-details.interface';
import { IOpalFinesDefendantAccountAddress } from '../interfaces/opal-fines-defendant-account-address.interface';
import { IOpalFinesAccountDefendantDetailsImposition } from '../interfaces/opal-fines-account-defendant-details-imposition.interface';

/**
 * The History endpoint can return different objects in a transaction's
 * `details` property. Keep these related layouts together so their shared
 * fields and differences can be reviewed in one place.
 *
 * The transaction response uses the combined type below. The formatter
 * imports specific types so each method accepts the layout it understands.
 * Export definitions used by other files; keep supporting definitions local.
 */

// Shared payment, payer, defendant and creditor sections.
export interface IOpalFinesSuspensePaymentDetails {
  received_from: 'Defendant' | 'Third Party' | 'Applicant' | null;
  payment_method: 'NC' | 'PO' | 'CQ' | 'CT';
  payment_source: { payment_source: string } | null;
  payment_reference: string | null;
}

export interface IOpalFinesSuspensePayerDetails {
  payer_type: 'Individual' | 'Organisation';
  payer_name: string;
  payer_address: string | null;
}

export interface IOpalFinesSuspenseDefendantDetails {
  defendant_account_number: number;
  defendant_name:
    | {
        party_id: string;
        organisation_flag: true;
        organisation_details: IOpalFinesCompanyName;
      }
    | {
        party_id: string;
        organisation_flag: false;
        individual_details: Pick<IOpalFinesDefendantAccountIndividualDetails, 'title' | 'forenames' | 'surname'>;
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
interface IOpalFinesSuspenseUnidentifiedAutomaticPaymentDetails {
  originator_reference: string;
  payment_source: string | null;
}

interface IOpalFinesSuspenseOverpaymentAutomaticPaymentDetails {
  defendant_account_number: number;
  payment_source: string | null;
}

export interface IOpalFinesSuspenseRepaymentDetails extends IOpalFinesSuspenseCreditorDetails {
  creditor_payment_method: 'Pay by BACS' | 'Pay by Cheque';
}

export interface IOpalFinesSuspenseAdjustmentDetails
  extends IOpalFinesSuspenseDefendantDetails, IOpalFinesSuspenseCreditorSummaryDetails {
  imposition_id: number;
}

interface IOpalFinesSuspenseReversalDetails {
  reversal_description: string;
}

export type OpalFinesSuspenseManualPaymentDetails =
  | IOpalFinesSuspenseManualPayerPaymentDetails
  | IOpalFinesSuspenseManualRelevantPaymentDetails
  | IOpalFinesSuspenseCourtFeePaymentDetails;

export type OpalFinesSuspenseAutomaticPaymentDetails =
  | IOpalFinesSuspenseUnidentifiedAutomaticPaymentDetails
  | IOpalFinesSuspenseOverpaymentAutomaticPaymentDetails;

/** Suspense history Details variants emitted by the backend mapper. */
export type OpalFinesSuspenseItemHistoryDetails =
  | OpalFinesSuspenseManualPaymentDetails
  | OpalFinesSuspenseAutomaticPaymentDetails
  | IOpalFinesSuspenseDefendantDetails
  | IOpalFinesSuspenseRepaymentDetails
  | IOpalFinesSuspenseReversalDetails
  | IOpalFinesSuspenseAdjustmentDetails
  | IOpalFinesSuspenseCreditorDetails;

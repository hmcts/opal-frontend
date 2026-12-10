import { IOpalFinesAccountPartyDetails } from './opal-fines-account-party-details.interface';
import { IOpalFinesDefendantAccountAddress } from './opal-fines-defendant-account-address.interface';
import { IOpalFinesAccountDefendantDetailsImposition } from './opal-fines-account-defendant-details-imposition.interface';

export interface IOpalFinesSuspensePaymentDetails {
  received_from: 'Defendant' | 'Third Party' | 'Applicant' | null;
  payment_method: 'NC' | 'PO' | 'CQ' | 'CT';
  payment_source: { payment_source: string } | null;
  payment_reference: string | null;
}

export interface IOpalFinesSuspensePayerDetails {
  payer_type: 'Individual' | 'Organisation';
  defendant_details: Pick<IOpalFinesAccountPartyDetails, 'party_details' | 'address'> | null;
  payer_name: string | null;
  payer_address: string | null;
}

export interface IOpalFinesSuspenseDefendantDetails {
  defendant_account_number: number;
  defendant_name: {
    organisation_flag: boolean;
    organisation_details: { organisation_name: string } | null;
    individual_details: { title: string | null; forenames: string | null; surname: string } | null;
  };
}

interface IOpalFinesSuspenseCreditorSummaryDetails {
  creditor_summary: IOpalFinesAccountDefendantDetailsImposition['creditor'];
  creditor_address: IOpalFinesDefendantAccountAddress;
}

export interface IOpalFinesSuspenseCreditorDetails extends IOpalFinesSuspenseCreditorSummaryDetails {
  creditor_account_number: string;
}

export interface IOpalFinesSuspenseManualPayerPaymentDetails {
  payment_details: IOpalFinesSuspensePaymentDetails;
  payer_details: IOpalFinesSuspensePayerDetails | null;
}

export interface IOpalFinesSuspenseManualRelevantPaymentDetails {
  payment_details: IOpalFinesSuspensePaymentDetails;
  relevant_details: string | null;
}

export interface IOpalFinesSuspenseCourtFeePaymentDetails {
  court_fee_code: string;
  payment_details: IOpalFinesSuspensePaymentDetails;
  payer_details: IOpalFinesSuspensePayerDetails;
}

export interface IOpalFinesSuspenseAutomaticPaymentDetails {
  defendant_account_number: number | null;
  originator_reference: string | null;
  payment_source: string | null;
}

export interface IOpalFinesSuspenseRepaymentDetails extends IOpalFinesSuspenseCreditorDetails {
  creditor_payment_method: 'Pay by BACS' | 'Pay by Cheque';
}

export interface IOpalFinesSuspenseAdjustmentDetails
  extends IOpalFinesSuspenseDefendantDetails, IOpalFinesSuspenseCreditorSummaryDetails {
  imposition_id: number;
}

export interface IOpalFinesSuspenseReversalDetails {
  reversal_description: string;
}

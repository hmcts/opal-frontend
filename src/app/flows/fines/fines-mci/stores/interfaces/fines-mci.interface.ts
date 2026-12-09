import { IFinesMciCourtFeePayment } from './fines-mci-court-fee-payment.interface';
import { IFinesMciCriminalAccount } from '../../interfaces/fines-mci-criminal-account.interface';

export type FinesMciJourney = 'criminal' | 'courtFee' | 'suspense';

export interface IFinesMciCourtFeeDraft {
  courtFeeId: number | null;
  amountPaid: string | null;
  numberOfItems: string | null;
}

export interface IFinesMciSuspensePayment {
  amount: string;
  payerType: 'defendant' | 'thirdParty' | null;
  methodOfPayment: 'notesCoins' | 'postalOrder' | 'cheque' | 'creditTransfer' | null;
  paymentReferencePostalOrder: string;
  paymentReferenceCheque: string;
  paymentReferenceCreditTransfer: string;
  source: string | null;
  reason: 'overpayment' | 'advance' | 'miscellaneous' | 'unidentified' | null;
  relevantDetails: string;
}

export interface IFinesMciCriminalPayment {
  amount: string;
  payerType: 'defendant' | 'thirdParty' | null;
  thirdPartyName: string;
  methodOfPayment: 'notesCoins' | 'postalOrder' | 'cheque' | 'creditTransfer' | null;
  paymentReferencePostalOrder: string;
  paymentReferenceCheque: string;
  paymentReferenceCreditTransfer: string;
  source: string | null;
}

export interface IFinesMciSuspensePayerDetails {
  payerType: 'individual' | 'company' | null;
  title: 'Mr' | 'Mrs' | 'Miss' | 'Ms' | null;
  firstNames: string;
  lastName: string;
  companyName: string;
  addressLine1: string;
  addressLine2: string;
  addressLine3: string;
  postcode: string;
}

export interface IFinesMciPayment {
  paymentId: string;
  journey: FinesMciJourney;
  courtFee?: IFinesMciCourtFeePayment;
  criminalPayment?: IFinesMciCriminalPayment;
  criminalAccount?: IFinesMciCriminalAccount;
  suspensePayment?: IFinesMciSuspensePayment;
  suspensePayerDetails?: IFinesMciSuspensePayerDetails | null;
  suspenseNote?: string;
}

export interface IFinesMciTill {
  tillId: string;
  payments: IFinesMciPayment[];
}

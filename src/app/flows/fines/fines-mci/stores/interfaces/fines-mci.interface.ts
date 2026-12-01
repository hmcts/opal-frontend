import { IFinesMciCriminalAccount } from '../../interfaces/fines-mci-criminal-account.interface';
import { IOpalFinesAccountDefendantAtAGlance } from '@services/fines/opal-fines-service/interfaces/opal-fines-account-defendant-at-a-glance.interface';
import { IOpalFinesAccountDefendantDetailsHeader } from '../../../fines-acc/fines-acc-defendant-details/interfaces/fines-acc-defendant-details-header.interface';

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
  criminalPayment?: IFinesMciCriminalPayment;
  criminalAccount?: IFinesMciCriminalAccount;
  criminalAccountAtAGlance?: IOpalFinesAccountDefendantAtAGlance;
  criminalAccountHeader?: IOpalFinesAccountDefendantDetailsHeader;
  accountBalance?: number | null;
}

export interface IFinesMciTill {
  tillId: string;
  payments: IFinesMciPayment[];
}

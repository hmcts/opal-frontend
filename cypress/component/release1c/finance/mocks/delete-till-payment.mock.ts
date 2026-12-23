import { IFinesMciSuspensePayment } from 'src/app/flows/fines/fines-mci/stores/interfaces/fines-mci.interface';

export const DELETE_TILL_PAYMENT: IFinesMciSuspensePayment = {
  amount: '123.45',
  payerType: 'thirdParty',
  methodOfPayment: 'creditTransfer',
  paymentReferencePostalOrder: '',
  paymentReferenceCheque: '',
  paymentReferenceCreditTransfer: 'REF-123',
  source: 'allpay',
  reason: 'unidentified',
  relevantDetails: 'Unallocated payment',
};

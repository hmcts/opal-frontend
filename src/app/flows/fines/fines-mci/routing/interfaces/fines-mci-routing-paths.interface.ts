import { IChildRoutingPaths } from '@hmcts/opal-frontend-common/pages/routing/interfaces';

export interface IFinesMciRoutingPaths extends IChildRoutingPaths {
  children: {
    createAllocate: string;
    create: string;
    till: string;
    selectBusinessUnit: string;
    details: string;
    paymentCategory: string;
    payment: string;
    category: string;
    criminal: string;
    search: string;
    matches: string;
    account: string;
    paymentDetails: string;
    suspenseDetails: string;
    checkPayment: string;
    removePayment: string;
    checkSuspensePayment: string;
    payerDetails: string;
    courtFeeDetails: string;
    courtFeePaymentDetails: string;
    checkCourtFee: string;
    overUnderpaymentConfirmation: string;
    searchAccount: string;
    cancel: string;
  };
}

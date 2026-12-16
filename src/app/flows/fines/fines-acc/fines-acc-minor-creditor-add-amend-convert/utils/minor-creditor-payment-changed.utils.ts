import { normalizeSortCode } from '../../../validators/sort-code.validator';
import { IFinesAccMinorCreditorAddAmendConvertState } from '../interfaces/fines-acc-minor-creditor-add-amend-convert-state.interface';

export function hasMinorCreditorPaymentChanged(
  initialState: IFinesAccMinorCreditorAddAmendConvertState,
  formState: IFinesAccMinorCreditorAddAmendConvertState,
): boolean {
  const payByBacs = formState.facc_minor_creditor_pay_by_bacs === true;
  const paymentMethodChanged = payByBacs !== (initialState.facc_minor_creditor_pay_by_bacs === true);
  const bankDetailsChanged =
    payByBacs &&
    (formState.facc_minor_creditor_bank_account_name !== initialState.facc_minor_creditor_bank_account_name ||
      normalizeSortCode(formState.facc_minor_creditor_bank_sort_code) !==
        normalizeSortCode(initialState.facc_minor_creditor_bank_sort_code) ||
      formState.facc_minor_creditor_bank_account_number !== initialState.facc_minor_creditor_bank_account_number ||
      formState.facc_minor_creditor_bank_account_reference !== initialState.facc_minor_creditor_bank_account_reference);

  return paymentMethodChanged || bankDetailsChanged;
}

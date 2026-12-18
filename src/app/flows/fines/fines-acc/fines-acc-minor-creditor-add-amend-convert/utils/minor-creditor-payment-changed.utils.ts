import { normalizeSortCode } from '../../../validators/sort-code.validator';
import { IFinesAccMinorCreditorAddAmendConvertState } from '../interfaces/fines-acc-minor-creditor-add-amend-convert-state.interface';

/**
 * Detects whether an amendment needs to send the payment group. Bank details are compared only
 * when the submitted payment method is BACS.
 *
 * @param initialState - The form state populated from the saved creditor details.
 * @param formState - The current amend form state.
 * @param allowSortCodeSeparators - Whether spaces and hyphens are ignored when comparing sort codes.
 * @returns Whether the payment method or an active BACS field has changed.
 */
export function hasMinorCreditorPaymentChanged(
  initialState: IFinesAccMinorCreditorAddAmendConvertState,
  formState: IFinesAccMinorCreditorAddAmendConvertState,
  allowSortCodeSeparators: boolean,
): boolean {
  const payByBacs = formState.facc_minor_creditor_pay_by_bacs === true;
  const paymentMethodChanged = payByBacs !== (initialState.facc_minor_creditor_pay_by_bacs === true);
  const initialSortCode = initialState.facc_minor_creditor_bank_sort_code;
  const sortCode = formState.facc_minor_creditor_bank_sort_code;
  const sortCodeChanged = allowSortCodeSeparators
    ? normalizeSortCode(sortCode) !== normalizeSortCode(initialSortCode)
    : sortCode !== initialSortCode;
  const bankDetailsChanged =
    payByBacs &&
    (formState.facc_minor_creditor_bank_account_name !== initialState.facc_minor_creditor_bank_account_name ||
      sortCodeChanged ||
      formState.facc_minor_creditor_bank_account_number !== initialState.facc_minor_creditor_bank_account_number ||
      formState.facc_minor_creditor_bank_account_reference !== initialState.facc_minor_creditor_bank_account_reference);

  return paymentMethodChanged || bankDetailsChanged;
}

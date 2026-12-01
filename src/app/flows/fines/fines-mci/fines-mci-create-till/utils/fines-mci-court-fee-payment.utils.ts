import { IOpalFinesCourtFee } from '@services/fines/opal-fines-service/interfaces/opal-fines-court-fees.interface';
import { IFinesMciCourtFeeDraft } from '../../stores/interfaces/fines-mci.interface';
import { IFinesMciCourtFeeAmountComparison } from '../interfaces/fines-mci-court-fee-amount-comparison.interface';
import { ICourtFeePaymentComparison } from '../interfaces/fines-mci-court-fee-payment-comparison.interface';

/** Parses a pound amount with up to two decimal places without converting it through a floating point number. */
export function parsePoundsToPence(amount: string): bigint | null {
  if (!/^-?(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(amount)) return null;
  const [pounds, pence = ''] = amount.replace('-', '').split('.');
  return (BigInt(pounds) * 100n + BigInt(pence.padEnd(2, '0'))) * (amount.startsWith('-') ? -1n : 1n);
}

/**
 * Formats money without rounding sub-penny values or converting large integers to numbers.
 *
 * @param amount A non-negative integer representing pounds scaled by 10 to the power of decimalPlaces.
 * @param decimalPlaces The number of fractional digits represented by the scaled amount, at least two.
 * @returns A pound amount with thousands separators and at least two fractional digits.
 */
export function formatPounds(amount: bigint, decimalPlaces: number): string {
  const scale = 10n ** BigInt(decimalPlaces);
  const pounds = amount / scale;
  const pence = (amount % scale).toString().padStart(decimalPlaces, '0').replace(/0+$/, '').padEnd(2, '0');
  return `£${pounds.toLocaleString('en-GB')}.${pence}`;
}

/**
 * Compares the paid amount and fee total at the entered decimal scale, preserving sub-penny differences.
 *
 * @param amount The entered amount in pounds as an unsigned decimal string.
 * @param feeAmount The unit fee in pounds, rounded to whole pence before multiplication.
 * @param numberOfItems The entered positive whole-number quantity.
 * @returns The scaled paid amount and signed difference, or null for invalid input.
 */
export function compareCourtFeeAmounts(
  amount: string,
  feeAmount: number,
  numberOfItems: string,
): IFinesMciCourtFeeAmountComparison | null {
  const trimmedAmount = amount.trim();
  const trimmedItems = numberOfItems.trim();
  if (!/^\d+(?:\.\d+)?$/.test(trimmedAmount) || !/^\d+$/.test(trimmedItems)) return null;

  const items = BigInt(trimmedItems);
  if (items === 0n) return null;

  const [wholePounds, fraction = ''] = trimmedAmount.split('.');
  const decimalPlaces = Math.max(2, fraction.length);
  const scale = 10n ** BigInt(decimalPlaces);
  const paid = BigInt(wholePounds) * scale + BigInt(fraction.padEnd(decimalPlaces, '0'));
  const expected = BigInt(Math.round(feeAmount * 100)) * items * (scale / 100n);
  return { paid, difference: paid - expected, decimalPlaces };
}

/**
 * Builds the confirmation content and formatted summary for an overpayment or underpayment.
 *
 * @param draft The saved court fee payment details.
 * @param fee The selected fee used to calculate the expected total.
 * @returns Confirmation details, or null when the payment is exact or the draft values are invalid.
 */
export function comparePayment(
  draft: IFinesMciCourtFeeDraft,
  fee: IOpalFinesCourtFee,
): ICourtFeePaymentComparison | null {
  const amount = draft.amountPaid?.trim();
  const numberOfItems = draft.numberOfItems?.trim();
  if (!amount || !numberOfItems) return null;

  const comparison = compareCourtFeeAmounts(amount, fee.amount, numberOfItems);
  if (!comparison || comparison.difference === 0n) return null;

  const { paid, difference, decimalPlaces } = comparison;
  const overpayment = difference > 0n;
  const differenceAmount = formatPounds(overpayment ? difference : -difference, decimalPlaces);
  return {
    type: overpayment ? 'information' : 'warning',
    heading: overpayment ? 'Confirm overpayment' : 'You cannot add an underpayment',
    message: `This amount contains a ${differenceAmount} ${overpayment ? 'overpayment' : 'underpayment'}.`,
    courtFee: `${fee.court_fee_code} – ${fee.description} (${formatPounds(BigInt(Math.round(fee.amount * 100)), 2)})`,
    amount: formatPounds(paid, decimalPlaces),
    numberOfItems,
  };
}

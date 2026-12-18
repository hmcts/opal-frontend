import { IFinesAccWriteOffAmountContext } from '../../interfaces/fines-acc-write-off-amount-context.interface';
import { getOutstandingImpositionBalance } from '../../utils/get-outstanding-imposition-balance.util';
import { IFinesAccWriteOffAmountValues } from '../interfaces/fines-acc-write-off-amount-values.interface';
import { TFinesAccWriteOffAmountFormData } from '../types/fines-acc-write-off-amount-form-data.type';

export const writeOffAmountControlId = (id: number): `facc_write_off_amount_${number}` => `facc_write_off_amount_${id}`;

export function parseWriteOffAmountPence(value: string): bigint | null {
  const decimal = /^(0|[1-9]\d{0,17})(?:\.(\d{0,2}))?$/.exec(value);
  if (!decimal) return null;

  const [, pounds, fraction = ''] = decimal;
  return BigInt(pounds) * 100n + BigInt(fraction.padEnd(2, '0'));
}

export function writeOffAmountError(value: string, maximum: number) {
  if (!value.trim()) return 'required';
  if (!/^-?(0|[1-9]\d{0,17})(?:\.\d*)?$/.test(value)) return 'syntax';
  if (Number(value) <= 0) return 'nonPositive';
  const pence = parseWriteOffAmountPence(value);
  if (pence === null) return 'precision';
  const maxPence = parseWriteOffAmountPence(String(maximum));
  return maxPence === null || pence > maxPence || parseWriteOffAmountPence(String(Number(pence) / 100)) !== pence
    ? 'balance'
    : null;
}

export function mapWriteOffAmountFormData(
  form: TFinesAccWriteOffAmountFormData,
  context: IFinesAccWriteOffAmountContext,
): IFinesAccWriteOffAmountValues | null {
  const {
    facc_write_off_reason: category,
    facc_write_off_category: reasonCode,
    facc_write_off_details: details,
  } = form;
  if (!category || !reasonCode || !details?.trim() || [...details].length > 100) return null;

  const amounts: { impositionId: number; amount: string }[] = [];
  if (context.type === 'partial') {
    if (!context.rows.length) return null;
    for (const row of context.rows) {
      const amount = form[writeOffAmountControlId(row.imposition_id)];
      if (!amount || writeOffAmountError(amount, getOutstandingImpositionBalance(row))) return null;
      amounts.push({ impositionId: row.imposition_id, amount });
    }
  }
  return { type: context.type, category, reasonCode, details, amounts };
}

import { describe, expect, it } from 'vitest';
import {
  mapWriteOffAmountFormData,
  parseWriteOffAmountPence,
  writeOffAmountError,
} from './fines-acc-write-off-amount.utils';
import { FINES_ACC_WRITE_OFF_ENTRY_MOCK } from '../../mocks/fines-acc-write-off-entry.mock';
import { OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-account-defendant-details-impositions.mock';

describe('write-off amount', () => {
  const values = { category: 'ADMIN', reasonCode: 'JCAM-A', details: 'Court record checked', amounts: [] } as const;

  it('converts exact pence without rounding', () => {
    expect(parseWriteOffAmountPence('12.34')).toBe(1234n);
    expect(parseWriteOffAmountPence('0.005')).toBeNull();
    expect(parseWriteOffAmountPence('0.10')! + parseWriteOffAmountPence('0.20')!).toBe(30n);
  });

  it.each([
    ['', 'required'],
    ['0', 'nonPositive'],
    ['-2.00', 'nonPositive'],
    ['abc', 'syntax'],
    ['0.005', 'precision'],
    ['10.01', 'balance'],
    ['10.00', null],
  ] as const)('validates %s before converting or capping', (amount, error) => {
    expect(writeOffAmountError(amount, 10)).toBe(error);
  });

  it('maps by imposition ID and rejects an absent selected amount', () => {
    const row = OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK.impositions[0];
    const context = {
      accountId: 77,
      type: 'partial',
      heading: FINES_ACC_WRITE_OFF_ENTRY_MOCK.accountHeading,
      version: '"7"',
      rows: [
        { ...row, imposition_id: 72 },
        { ...row, imposition_id: 71 },
      ],
    } as const;
    const form = {
      facc_write_off_reason: 'ADMIN',
      facc_write_off_category: 'JCAM-A',
      facc_write_off_details: 'Court record checked',
      facc_write_off_amount_71: '1.25',
    } as const;
    expect(mapWriteOffAmountFormData(form, context)).toBeNull();
    expect(mapWriteOffAmountFormData({ ...form, facc_write_off_amount_72: '2.75' }, context)).toEqual({
      ...values,
      type: 'partial',
      amounts: [
        { impositionId: 72, amount: '2.75' },
        { impositionId: 71, amount: '1.25' },
      ],
    });
  });
});

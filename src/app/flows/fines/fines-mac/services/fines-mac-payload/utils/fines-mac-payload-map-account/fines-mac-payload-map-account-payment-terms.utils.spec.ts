import { finesMacPayloadMapAccountPaymentTerms } from './fines-mac-payload-map-account-payment-terms.utils';
import { IFinesMacState } from '../../../../interfaces/fines-mac-state.interface';
import { IFinesMacPayloadAccount } from '../../interfaces/fines-mac-payload-account.interface';
import { FINES_MAC_DEFENDANT_TYPES_KEYS } from '../../../../constants/fines-mac-defendant-types-keys';
import { FINES_PAYMENT_TERMS_OPTIONS } from '../../../../../constants/fines-payment-terms-options.constant';
import { describe, beforeEach, afterAll, it, expect } from 'vitest';

describe('finesMacPayloadMapAccountPaymentTerms', () => {
  let mappedFinesMacState: IFinesMacState | null;
  let payload: IFinesMacPayloadAccount | null;

  beforeEach(() => {
    mappedFinesMacState = {
      paymentTerms: {
        formData: {},
      },
    } as IFinesMacState;

    payload = {
      defendant_type: FINES_MAC_DEFENDANT_TYPES_KEYS.adultOrYouthOnly,
      payment_terms: {
        payment_terms_type_code: null,
        lump_sum_amount: null,
        instalment_amount: null,
        effective_date: null,
        instalment_period: null,
        default_days_in_jail: null,
        enforcements: null,
      },
      payment_card_request: null,
      suspended_committal_date: null,
      collection_order_made: false,
      collection_order_made_today: false,
    } as IFinesMacPayloadAccount;
  });

  afterAll(() => {
    mappedFinesMacState = null;
    payload = null;
  });

  it('should map payment terms type correctly', () => {
    if (!payload || !mappedFinesMacState) {
      throw new Error('Payload is not properly initialised');
    }

    payload.payment_terms.payment_terms_type_code = 'B';
    const result = finesMacPayloadMapAccountPaymentTerms(mappedFinesMacState, payload);
    expect(result.paymentTerms.formData.fm_payment_terms_payment_terms).toBe(
      Object.keys(FINES_PAYMENT_TERMS_OPTIONS)[0],
    );
  });

  it('should preserve the made today choice when R1A-1-2 is enabled and the account CO status is true', () => {
    if (!payload || !mappedFinesMacState) {
      throw new Error('Payload is not properly initialised');
    }

    payload.collection_order_made = true;
    payload.collection_order_made_today = true;

    const result = finesMacPayloadMapAccountPaymentTerms(mappedFinesMacState, payload, true);

    expect(result.paymentTerms.formData.fm_payment_terms_collection_order_made).toBe(false);
    expect(result.paymentTerms.formData.fm_payment_terms_collection_order_made_today).toBe(true);
  });

  it('should use the master collection order value when R1A-1-2 is disabled', () => {
    if (!payload || !mappedFinesMacState) {
      throw new Error('Payload is not properly initialised');
    }

    payload.collection_order_made = true;
    payload.collection_order_made_today = true;

    const result = finesMacPayloadMapAccountPaymentTerms(mappedFinesMacState, payload, false);

    expect(result.paymentTerms.formData.fm_payment_terms_collection_order_made).toBe(true);
    expect(result.paymentTerms.formData.fm_payment_terms_collection_order_made_today).toBe(true);
  });

  it('should preserve an existing collection order when R1A-1-2 is enabled and it was not made today', () => {
    if (!payload || !mappedFinesMacState) {
      throw new Error('Payload is not properly initialised');
    }

    payload.collection_order_made = true;
    payload.collection_order_made_today = false;

    const result = finesMacPayloadMapAccountPaymentTerms(mappedFinesMacState, payload, true);

    expect(result.paymentTerms.formData.fm_payment_terms_collection_order_made).toBe(true);
    expect(result.paymentTerms.formData.fm_payment_terms_collection_order_made_today).toBe(false);
  });

  it('should map lump sum amount correctly', () => {
    if (!payload || !mappedFinesMacState) {
      throw new Error('Payload is not properly initialised');
    }

    payload.payment_terms.lump_sum_amount = 1000;
    const result = finesMacPayloadMapAccountPaymentTerms(mappedFinesMacState, payload);
    expect(result.paymentTerms.formData.fm_payment_terms_lump_sum_amount).toBe(1000);
  });

  it('should map instalment amount correctly', () => {
    if (!payload || !mappedFinesMacState) {
      throw new Error('Payload is not properly initialised');
    }

    payload.payment_terms.instalment_amount = 100;
    const result = finesMacPayloadMapAccountPaymentTerms(mappedFinesMacState, payload);
    expect(result.paymentTerms.formData.fm_payment_terms_instalment_amount).toBe(100);
  });

  it('should map effective date correctly for pay in full', () => {
    if (!payload || !mappedFinesMacState) {
      throw new Error('Payload is not properly initialised');
    }

    payload.payment_terms.payment_terms_type_code = 'B';
    payload.payment_terms.effective_date = '2023-01-01';
    const result = finesMacPayloadMapAccountPaymentTerms(mappedFinesMacState, payload);
    expect(result.paymentTerms.formData.fm_payment_terms_pay_by_date).toBe('2023-01-01');
    expect(result.paymentTerms.formData.fm_payment_terms_start_date).toBeNull();
  });

  it.each([0, 1, 30])('should preserve %i days in default and the imposed date when loading an account', (days) => {
    if (!payload || !mappedFinesMacState) {
      throw new Error('Payload is not properly initialised');
    }

    payload.payment_terms.default_days_in_jail = days;
    payload.suspended_committal_date = '15/11/2026';

    const result = finesMacPayloadMapAccountPaymentTerms(mappedFinesMacState, payload);

    expect(result.paymentTerms.formData.fm_payment_terms_has_days_in_default).toBe(true);
    expect(result.paymentTerms.formData.fm_payment_terms_default_days_in_jail).toBe(days);
    expect(result.paymentTerms.formData.fm_payment_terms_suspended_committal_date).toBe('15/11/2026');
  });

  it('should leave days in default unselected when no days were supplied', () => {
    if (!payload || !mappedFinesMacState) {
      throw new Error('Payload is not properly initialised');
    }

    const result = finesMacPayloadMapAccountPaymentTerms(mappedFinesMacState, payload);

    expect(result.paymentTerms.formData.fm_payment_terms_has_days_in_default).toBe(false);
    expect(result.paymentTerms.formData.fm_payment_terms_default_days_in_jail).toBeNull();
    expect(result.paymentTerms.formData.fm_payment_terms_suspended_committal_date).toBeNull();
  });

  it('should map effective date correctly for instalment', () => {
    if (!payload || !mappedFinesMacState) {
      throw new Error('Payload is not properly initialised');
    }

    payload.payment_terms.instalment_amount = 100;
    payload.payment_terms.effective_date = '2023-01-01';
    const result = finesMacPayloadMapAccountPaymentTerms(mappedFinesMacState, payload);
    expect(result.paymentTerms.formData.fm_payment_terms_start_date).toBe('2023-01-01');
    expect(result.paymentTerms.formData.fm_payment_terms_pay_by_date).toBeNull();
  });

  it('should map enforcement actions correctly', () => {
    if (!payload || !mappedFinesMacState) {
      throw new Error('Payload is not properly initialised');
    }

    payload.payment_terms.enforcements = [
      {
        result_id: '123',
        enforcement_result_responses: [
          { parameter_name: 'earliestreleasedate', response: '2023-01-01' },
          { parameter_name: 'prisonandprisonnumber', response: '12345' },
          { parameter_name: 'reason', response: 'Test reason' },
        ],
      },
    ];
    const result = finesMacPayloadMapAccountPaymentTerms(mappedFinesMacState, payload);
    expect(result.paymentTerms.formData.fm_payment_terms_earliest_release_date).toBe('2023-01-01');
    expect(result.paymentTerms.formData.fm_payment_terms_prison_and_prison_number).toBe('12345');
    expect(result.paymentTerms.formData.fm_payment_terms_reason_account_is_on_noenf).toBe('Test reason');
  });

  it('should ignore unknown enforcement response parameters', () => {
    if (!payload || !mappedFinesMacState) {
      throw new Error('Payload is not properly initialised');
    }

    payload.payment_terms.enforcements = [
      {
        result_id: 'NOENF',
        enforcement_result_responses: [{ parameter_name: 'unknownparameter', response: 'ignored value' }],
      },
    ];

    const result = finesMacPayloadMapAccountPaymentTerms(mappedFinesMacState, payload);

    expect(result.paymentTerms.formData.fm_payment_terms_enforcement_action).toBe('NOENF');
    expect(result.paymentTerms.formData.fm_payment_terms_hold_enforcement_on_account).toBe(false);
    expect(result.paymentTerms.formData.fm_payment_terms_add_enforcement_action).toBe(true);
    expect(result.paymentTerms.formData.fm_payment_terms_earliest_release_date).toBeUndefined();
    expect(result.paymentTerms.formData.fm_payment_terms_prison_and_prison_number).toBeUndefined();
    expect(result.paymentTerms.formData.fm_payment_terms_reason_account_is_on_noenf).toBeUndefined();
  });

  it('should map a company hold to its checkbox and reason', () => {
    if (!payload || !mappedFinesMacState) {
      throw new Error('Payload is not properly initialised');
    }

    payload.defendant_type = FINES_MAC_DEFENDANT_TYPES_KEYS.company;
    payload.payment_terms.enforcements = [
      {
        result_id: 'NOENF',
        enforcement_result_responses: [{ parameter_name: 'reason', response: 'Review pending' }],
      },
    ];

    const { formData } = finesMacPayloadMapAccountPaymentTerms(mappedFinesMacState, payload).paymentTerms;

    expect(formData.fm_payment_terms_hold_enforcement_on_account).toBe(true);
    expect(formData.fm_payment_terms_add_enforcement_action).toBe(false);
    expect(formData.fm_payment_terms_enforcement_action).toBeNull();
    expect(formData.fm_payment_terms_reason_account_is_on_noenf).toBe('Review pending');
  });

  it('should restore the custody selection when no optional details were provided', () => {
    if (!payload || !mappedFinesMacState) {
      throw new Error('Payload is not properly initialised');
    }

    payload.payment_terms.enforcements = [{ result_id: 'PRIS', enforcement_result_responses: null }];

    const { formData } = finesMacPayloadMapAccountPaymentTerms(mappedFinesMacState, payload).paymentTerms;

    expect(formData.fm_payment_terms_add_enforcement_action).toBe(true);
    expect(formData.fm_payment_terms_enforcement_action).toBe('PRIS');
  });

  it.each([{ responses: null }, { responses: [] }])(
    'should restore an individual hold with responses $responses',
    ({ responses }) => {
      if (!payload || !mappedFinesMacState) {
        throw new Error('Payload is not properly initialised');
      }

      payload.payment_terms.enforcements = [
        {
          result_id: 'NOENF',
          enforcement_result_responses: responses,
        },
      ];

      const result = finesMacPayloadMapAccountPaymentTerms(mappedFinesMacState, payload);

      expect(result.paymentTerms.formData.fm_payment_terms_enforcement_action).toBe('NOENF');
      expect(result.paymentTerms.formData.fm_payment_terms_hold_enforcement_on_account).toBe(false);
      expect(result.paymentTerms.formData.fm_payment_terms_add_enforcement_action).toBe(true);
      expect(result.paymentTerms.formData.fm_payment_terms_earliest_release_date).toBeUndefined();
      expect(result.paymentTerms.formData.fm_payment_terms_prison_and_prison_number).toBeUndefined();
      expect(result.paymentTerms.formData.fm_payment_terms_reason_account_is_on_noenf).toBeUndefined();
    },
  );
});

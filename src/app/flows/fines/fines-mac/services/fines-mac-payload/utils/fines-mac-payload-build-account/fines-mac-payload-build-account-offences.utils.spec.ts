import { FINES_MAC_PAYLOAD_ACCOUNT_OFFENCES_WITH_MAJOR_CREDITOR } from '../mocks/fines-mac-payload-account-offences-with-major-creditor.mock';
import { FINES_MAC_PAYLOAD_ACCOUNT_OFFENCES_WITH_MINOR_CREDITOR } from '../mocks/fines-mac-payload-account-offences-with-minor-creditor.mock';

import { FINES_MAC_PAYLOAD_OFFENCE_DETAILS_STATE } from '../mocks/state/fines-mac-payload-offence-details-state.mock';
import { FINES_MAC_PAYLOAD_COURT_DETAILS_STATE_MOCK } from '../mocks/state/fines-mac-payload-court-details-state.mock';
import { IFinesMacOffenceDetailsForm } from '../../../../fines-mac-offence-details/interfaces/fines-mac-offence-details-form.interface';
import { finesMacPayloadBuildAccountOffences } from './fines-mac-payload-build-account-offences.utils';
import { FINES_MAC_PAYLOAD_OFFENCE_DETAILS_MINOR_CREDITOR_STATE } from '../mocks/state/fines-mac-payload-offence-details-minor-creditor-state.mock';
import { IFinesMacCourtDetailsState } from '../../../../fines-mac-court-details/interfaces/fines-mac-court-details-state.interface';
import { IFinesMacFixedPenaltyDetailsStoreState } from '../../../../fines-mac-fixed-penalty-details/interfaces/fines-mac-fixed-penalty-details-store-state.interface';
import { FINES_MAC_PAYLOAD_FIXED_PENALTY_DETAILS_STATE_MOCK } from '../mocks/state/fines-mac-payload-fixed-penalty-details-state.mock';
import { FINES_ACCOUNT_TYPES } from '../../../../../constants/fines-account-types.constant';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';

describe('finesMacPayloadBuildAccountOffences', () => {
  let offencesMockState: IFinesMacOffenceDetailsForm[] | null;
  let offencesMockStateMinorCreditor: IFinesMacOffenceDetailsForm[] | null;
  let fixedPenaltyMockState: IFinesMacFixedPenaltyDetailsStoreState | null;
  let courtDetailsState: IFinesMacCourtDetailsState | null;

  beforeEach(() => {
    offencesMockState = structuredClone([FINES_MAC_PAYLOAD_OFFENCE_DETAILS_STATE]);
    courtDetailsState = structuredClone(FINES_MAC_PAYLOAD_COURT_DETAILS_STATE_MOCK);
    offencesMockStateMinorCreditor = structuredClone([FINES_MAC_PAYLOAD_OFFENCE_DETAILS_MINOR_CREDITOR_STATE]);
    fixedPenaltyMockState = structuredClone(FINES_MAC_PAYLOAD_FIXED_PENALTY_DETAILS_STATE_MOCK);
  });

  afterAll(() => {
    offencesMockState = null;
    courtDetailsState = null;
    offencesMockStateMinorCreditor = null;
  });

  it('should build payload with impositions with a major creditor', () => {
    if (!offencesMockState || !courtDetailsState || !offencesMockStateMinorCreditor) {
      throw new Error('Required mock states are not properly initialised');
      return;
    }

    const results = finesMacPayloadBuildAccountOffences(offencesMockState);
    expect(results).toEqual(FINES_MAC_PAYLOAD_ACCOUNT_OFFENCES_WITH_MAJOR_CREDITOR);
  });

  it('should build payload with a minor creditor', () => {
    if (!offencesMockState || !courtDetailsState || !offencesMockStateMinorCreditor) {
      throw new Error('Required mock states are not properly initialised');
      return;
    }

    const results = finesMacPayloadBuildAccountOffences(offencesMockStateMinorCreditor);
    const expected = structuredClone(FINES_MAC_PAYLOAD_ACCOUNT_OFFENCES_WITH_MINOR_CREDITOR);
    expected[0].date_of_sentence = '01/09/2024';

    expect(results).toEqual(expected);
  });

  it('should set payout hold when R1A-1-3 is enabled and BACS is not selected', () => {
    if (!offencesMockStateMinorCreditor) {
      throw new Error('Required mock states are not properly initialised');
    }

    offencesMockStateMinorCreditor[0].childFormData![0].formData.fm_offence_details_minor_creditor_pay_by_bacs = false;

    const results = finesMacPayloadBuildAccountOffences(
      offencesMockStateMinorCreditor,
      undefined,
      undefined,
      false,
      true,
    );

    expect(results[0].impositions?.[0].minor_creditor?.pay_by_bacs).toBe(false);
    expect(results[0].impositions?.[0].minor_creditor?.payout_hold).toBe(true);
  });

  it('should not set payout hold when R1A-1-3 is enabled and BACS is selected', () => {
    if (!offencesMockStateMinorCreditor) {
      throw new Error('Required mock states are not properly initialised');
    }

    offencesMockStateMinorCreditor[0].childFormData![0].formData.fm_offence_details_minor_creditor_pay_by_bacs = true;

    const results = finesMacPayloadBuildAccountOffences(
      offencesMockStateMinorCreditor,
      undefined,
      undefined,
      false,
      true,
    );

    expect(results[0].impositions?.[0].minor_creditor?.pay_by_bacs).toBe(true);
    expect(results[0].impositions?.[0].minor_creditor?.payout_hold).toBe(false);
  });

  it('should normalize a minor creditor sort code when the new functionality is enabled', () => {
    if (!offencesMockStateMinorCreditor) {
      throw new Error('Required mock states are not properly initialised');
    }

    offencesMockStateMinorCreditor[0].childFormData![0].formData.fm_offence_details_minor_creditor_bank_sort_code =
      '30-94 30';

    const results = finesMacPayloadBuildAccountOffences(offencesMockStateMinorCreditor, undefined, undefined, true);

    expect(results[0].impositions?.[0].minor_creditor?.bank_sort_code).toBe('309430');
  });

  it('should build payload with a null response object', () => {
    if (!offencesMockState || !offencesMockStateMinorCreditor) {
      throw new Error('Required mock states are not properly initialised');
      return;
    }

    offencesMockState = [
      {
        ...structuredClone(FINES_MAC_PAYLOAD_OFFENCE_DETAILS_STATE),
        formData: {
          ...structuredClone(FINES_MAC_PAYLOAD_OFFENCE_DETAILS_STATE.formData),
          fm_offence_details_id: 0,
          fm_offence_details_date_of_sentence: null,
          fm_offence_details_offence_cjs_code: null,
          fm_offence_details_offence_id: null,
          fm_offence_details_impositions: [],
        },
        childFormData: null,
      },
    ];

    const results = finesMacPayloadBuildAccountOffences(offencesMockState);
    expect(results).toEqual([
      {
        date_of_sentence: null,
        imposing_court_id: null,
        offence_id: null,
        impositions: null,
      },
    ]);
  });

  it('should build payload with null values', () => {
    if (!offencesMockState || !offencesMockStateMinorCreditor) {
      throw new Error('Required mock states are not properly initialised');
      return;
    }

    offencesMockState = [
      {
        ...structuredClone(FINES_MAC_PAYLOAD_OFFENCE_DETAILS_STATE),
        formData: {
          ...structuredClone(FINES_MAC_PAYLOAD_OFFENCE_DETAILS_STATE.formData),
          fm_offence_details_id: 0,
          fm_offence_details_date_of_sentence: null,
          fm_offence_details_offence_cjs_code: null,
          fm_offence_details_offence_id: null,
          fm_offence_details_impositions: [
            {
              fm_offence_details_imposition_id: null,
              fm_offence_details_result_id: null,
              fm_offence_details_amount_imposed: null,
              fm_offence_details_amount_paid: null,
              fm_offence_details_balance_remaining: null,
              fm_offence_details_needs_creditor: null,
              fm_offence_details_creditor: null,
              fm_offence_details_major_creditor_id: null,
            },
          ],
        },
        childFormData: [
          {
            formData: {
              fm_offence_details_minor_creditor_creditor_type: null,
              fm_offence_details_minor_creditor_title: null,
              fm_offence_details_minor_creditor_forenames: null,
              fm_offence_details_minor_creditor_surname: null,
              fm_offence_details_minor_creditor_company_name: null,
              fm_offence_details_minor_creditor_address_line_1: null,
              fm_offence_details_minor_creditor_address_line_2: null,
              fm_offence_details_minor_creditor_address_line_3: null,
              fm_offence_details_minor_creditor_post_code: null,
              fm_offence_details_minor_creditor_pay_by_bacs: null,
              fm_offence_details_minor_creditor_bank_account_name: null,
              fm_offence_details_minor_creditor_bank_sort_code: null,
              fm_offence_details_minor_creditor_bank_account_number: null,
              fm_offence_details_minor_creditor_bank_account_ref: null,
              fm_offence_details_imposition_position: 0,
            },
            nestedFlow: false,
          },
        ],
      },
    ];

    const results = finesMacPayloadBuildAccountOffences(offencesMockState);

    expect(results).toEqual([
      {
        date_of_sentence: null,
        imposing_court_id: null,
        offence_id: null,
        impositions: [
          {
            result_id: null,
            amount_imposed: null,
            amount_paid: null,
            major_creditor_id: null,
            minor_creditor: null,
          },
        ],
      },
    ]);
  });

  it('should fallback to null and false when optional fields are undefined in minor creditor childFormData', () => {
    if (!offencesMockState) {
      throw new Error('Required mock states are not properly initialised');
      return;
    }

    offencesMockState = [
      {
        ...structuredClone(FINES_MAC_PAYLOAD_OFFENCE_DETAILS_STATE),
        formData: {
          ...structuredClone(FINES_MAC_PAYLOAD_OFFENCE_DETAILS_STATE.formData),
          fm_offence_details_id: 0,
          fm_offence_details_date_of_sentence: null,
          fm_offence_details_offence_cjs_code: null,
          fm_offence_details_offence_id: null,
          fm_offence_details_impositions: [
            {
              fm_offence_details_imposition_id: 0,
              fm_offence_details_result_id: null,
              fm_offence_details_amount_imposed: null,
              fm_offence_details_amount_paid: null,
              fm_offence_details_balance_remaining: null,
              fm_offence_details_needs_creditor: null,
              fm_offence_details_creditor: null,
              fm_offence_details_major_creditor_id: null,
            },
          ],
        },
        childFormData: [
          {
            formData: {
              fm_offence_details_minor_creditor_creditor_type: null,
              fm_offence_details_minor_creditor_title: null,
              fm_offence_details_minor_creditor_forenames: null,
              fm_offence_details_minor_creditor_surname: null,
              fm_offence_details_minor_creditor_company_name: null,
              fm_offence_details_minor_creditor_address_line_1: null,
              fm_offence_details_minor_creditor_address_line_2: null,
              fm_offence_details_minor_creditor_address_line_3: null,
              fm_offence_details_minor_creditor_post_code: null,
              fm_offence_details_minor_creditor_pay_by_bacs: null,
              fm_offence_details_minor_creditor_bank_account_name: null,
              fm_offence_details_minor_creditor_bank_sort_code: null,
              fm_offence_details_minor_creditor_bank_account_number: null,
              fm_offence_details_minor_creditor_bank_account_ref: null,
              fm_offence_details_imposition_position: 0,
            },
            nestedFlow: false,
          },
        ],
      },
    ];

    const results = finesMacPayloadBuildAccountOffences(offencesMockState);

    expect(results).toEqual([
      {
        date_of_sentence: null,
        imposing_court_id: null,
        offence_id: null,
        impositions: [
          {
            result_id: null,
            amount_imposed: null,
            amount_paid: null,
            major_creditor_id: null,
            minor_creditor: {
              company_flag: false,
              title: null,
              company_name: null,
              surname: null,
              forenames: null,
              dob: null,
              address_line_1: null,
              address_line_2: null,
              address_line_3: null,
              post_code: null,
              telephone: null,
              email_address: null,
              payout_hold: false,
              pay_by_bacs: false,
              bank_account_type: '1',
              bank_sort_code: null,
              bank_account_number: null,
              bank_account_name: null,
              bank_account_ref: null,
            },
          },
        ],
      },
    ]);
  });

  it('should build payload with fixed penalty details', () => {
    if (!offencesMockState || !courtDetailsState || !fixedPenaltyMockState) {
      throw new Error('Required mock states are not properly initialised');
      return;
    }

    const results = finesMacPayloadBuildAccountOffences(
      offencesMockState,
      fixedPenaltyMockState,
      FINES_ACCOUNT_TYPES['Fixed Penalty'],
    );

    expect(results).toEqual([
      {
        date_of_sentence: '12/12/2024',
        imposing_court_id: null,
        offence_id: 12345,
        impositions: [
          {
            result_id: 'FO',
            amount_imposed: 100.55,
            amount_paid: 0,
            major_creditor_id: null,
            minor_creditor: null,
          },
        ],
      },
    ]);
  });
});

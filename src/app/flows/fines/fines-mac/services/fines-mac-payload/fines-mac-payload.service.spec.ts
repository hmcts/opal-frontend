import { TestBed } from '@angular/core/testing';
import { FinesMacPayloadService } from './fines-mac-payload.service';
import { FINES_MAC_PAYLOAD_FINES_MAC_STATE } from './mocks/fines-mac-payload-fines-mac-state.mock';
import { FINES_MAC_PAYLOAD_ADD_ACCOUNT } from './mocks/fines-mac-payload-add-account.mock';
import { IFinesMacState } from '../../interfaces/fines-mac-state.interface';
import { FINES_MAC_PAYLOAD_OFFENCE_DETAILS_MINOR_CREDITOR_STATE } from './utils/mocks/state/fines-mac-payload-offence-details-minor-creditor-state.mock';
import { FINES_MAC_PAYLOAD_ACCOUNT_OFFENCES_WITH_MINOR_CREDITOR } from './utils/mocks/fines-mac-payload-account-offences-with-minor-creditor.mock';
import { FINES_MAC_STATE } from '../../constants/fines-mac-state';
import { IFinesMacAddAccountPayload } from './interfaces/fines-mac-payload-add-account.interfaces';
import { IFinesMacAddAccountRequestPayload } from './interfaces/fines-mac-payload-add-account-request.interface';
import { IFinesMacReplaceAccountRequestPayload } from './interfaces/fines-mac-payload-replace-account-request.interface';
import { FINES_MAC_PAYLOAD_STATUSES } from './constants/fines-mac-payload-statuses.constant';
import { OPAL_FINES_BUSINESS_UNIT_NON_SNAKE_CASE_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-business-unit-non-snake-case.mock';
import { OPAL_FINES_LOCAL_JUSTICE_AREA_REF_DATA_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-local-justice-area-ref-data.mock';
import { OPAL_FINES_OFFENCE_DATA_NON_SNAKE_CASE_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-offence-data-non-snake-case.mock';
import { OPAL_FINES_PROSECUTOR_REF_DATA_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-prosecutor-ref-data.mock';
import { FINES_MAC_DEFENDANT_TYPES_KEYS } from '../../constants/fines-mac-defendant-types-keys';
import { FINES_MAC_PAYLOAD_ADD_ACCOUNT_FIXED_PENALTY_MOCK } from './mocks/fines-mac-payload-add-account-fixed-penalty.mock';
import { FINES_MAC_PAYLOAD_FIXED_PENALTY_DETAILS_STATE_MOCK } from './utils/mocks/state/fines-mac-payload-fixed-penalty-details-state.mock';
import { FINES_MAC_PAYMENT_TERMS_FORM } from '../../fines-mac-payment-terms/constants/fines-mac-payment-terms-form';
import { FINES_ACCOUNT_TYPES } from '../../../constants/fines-account-types.constant';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { IS_LEGACY_MODE_FEATURE_FLAG } from '../../../constants/environment-feature-flags.constant';
import {
  RELEASE_1A_1_2_FEATURE_FLAG,
  RELEASE_1A_1_3_FEATURE_FLAG,
  RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG,
} from '../../../constants/release-feature-flags.constant';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';

describe('FinesMacPayloadService', () => {
  const prosecutorName = 'Example (Northern)';
  const decoratedProsecutorName = 'Example (Northern) (0998)';
  const prosecutor = {
    ...OPAL_FINES_PROSECUTOR_REF_DATA_MOCK.ref_data[0],
    name: prosecutorName,
    prosecutor_code: '0998',
  };
  const localJusticeArea = {
    ...OPAL_FINES_LOCAL_JUSTICE_AREA_REF_DATA_MOCK.refData[0],
    local_justice_area_id: 998,
  };
  let service: FinesMacPayloadService | null;
  let finesMacState: IFinesMacState | null;
  let finesMacPayloadAddAccount: IFinesMacAddAccountPayload | null;
  let finesMacPayloadAddAccountFixedPenalty: IFinesMacAddAccountPayload;

  const buildExpectedAddRequest = (payload: IFinesMacAddAccountPayload): IFinesMacAddAccountRequestPayload => {
    return {
      business_unit_id: payload.business_unit_id!,
      account: payload.account,
      account_type: payload.account_type!,
      account_status: payload.account_status,
      status_message: null,
      source: 'MAC',
    };
  };

  const buildExpectedReplaceRequest = (payload: IFinesMacAddAccountPayload): IFinesMacReplaceAccountRequestPayload => {
    return {
      business_unit_id: payload.business_unit_id!,
      account: payload.account,
      account_type: payload.account_type!,
      account_status: payload.account_status,
    };
  };

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(FinesMacPayloadService);
    TestBed.inject(GlobalStore).setFeatureFlags({ [RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG]: true });

    finesMacState = structuredClone(FINES_MAC_PAYLOAD_FINES_MAC_STATE);
    finesMacPayloadAddAccount = structuredClone(FINES_MAC_PAYLOAD_ADD_ACCOUNT);
    finesMacPayloadAddAccountFixedPenalty = structuredClone(FINES_MAC_PAYLOAD_ADD_ACCOUNT_FIXED_PENALTY_MOCK);
  });

  afterAll(() => {
    service = null;
    finesMacState = null;
    finesMacPayloadAddAccount = null;
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it.each([
    { accountType: FINES_ACCOUNT_TYPES.Fine, originatorType: 'NEW' },
    { accountType: FINES_ACCOUNT_TYPES['Conditional Caution'], originatorType: 'NEW' },
    { accountType: FINES_ACCOUNT_TYPES['Fixed Penalty'], originatorType: 'FP' },
    { accountType: FINES_ACCOUNT_TYPES.Fine, originatorType: 'TFO' },
  ])(
    'should include MAC source for $accountType with $originatorType originator',
    ({ accountType, originatorType }) => {
      if (!finesMacState || !service) {
        throw new Error('Required mock states are not properly initialised');
      }

      finesMacState.accountDetails.formData.fm_create_account_account_type = accountType;
      finesMacState.originatorType.formData.fm_originator_type_originator_type = originatorType;

      const result = service.buildAddAccountPayload(finesMacState);

      expect(result).toHaveProperty('source', 'MAC');
      expect(result).not.toHaveProperty('source_reference');
      expect(result.account.originator_type).toBe(originatorType);
    },
  );

  it.each([true, false, undefined])('should retain the add payload when banking interfaces is %s', (enabled) => {
    if (!finesMacState || !service) {
      throw new Error('Required mock states are not properly initialised');
    }

    TestBed.inject(GlobalStore).setFeatureFlags(
      enabled === undefined ? {} : { [RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG]: enabled },
    );

    const result = service.buildAddAccountPayload(finesMacState);
    const expected = buildExpectedAddRequest(structuredClone(FINES_MAC_PAYLOAD_ADD_ACCOUNT));
    expected.account.defendant.parent_guardian = null;

    if (enabled) {
      expect(result).toHaveProperty('source', 'MAC');
    } else {
      delete expected.source;
      expect(result).not.toHaveProperty('source');
    }

    expect(result).toEqual(expected);
    expect(result).not.toHaveProperty('source_reference');
  });

  it('should create an add account payload', () => {
    if (!finesMacState || !finesMacPayloadAddAccount || !service) {
      throw new Error('Required mock states are not properly initialised');
      return;
    }

    const result = service.buildAddAccountPayload(finesMacState);
    finesMacPayloadAddAccount.account.defendant.parent_guardian = null;
    expect(result).toEqual(buildExpectedAddRequest(finesMacPayloadAddAccount));
  });

  it('should create an add account payload with minor creditor', () => {
    if (!finesMacState || !finesMacPayloadAddAccount || !service) {
      throw new Error('Required mock states are not properly initialised');
      return;
    }

    finesMacState.offenceDetails = structuredClone([FINES_MAC_PAYLOAD_OFFENCE_DETAILS_MINOR_CREDITOR_STATE]);
    const result = service.buildAddAccountPayload(finesMacState);

    finesMacPayloadAddAccount.account.offences = FINES_MAC_PAYLOAD_ACCOUNT_OFFENCES_WITH_MINOR_CREDITOR;
    finesMacPayloadAddAccount.account.defendant.parent_guardian = null;
    expect(result).toEqual(buildExpectedAddRequest(finesMacPayloadAddAccount));
  });

  it('should create an add account payload for fixed penalty', () => {
    if (!finesMacState || !finesMacPayloadAddAccount || !service) {
      throw new Error('Required mock states are not properly initialised');
      return;
    }

    finesMacState.originatorType.formData.fm_originator_type_originator_type = 'FP';
    finesMacState.accountDetails.formData.fm_create_account_account_type = FINES_ACCOUNT_TYPES['Fixed Penalty'];
    finesMacState.fixedPenaltyDetails.formData = structuredClone(FINES_MAC_PAYLOAD_FIXED_PENALTY_DETAILS_STATE_MOCK);
    finesMacState.paymentTerms = structuredClone(FINES_MAC_PAYMENT_TERMS_FORM);

    const result = service.buildAddAccountPayload(finesMacState);

    expect(result).toEqual(buildExpectedAddRequest(finesMacPayloadAddAccountFixedPenalty));
  });

  it.each(['001X', '0998', '1865'])(
    'should preserve originator identifier %s when submitting, replacing and reopening a Fixed Penalty draft',
    (originatorId) => {
      if (!finesMacState || !service) {
        throw new Error('Required mock states are not properly initialised');
      }

      finesMacState.originatorType.formData.fm_originator_type_originator_type = 'FP';
      finesMacState.accountDetails.formData.fm_create_account_account_type = FINES_ACCOUNT_TYPES['Fixed Penalty'];
      finesMacState.fixedPenaltyDetails.formData = structuredClone(FINES_MAC_PAYLOAD_FIXED_PENALTY_DETAILS_STATE_MOCK);
      finesMacState.paymentTerms = structuredClone(FINES_MAC_PAYMENT_TERMS_FORM);
      finesMacState.courtDetails.formData.fm_court_details_originator_id = originatorId;
      finesMacState.courtDetails.formData.fm_court_details_originator_name = prosecutorName;
      const expectedAccount = {
        ...finesMacPayloadAddAccountFixedPenalty.account,
        originator_id: originatorId,
        originator_name: prosecutorName,
      };

      const submitted = service.buildAddAccountPayload(finesMacState);
      const replaced = service.buildReplaceAccountPayload(finesMacState);
      const restored = service.mapAccountPayload(
        { ...finesMacPayloadAddAccountFixedPenalty, account: submitted.account },
        null,
        null,
      );

      expect(submitted.account).toEqual(expectedAccount);
      expect(replaced.account).toEqual(expectedAccount);
      expect(restored.courtDetails.formData.fm_court_details_originator_id).toBe(originatorId);
      expect(restored.courtDetails.formData.fm_court_details_originator_name).toBe(prosecutorName);
    },
  );

  it.each([
    {
      scenario: 'repair the name for a leading-zero Opal code that overlaps a local justice area ID',
      originatorId: '0998',
      savedName: 'Example  (0998)',
      isLegacyMode: false,
      prosecutorCode: '0998',
    },
    {
      scenario: 'repair the name for a numeric Opal identifier that overlaps a local justice area ID',
      originatorId: 998,
      savedName: 'Example (Northern) (998)',
      isLegacyMode: false,
      prosecutorCode: '998',
    },
    {
      scenario: 'repair the name for a Legacy identifier matched by its numeric ID',
      originatorId: '01865',
      savedName: decoratedProsecutorName,
      isLegacyMode: true,
      prosecutorCode: '0998',
    },
    {
      scenario: 'preserve a historical label that matches both reference entries',
      originatorId: '998',
      savedName: 'Example  (998)',
      isLegacyMode: false,
      prosecutorCode: '998',
      localJusticeAreaName: 'Example (Southern)',
      expectedName: 'Example  (998)',
    },
  ])(
    'should $scenario when replacing a rejected Fixed Penalty draft',
    ({
      originatorId,
      savedName,
      isLegacyMode,
      prosecutorCode,
      localJusticeAreaName = localJusticeArea.name,
      expectedName = prosecutorName,
    }) => {
      if (!service) {
        throw new Error('Required mock service is not properly initialised');
      }

      TestBed.inject(GlobalStore).setFeatureFlags({ [IS_LEGACY_MODE_FEATURE_FLAG]: isLegacyMode });
      finesMacPayloadAddAccountFixedPenalty.account_status = 'Rejected';
      Object.assign(finesMacPayloadAddAccountFixedPenalty.account, {
        originator_id: originatorId,
        originator_name: savedName,
      });
      const state = service.mapAccountPayload(finesMacPayloadAddAccountFixedPenalty, null, null);

      const result = service.buildReplaceAccountPayload(state, {
        prosecutors: { count: 1, ref_data: [{ ...prosecutor, prosecutor_code: prosecutorCode }] },
        localJusticeAreas: {
          count: 1,
          refData: [{ ...localJusticeArea, name: localJusticeAreaName }],
        },
      });

      expect(result.account_status).toBe(FINES_MAC_PAYLOAD_STATUSES.resubmitted);
      expect(result.account).toMatchObject({
        originator_id: originatorId,
        originator_name: expectedName,
        originator_type: 'FP',
      });
      expect(state.courtDetails.formData.fm_court_details_originator_name).toBe(savedName);
    },
  );

  it('should preserve the originator name when replacing a Conditional Caution with matching prosecutor data', () => {
    if (!finesMacState || !service) {
      throw new Error('Required mock states are not properly initialised');
    }

    TestBed.inject(GlobalStore).setFeatureFlags({ [IS_LEGACY_MODE_FEATURE_FLAG]: false });
    finesMacState.accountDetails.formData.fm_create_account_account_type = FINES_ACCOUNT_TYPES['Conditional Caution'];
    finesMacState.courtDetails.formData.fm_court_details_originator_id = '0998';
    finesMacState.courtDetails.formData.fm_court_details_originator_name = decoratedProsecutorName;

    const result = service.buildReplaceAccountPayload(finesMacState, {
      prosecutors: { count: 1, ref_data: [prosecutor] },
      localJusticeAreas: { count: 0, refData: [] },
    });

    expect(result.account.originator_name).toBe(decoratedProsecutorName);
  });

  it('should create a replace account payload', () => {
    if (!finesMacState || !finesMacPayloadAddAccount || !service) {
      throw new Error('Required mock states are not properly initialised');
      return;
    }

    finesMacPayloadAddAccount.account_status = FINES_MAC_PAYLOAD_STATUSES.resubmitted;

    const result = service.buildReplaceAccountPayload(finesMacState);
    finesMacPayloadAddAccount.account.defendant.parent_guardian = null;
    expect(result).toEqual(buildExpectedReplaceRequest(finesMacPayloadAddAccount));
  });

  it('should resubmit a rejected fine with custody details after changing from hold enforcement', () => {
    if (!service || !finesMacPayloadAddAccount) {
      throw new Error('Required mock states are not properly initialised');
    }

    finesMacPayloadAddAccount.account_status = 'Rejected';
    finesMacPayloadAddAccount.account_type = FINES_ACCOUNT_TYPES.Fine;
    finesMacPayloadAddAccount.account.account_type = FINES_ACCOUNT_TYPES.Fine;
    finesMacPayloadAddAccount.account.defendant_type = FINES_MAC_DEFENDANT_TYPES_KEYS.adultOrYouthOnly;
    finesMacPayloadAddAccount.account.payment_terms.enforcements = [
      { result_id: 'COLLO', enforcement_result_responses: null },
      { result_id: 'NOENF', enforcement_result_responses: [{ parameter_name: 'reason', response: 'Review pending' }] },
    ];

    const state = service.mapAccountPayload(finesMacPayloadAddAccount, null, null);
    const paymentTerms = state.paymentTerms.formData;
    expect(paymentTerms.fm_payment_terms_enforcement_action).toBe('NOENF');
    expect(paymentTerms.fm_payment_terms_add_enforcement_action).toBe(true);

    paymentTerms.fm_payment_terms_enforcement_action = 'PRIS';
    paymentTerms.fm_payment_terms_reason_account_is_on_noenf = null;
    paymentTerms.fm_payment_terms_earliest_release_date = '12/10/2024';
    paymentTerms.fm_payment_terms_prison_and_prison_number = 'HMP Leeds A1234BC';

    const result = service.buildReplaceAccountPayload(state);

    expect(result.account_status).toBe(FINES_MAC_PAYLOAD_STATUSES.resubmitted);
    expect(result.account.payment_terms.enforcements).toEqual([
      { result_id: 'COLLO', enforcement_result_responses: null },
      {
        result_id: 'PRIS',
        enforcement_result_responses: [
          { parameter_name: 'earliestreleasedate', response: '2024-10-12' },
          { parameter_name: 'prisonandprisonnumber', response: 'HMP Leeds A1234BC' },
        ],
      },
    ]);
  });

  it.each(
    [true, false].flatMap((enabled) =>
      [
        { defendantType: FINES_MAC_DEFENDANT_TYPES_KEYS.adultOrYouthOnly, requestType: 'submit' },
        { defendantType: FINES_MAC_DEFENDANT_TYPES_KEYS.adultOrYouthOnly, requestType: 'resubmit' },
        { defendantType: FINES_MAC_DEFENDANT_TYPES_KEYS.pgToPay, requestType: 'submit' },
        { defendantType: FINES_MAC_DEFENDANT_TYPES_KEYS.pgToPay, requestType: 'resubmit' },
        { defendantType: FINES_MAC_DEFENDANT_TYPES_KEYS.company, requestType: 'submit' },
        { defendantType: FINES_MAC_DEFENDANT_TYPES_KEYS.company, requestType: 'resubmit' },
      ].map((scenario) => ({ ...scenario, enabled })),
    ),
  )(
    'normalizes telephone numbers for $defendantType on $requestType when release 1A 1.2 is $enabled',
    ({ defendantType, requestType, enabled }) => {
      if (!finesMacState || !finesMacPayloadAddAccount || !service) {
        throw new Error('Required mock states are not properly initialised');
      }

      finesMacState.accountDetails.formData.fm_create_account_defendant_type = defendantType;
      finesMacState.contactDetails.formData.fm_contact_details_telephone_number_mobile = '07 898 45 67 89';
      finesMacState.contactDetails.formData.fm_contact_details_telephone_number_home = '0 208 123 45 67';
      finesMacState.contactDetails.formData.fm_contact_details_telephone_number_business = '0207 123 4567';
      finesMacState.employerDetails.formData.fm_employer_details_employer_telephone_number = '0207 234 56 78';
      TestBed.inject(GlobalStore).setFeatureFlags({ [RELEASE_1A_1_2_FEATURE_FLAG]: enabled });

      const result =
        requestType === 'submit'
          ? service.buildAddAccountPayload(finesMacState)
          : service.buildReplaceAccountPayload(finesMacState);
      const defendant = result.account.defendant;
      const contact = defendantType === FINES_MAC_DEFENDANT_TYPES_KEYS.pgToPay ? defendant.parent_guardian : defendant;
      const debtorDetail =
        defendantType === FINES_MAC_DEFENDANT_TYPES_KEYS.pgToPay
          ? defendant.parent_guardian?.debtor_detail
          : defendant.debtor_detail;

      expect(contact?.telephone_number_mobile).toBe(enabled ? '07898456789' : '07 898 45 67 89');
      expect(contact?.telephone_number_home).toBe(enabled ? '02081234567' : '0 208 123 45 67');
      expect(contact?.telephone_number_business).toBe(enabled ? '02071234567' : '0207 123 4567');
      if (defendantType !== FINES_MAC_DEFENDANT_TYPES_KEYS.company) {
        expect(debtorDetail?.employer_telephone_number).toBe(enabled ? '02072345678' : '0207 234 56 78');
      }

      if (enabled) {
        const displayedState = service.mapAccountPayload(
          { ...finesMacPayloadAddAccount, account: result.account },
          null,
          null,
        );
        expect(displayedState.contactDetails.formData.fm_contact_details_telephone_number_mobile).toBe('07898456789');
        expect(displayedState.contactDetails.formData.fm_contact_details_telephone_number_home).toBe('02081234567');
        expect(displayedState.contactDetails.formData.fm_contact_details_telephone_number_business).toBe('02071234567');
        if (defendantType !== FINES_MAC_DEFENDANT_TYPES_KEYS.company) {
          expect(displayedState.employerDetails.formData.fm_employer_details_employer_telephone_number).toBe(
            '02072345678',
          );
        }
      }

      expect(finesMacState.contactDetails.formData.fm_contact_details_telephone_number_mobile).toBe('07 898 45 67 89');
      expect(finesMacState.employerDetails.formData.fm_employer_details_employer_telephone_number).toBe(
        '0207 234 56 78',
      );
    },
  );

  it('should mapAccountPayload', () => {
    if (!finesMacPayloadAddAccount || !service) {
      throw new Error('Required mock states are not properly initialised');
      return;
    }

    const result = service.mapAccountPayload(finesMacPayloadAddAccount, null, null);
    const finesMacState = structuredClone(FINES_MAC_PAYLOAD_FINES_MAC_STATE);
    finesMacState.fixedPenaltyDetails.formData = FINES_MAC_STATE.fixedPenaltyDetails.formData;
    finesMacState.parentGuardianDetails.formData = FINES_MAC_STATE.parentGuardianDetails.formData;
    finesMacState.deleteAccountConfirmation.formData = FINES_MAC_STATE.deleteAccountConfirmation.formData;
    finesMacState.companyDetails.formData = FINES_MAC_STATE.companyDetails.formData;

    expect(result).toEqual(finesMacState);
  });

  it('should mapAccountPayload with businessUnitRefData and offencesRefData', () => {
    if (!finesMacPayloadAddAccount || !service) {
      throw new Error('Required mock states are not properly initialised');
      return;
    }

    const businessUnitRefData = structuredClone(OPAL_FINES_BUSINESS_UNIT_NON_SNAKE_CASE_MOCK);
    const offencesRefData = structuredClone(OPAL_FINES_OFFENCE_DATA_NON_SNAKE_CASE_MOCK);

    const result = service.mapAccountPayload(finesMacPayloadAddAccount, businessUnitRefData, [offencesRefData]);
    const finesMacState = structuredClone(FINES_MAC_PAYLOAD_FINES_MAC_STATE);
    finesMacState.fixedPenaltyDetails.formData = { ...FINES_MAC_STATE.fixedPenaltyDetails.formData };
    finesMacState.deleteAccountConfirmation.formData = { ...FINES_MAC_STATE.deleteAccountConfirmation.formData };
    finesMacState.parentGuardianDetails.formData = { ...FINES_MAC_STATE.parentGuardianDetails.formData };
    finesMacState.companyDetails.formData = { ...FINES_MAC_STATE.companyDetails.formData };
    finesMacState.businessUnit = {
      business_unit_code: businessUnitRefData.businessUnitCode,
      business_unit_type: businessUnitRefData.businessUnitType,
      account_number_prefix: businessUnitRefData.accountNumberPrefix,
      opal_domain: businessUnitRefData.opalDomain,
      business_unit_id: businessUnitRefData.businessUnitId,
      business_unit_name: businessUnitRefData.businessUnitName,
      configuration_items: businessUnitRefData.configurationItems.map((item) => ({
        item_name: item.itemName,
        item_value: item.itemValue,
        item_values: item.itemValues,
      })),
      welsh_language: businessUnitRefData.welshLanguage,
    };

    expect(result).toEqual(finesMacState);
  });

  it('should build a patch payload with provided status and reason', () => {
    if (!service || !finesMacPayloadAddAccount) {
      throw new Error('Required mock states are not properly initialised');
      return;
    }

    const status = 'Rejected';
    const reasonText = 'Some reason';

    const result = service.buildPatchAccountPayload(finesMacPayloadAddAccount, status, reasonText);

    expect(result).toEqual({
      account_status: status,
      business_unit_id: finesMacPayloadAddAccount.business_unit_id!,
      reason_text: reasonText,
    });
  });

  it('should build a patch payload with null reasonText', () => {
    if (!service || !finesMacPayloadAddAccount) {
      throw new Error('Required mock states are not properly initialised');
      return;
    }

    const status = FINES_MAC_PAYLOAD_STATUSES.resubmitted;
    const reasonText = null;

    const result = service.buildPatchAccountPayload(finesMacPayloadAddAccount, status, reasonText);

    expect(result).toEqual({
      account_status: status,
      business_unit_id: finesMacPayloadAddAccount.business_unit_id!,
      reason_text: reasonText,
    });
  });

  it('should return forenames and surname when defendant_type is "adultOrYouthOnly"', () => {
    if (!service) {
      throw new Error('Service is not properly initialised');
      return;
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const payload: any = {
      account: {
        defendant_type: FINES_MAC_DEFENDANT_TYPES_KEYS.adultOrYouthOnly,
        defendant: {
          forenames: 'John',
          surname: 'Doe',
          company_name: 'Acme Ltd',
        },
      },
    };
    expect(service.getDefendantName(payload)).toBe('John Doe');
  });

  it('should return forenames and surname when defendant_type is "pgToPay"', () => {
    if (!service) {
      throw new Error('Service is not properly initialised');
      return;
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const payload: any = {
      account: {
        defendant_type: FINES_MAC_DEFENDANT_TYPES_KEYS.pgToPay,
        defendant: {
          forenames: 'Jane',
          surname: 'Smith',
          company_name: 'Widgets Inc',
        },
      },
    };
    expect(service.getDefendantName(payload)).toBe('Jane Smith');
  });

  it('should return company_name when defendant_type is not "adultOrYouthOnly" or "pgToPay"', () => {
    if (!service) {
      throw new Error('Service is not properly initialised');
      return;
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const payload: any = {
      account: {
        defendant_type: FINES_MAC_DEFENDANT_TYPES_KEYS.company,
        defendant: {
          forenames: 'N/A',
          surname: 'N/A',
          company_name: 'MegaCorp Ltd',
        },
      },
    };
    expect(service.getDefendantName(payload)).toBe('MegaCorp Ltd');
  });

  it('should handle missing forenames or surname gracefully', () => {
    if (!service) {
      throw new Error('Service is not properly initialised');
      return;
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const payload: any = {
      account: {
        defendant_type: FINES_MAC_DEFENDANT_TYPES_KEYS.adultOrYouthOnly,
        defendant: {
          forenames: undefined,
          surname: null,
          company_name: 'Fallback Ltd',
        },
      },
    };
    expect(service.getDefendantName(payload)).toBe('undefined null');
  });

  it('should handle missing company_name gracefully', () => {
    if (!service) {
      throw new Error('Service is not properly initialised');
      return;
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const payload: any = {
      account: {
        defendant_type: FINES_MAC_DEFENDANT_TYPES_KEYS.company,
        defendant: {
          forenames: 'N/A',
          surname: 'N/A',
          company_name: undefined,
        },
      },
    };
    expect(service.getDefendantName(payload)).toBe('undefined');
  });

  it.each([
    { payByBacs: true, expectedPayByBacs: true, expectedPayoutHold: false },
    { payByBacs: false, expectedPayByBacs: false, expectedPayoutHold: true },
    { payByBacs: null, expectedPayByBacs: false, expectedPayoutHold: true },
  ])(
    'applies the R1A-1-3 payout-hold rule when BACS is $payByBacs',
    ({ payByBacs, expectedPayByBacs, expectedPayoutHold }) => {
      if (!finesMacState || !service) {
        throw new Error('Required mock states are not properly initialised');
      }

      finesMacState.offenceDetails = structuredClone([FINES_MAC_PAYLOAD_OFFENCE_DETAILS_MINOR_CREDITOR_STATE]);
      finesMacState.offenceDetails[0].childFormData![0].formData.fm_offence_details_minor_creditor_pay_by_bacs =
        payByBacs;

      TestBed.inject(GlobalStore).setFeatureFlags({ [RELEASE_1A_1_3_FEATURE_FLAG]: true });

      const result = service.buildAddAccountPayload(finesMacState);
      const minorCreditor = result.account.offences?.[0].impositions?.[0].minor_creditor;

      expect(minorCreditor?.pay_by_bacs).toBe(expectedPayByBacs);
      expect(minorCreditor?.payout_hold).toBe(expectedPayoutHold);
    },
  );
});

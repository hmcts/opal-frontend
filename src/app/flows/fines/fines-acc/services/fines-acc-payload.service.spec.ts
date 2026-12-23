import type { Mock } from 'vitest';
import { FinesAccPayloadService } from './fines-acc-payload.service';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { RELEASE_1A_1_2_FEATURE_FLAG } from '../../constants/release-feature-flags.constant';
import { FinesAccountStore } from '../stores/fines-acc.store';
import { IFinesAccAddNoteForm } from '../fines-acc-note-add/interfaces/fines-acc-note-add-form.interface';
import { FINES_ACC_ADD_NOTE_FORM_MOCK } from '../fines-acc-note-add/mocks/fines-acc-add-note-form.mock';
import { IOpalFinesAccountDefendantDetailsHeader } from '../fines-acc-defendant-details/interfaces/fines-acc-defendant-details-header.interface';
import { IFinesAccountState } from '../interfaces/fines-acc-state-interface';
import { FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK } from '../fines-acc-defendant-details/mocks/fines-acc-defendant-details-header.mock';
import { OPAL_USER_STATE_MOCK } from '@hmcts/opal-frontend-common/services/opal-user-service/mocks';
import { TestBed } from '@angular/core/testing';
import { IOpalFinesAccountDefendantAccountParty } from '../../services/opal-fines-service/interfaces/opal-fines-account-defendant-account-party.interface';
import { OPAL_FINES_ACCOUNT_DEFENDANT_ACCOUNT_PARTY_MOCK } from '../../services/opal-fines-service/mocks/opal-fines-account-defendant-account-party.mock';
import { OPAL_FINES_ACCOUNT_DEFENDANT_AT_A_GLANCE_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-account-defendant-at-a-glance.mock';
import { IFinesAccAddCommentsFormState } from '../fines-acc-comments-add/interfaces/fines-acc-comments-add-form-state.interface';
import { IFinesAccEnfOverrideAddChangeFormState } from '../fines-acc-enf-override-add-change/interfaces/fines-acc-enf-override-add-change-form-state.interface';
import { IFinesAccEnfCourtChangeFormState } from '../fines-acc-enf-court-change/interfaces/fines-acc-enf-court-change-form-state.interface';
import { FINES_MAC_MAP_TRANSFORM_ITEMS_CONFIG } from '../../fines-mac/services/fines-mac-payload/constants/fines-mac-map-transform-items-config.constant';
import { MOCK_EMPTY_FINES_ACC_PARTY_ADD_AMEND_CONVERT_FORM_DATA } from '../fines-acc-party-add-amend-convert/mocks/fines-acc-party-add-amend-convert-form-empty.mock';
import { FINES_ACC_MINOR_CREDITOR_DETAILS_HEADER_MOCK } from '../fines-acc-minor-creditor-details/mocks/fines-acc-minor-creditor-details-header.mock';
import { IOpalFinesAccountMinorCreditorDetailsHeader } from '../fines-acc-minor-creditor-details/interfaces/fines-acc-minor-creditor-details-header.interface';
import { FINES_ACC_PAYLOAD_ENFORCEMENT_ACTION_ADD_FIELDS_MOCK } from './utils/mocks/fines-acc-payload-enforcement-action-add-fields.mock';
import { FINES_ACC_PAYLOAD_ENFORCEMENT_ACTION_ADD_LUMP_SUM_PLUS_INSTALMENTS_FORM_STATE_MOCK } from './utils/mocks/fines-acc-payload-enforcement-action-add-lump-sum-plus-instalments-form-state.mock';
import { FINES_ACC_PAYLOAD_ENFORCEMENT_ACTION_ADD_RESULT_MOCK } from './utils/mocks/fines-acc-payload-enforcement-action-add-result.mock';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { OPAL_FINES_ACCOUNT_MINOR_CREDITOR_CREDITOR_MOCK } from '../../services/opal-fines-service/mocks/opal-fines-account-minor-creditor-creditor.mock';
import { MOCK_FINES_ACC_MINOR_CREDITOR_ADD_AMEND_CONVERT_COMPANY_FORM } from '../fines-acc-minor-creditor-add-amend-convert/mocks/fines-acc-minor-creditor-add-amend-convert-company-form.mock';
import { MOCK_FINES_ACC_MINOR_CREDITOR_ADD_AMEND_CONVERT_INDIVIDUAL_FORM } from '../fines-acc-minor-creditor-add-amend-convert/mocks/fines-acc-minor-creditor-add-amend-convert-individual-form.mock';
import { OPAL_FINES_ACCOUNT_MINOR_CREDITOR_CREDITOR_INDIVIDUAL_MOCK } from '../../services/opal-fines-service/mocks/opal-fines-account-minor-creditor-creditor-individual.mock';
import { FINES_ACC_DEFENDANT_DETAILS_HISTORY_AND_NOTES_FILTER_ALL_FORM_MOCK } from '../fines-acc-defendant-details/fines-acc-defendant-details-history-and-notes-tab/mocks/fines-acc-defendant-details-history-and-notes-filter-all-form.mock';
import { FINES_ACC_DEFENDANT_DETAILS_HISTORY_AND_NOTES_FILTER_EMPTY_FORM_MOCK } from '../fines-acc-defendant-details/fines-acc-defendant-details-history-and-notes-tab/mocks/fines-acc-defendant-details-history-and-notes-filter-empty-form.mock';
import { FINES_ACC_DEFENDANT_DETAILS_HISTORY_AND_NOTES_FILTER_PAYLOAD_MOCK } from '../fines-acc-defendant-details/fines-acc-defendant-details-history-and-notes-tab/mocks/fines-acc-defendant-details-history-and-notes-filter-payload.mock';
import { FINES_ACC_DEFENDANT_DETAILS_HISTORY_AND_NOTES_FILTER_RAW_PAYLOAD_MOCK } from '../fines-acc-defendant-details/fines-acc-defendant-details-history-and-notes-tab/mocks/fines-acc-defendant-details-history-and-notes-filter-raw-payload.mock';
import { FINES_ACC_BUILD_TRANSFORM_ITEMS_CONFIG } from './constants/fines-acc-transform-items-config.constant';
import { FINES_ACC_MAJOR_CREDITOR_DETAILS_HEADER_MOCK } from '../fines-acc-major-creditor-details/mocks/fines-acc-major-creditor-details-header.mock';
import { FINES_ACC_MINOR_CREDITOR_DETAILS_HISTORY_AND_NOTES_FILTER_ALL_FORM_MOCK } from '../fines-acc-minor-creditor-details/fines-acc-minor-creditor-details-history-and-notes-tab/mocks/fines-acc-minor-creditor-details-history-and-notes-filter-all-form.mock';
import { FINES_ACC_MINOR_CREDITOR_DETAILS_HISTORY_AND_NOTES_FILTER_EMPTY_FORM_MOCK } from '../fines-acc-minor-creditor-details/fines-acc-minor-creditor-details-history-and-notes-tab/mocks/fines-acc-minor-creditor-details-history-and-notes-filter-empty-form.mock';
import { OPAL_FINES_MINOR_CREDITOR_ACCOUNT_HISTORY_PARAMS_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-minor-creditor-account-history-params.mock';
import { FINES_ACC_MINOR_CREDITOR_HISTORY_AND_NOTES_DETAILS_TRANSFORMATION_CONFIG } from './constants/fines-acc-minor-creditor-history-and-notes-details-transformation-config.constant';
import { FINES_ACC_MAJOR_CREDITOR_HISTORY_AND_NOTES_DETAILS_TRANSFORMATION_CONFIG } from './constants/fines-acc-major-creditor-history-and-notes-details-transformation-config.constant';
import { FINES_ACC_MAJOR_CREDITOR_DETAILS_HISTORY_AND_NOTES_FILTER_FORM_MOCK } from '../fines-acc-major-creditor-details/fines-acc-major-creditor-details-history-and-notes-tab/mocks/fines-acc-major-creditor-details-history-and-notes-filter-form.mock';
import { FINES_ACC_MAJOR_CREDITOR_DETAILS_HISTORY_AND_NOTES_FILTER_EMPTY_FORM_MOCK } from '../fines-acc-major-creditor-details/fines-acc-major-creditor-details-history-and-notes-tab/mocks/fines-acc-major-creditor-details-history-and-notes-filter-empty-form.mock';
import { FINES_ACC_MAJOR_CREDITOR_DETAILS_HISTORY_AND_NOTES_FILTER_PAYLOAD_MOCK } from '../fines-acc-major-creditor-details/fines-acc-major-creditor-details-history-and-notes-tab/mocks/fines-acc-major-creditor-details-history-and-notes-filter-payload.mock';
import { OPAL_FINES_NOTE_RECORD_TYPES } from '@services/fines/opal-fines-service/constants/opal-fines-note-record-types.constant';

const getExpectedBusinessUnitUserId = (businessUnitId: string): string | null => {
  return (
    OPAL_USER_STATE_MOCK.business_unit_users.find(
      (businessUnitUser) => businessUnitUser.business_unit_id === Number(businessUnitId),
    )?.business_unit_user_id ?? null
  );
};

describe('FinesAccPayloadService', () => {
  let service: FinesAccPayloadService;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let mockGlobalStore: any;
  let mockFinesAccountStore: {
    version: Mock;
    base_version: Mock;
    party_type: Mock;
    account_id: Mock;
  };

  beforeEach(() => {
    mockGlobalStore = {
      userState: vi.fn().mockName('GlobalStore.userState'),
      featureFlags: vi.fn().mockReturnValue({ [RELEASE_1A_1_2_FEATURE_FLAG]: true }),
    };

    const mockStore = {
      version: vi.fn().mockReturnValue(1),
      base_version: vi.fn().mockReturnValue(1),
      party_type: vi.fn().mockReturnValue('PERSON'),
      account_id: vi.fn().mockReturnValue(77),
    };
    mockGlobalStore.userState.mockReturnValue(OPAL_USER_STATE_MOCK);

    TestBed.configureTestingModule({
      providers: [
        FinesAccPayloadService,
        { provide: GlobalStore, useValue: mockGlobalStore },
        { provide: FinesAccountStore, useValue: mockStore },
      ],
    });
    service = TestBed.inject(FinesAccPayloadService);
    mockFinesAccountStore = TestBed.inject(FinesAccountStore) as unknown as typeof mockFinesAccountStore;
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('buildAddNotePayload', () => {
    it('should build correct payload with form data', () => {
      // Setup mocks
      mockFinesAccountStore.base_version.mockReturnValue(5);
      mockFinesAccountStore.party_type.mockReturnValue('PERSON');
      mockFinesAccountStore.account_id.mockReturnValue(77);

      const testForm: IFinesAccAddNoteForm = {
        formData: {
          facc_add_notes: 'Test note content',
        },
        nestedFlow: false,
      };

      const result = service.buildAddNotePayload(testForm);

      expect(result).toEqual({
        activity_note: {
          record_type: OPAL_FINES_NOTE_RECORD_TYPES.defendantAccounts,
          record_id: 77,
          note_type: 'AA',
          note_text: 'Test note content',
        },
      });
    });

    it('should call store methods to get party data', () => {
      // Setup mocks
      mockFinesAccountStore.base_version.mockReturnValue(1);
      mockFinesAccountStore.party_type.mockReturnValue('COMPANY');
      mockFinesAccountStore.account_id.mockReturnValue(88);

      const testForm: IFinesAccAddNoteForm = FINES_ACC_ADD_NOTE_FORM_MOCK;

      service.buildAddNotePayload(testForm);

      expect(mockFinesAccountStore.account_id).toHaveBeenCalled();
    });

    it('should use the note text from form data', () => {
      // Setup mocks
      mockFinesAccountStore.base_version.mockReturnValue(3);
      mockFinesAccountStore.party_type.mockReturnValue('PERSON');
      mockFinesAccountStore.account_id.mockReturnValue(99);

      const result = service.buildAddNotePayload(FINES_ACC_ADD_NOTE_FORM_MOCK);

      expect(result.activity_note.note_text).toBe(FINES_ACC_ADD_NOTE_FORM_MOCK.formData.facc_add_notes as string);
      expect(result.activity_note.note_type).toBe('AA');
      expect(result.activity_note.record_id).toBe(99);
    });

    it('should build a minor creditor note payload when minor creditor record type is supplied', () => {
      mockFinesAccountStore.account_id.mockReturnValue(99000000000800);

      const result = service.buildAddNotePayload(
        FINES_ACC_ADD_NOTE_FORM_MOCK,
        OPAL_FINES_NOTE_RECORD_TYPES.minorCreditorAccounts,
      );

      expect(result.activity_note.record_type).toBe('creditor_accounts');
      expect(result.activity_note.record_id).toBe(99000000000800);
      expect(result.activity_note.note_text).toBe(FINES_ACC_ADD_NOTE_FORM_MOCK.formData.facc_add_notes as string);
      expect(result.activity_note.note_type).toBe('AA');
    });

    it('should handle null note text from form', () => {
      // Setup mocks
      mockFinesAccountStore.base_version.mockReturnValue(2);
      mockFinesAccountStore.party_type.mockReturnValue('PERSON');
      mockFinesAccountStore.account_id.mockReturnValue(111);

      const testForm: IFinesAccAddNoteForm = {
        formData: {
          facc_add_notes: null,
        },
        nestedFlow: false,
      };

      const result = service.buildAddNotePayload(testForm);

      expect(result.activity_note.note_text).toBeNull();
      expect(result.activity_note.note_type).toBe('AA');
      expect(result.activity_note.record_id).toBe(111);
    });
  });

  describe('buildHistoryFilterPayload', () => {
    it('should build history filter query params from form values', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      vi.spyOn<any, any>(service['transformationService'], 'transformObjectValues').mockImplementation(
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (payload: any, config: any) => {
          expect(payload).toEqual(FINES_ACC_DEFENDANT_DETAILS_HISTORY_AND_NOTES_FILTER_RAW_PAYLOAD_MOCK);
          expect(config).toEqual(FINES_ACC_BUILD_TRANSFORM_ITEMS_CONFIG);
          return FINES_ACC_DEFENDANT_DETAILS_HISTORY_AND_NOTES_FILTER_PAYLOAD_MOCK;
        },
      );

      const result = service.buildHistoryFilterPayload(
        FINES_ACC_DEFENDANT_DETAILS_HISTORY_AND_NOTES_FILTER_ALL_FORM_MOCK,
      );

      expect(service['transformationService'].transformObjectValues).toHaveBeenCalledOnce();
      expect(result).toEqual(FINES_ACC_DEFENDANT_DETAILS_HISTORY_AND_NOTES_FILTER_PAYLOAD_MOCK);
    });

    it('should omit empty history filter params', () => {
      const result = service.buildHistoryFilterPayload(
        FINES_ACC_DEFENDANT_DETAILS_HISTORY_AND_NOTES_FILTER_EMPTY_FORM_MOCK,
      );

      expect(result).toEqual({});
    });
  });

  describe('buildMinorCreditorHistoryFilterPayload', () => {
    it('should build minor creditor history filter query params from form values', () => {
      const result = service.buildMinorCreditorHistoryFilterPayload(
        FINES_ACC_MINOR_CREDITOR_DETAILS_HISTORY_AND_NOTES_FILTER_ALL_FORM_MOCK,
      );

      expect(result).toEqual(OPAL_FINES_MINOR_CREDITOR_ACCOUNT_HISTORY_PARAMS_MOCK);
    });

    it('should omit empty minor creditor history filter params', () => {
      const result = service.buildMinorCreditorHistoryFilterPayload(
        FINES_ACC_MINOR_CREDITOR_DETAILS_HISTORY_AND_NOTES_FILTER_EMPTY_FORM_MOCK,
      );

      expect(result).toEqual({});
    });
  });

  describe('buildMajorCreditorHistoryFilterPayload', () => {
    it('should build major creditor history filter query params from form values', () => {
      const result = service.buildMajorCreditorHistoryFilterPayload(
        FINES_ACC_MAJOR_CREDITOR_DETAILS_HISTORY_AND_NOTES_FILTER_FORM_MOCK,
      );

      expect(result).toEqual(FINES_ACC_MAJOR_CREDITOR_DETAILS_HISTORY_AND_NOTES_FILTER_PAYLOAD_MOCK);
    });

    it('should omit empty major creditor history filter params', () => {
      const result = service.buildMajorCreditorHistoryFilterPayload(
        FINES_ACC_MAJOR_CREDITOR_DETAILS_HISTORY_AND_NOTES_FILTER_EMPTY_FORM_MOCK,
      );

      expect(result).toEqual({});
    });
  });

  describe('transformHistoryAndNotesDetails', () => {
    it('should transform raw history details through the history and notes util', () => {
      const result = service.transformHistoryAndNotesDetails({
        type: 'Note',
        details: {
          noteText: 'System generated note',
        },
      });

      expect(result).toEqual({
        line1: [{ fragments: [{ text: 'System generated note', bold: false, hyphen: false }] }],
        line2: null,
      });
    });

    it('should transform a list of raw history items with structured details', () => {
      const result = service.transformHistoryAndNotesItems([
        {
          id: 1,
          type: 'Note',
          details: {
            noteText: 'Structured note',
          },
        },
      ]);

      expect(result[0]['details']).toEqual({
        line1: [{ fragments: [{ text: 'Structured note', bold: false, hyphen: false }] }],
        line2: null,
      });
    });

    it('should transform raw history details with a supplied transformation config', () => {
      const result = service.transformHistoryAndNotesDetails(
        {
          type: 'Notes',
          details: {
            note_text: 'Minor creditor note',
          },
        },
        FINES_ACC_MINOR_CREDITOR_HISTORY_AND_NOTES_DETAILS_TRANSFORMATION_CONFIG,
      );

      expect(result).toEqual({
        line1: [{ fragments: [{ text: 'Minor creditor note', bold: false, hyphen: false }] }],
        line2: null,
      });
    });

    it('should transform raw history items with a supplied transformation config', () => {
      const result = service.transformHistoryAndNotesItems(
        [
          {
            id: 1,
            type: 'Transactions',
            details: {
              transaction_description: 'Payment issued',
              payment_reference: 'REF123',
            },
          },
        ],
        FINES_ACC_MINOR_CREDITOR_HISTORY_AND_NOTES_DETAILS_TRANSFORMATION_CONFIG,
      );

      expect(result[0]['details']).toEqual({
        line1: [
          { fragments: [{ text: 'Payment issued', bold: false, hyphen: false }] },
          {
            fragments: [
              { text: 'Reference:', bold: false, hyphen: false },
              { text: 'REF123', bold: false, hyphen: false },
            ],
          },
        ],
        line2: null,
      });
    });

    it('should transform major creditor financial history items with the major creditor configuration', () => {
      const result = service.transformHistoryAndNotesItems(
        [
          {
            id: 1,
            type: 'Financial',
            details: {
              transactionType: { transactionType: 'BACS' },
              paymentReference: 'MJH0000004',
            },
          },
        ],
        FINES_ACC_MAJOR_CREDITOR_HISTORY_AND_NOTES_DETAILS_TRANSFORMATION_CONFIG,
      );

      expect(result[0]['details']).toEqual({
        line1: [
          { fragments: [{ text: 'BACS payment', bold: false, hyphen: false }] },
          {
            fragments: [
              { text: 'Payment reference:', bold: false, hyphen: false },
              { text: 'MJH0000004', bold: false, hyphen: false },
            ],
          },
        ],
        line2: null,
      });
    });
  });

  it('should transform defendant account header for store for an individual transferred in account', () => {
    const header: IOpalFinesAccountDefendantDetailsHeader = structuredClone(FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK);
    header.party_details.organisation_flag = false;
    header.originator_type = 'TFO';
    const account_id = 77;

    const result: IFinesAccountState = service.transformDefendantAccountHeaderForStore(account_id, header);

    expect(result).toEqual({
      account_number: header.account_number,
      account_id: account_id,
      pg_party_id: header.parent_guardian_party_id,
      party_id: header.defendant_account_party_id,
      party_type: header.debtor_type,
      party_name:
        header.party_details.individual_details?.title +
        ' ' +
        header.party_details.individual_details?.forenames +
        ' ' +
        header.party_details.individual_details?.surname?.toUpperCase(),
      base_version: header.version,
      business_unit_id: header.business_unit_summary.business_unit_id,
      business_unit_user_id: getExpectedBusinessUnitUserId(header.business_unit_summary.business_unit_id),
      welsh_speaking: header.business_unit_summary.welsh_speaking,
      originator_type: header.originator_type,
    });

    expect(mockGlobalStore.userState).toHaveBeenCalled();
  });

  it('should transform defendant account header for store for a company', () => {
    const header: IOpalFinesAccountDefendantDetailsHeader = structuredClone(FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK);
    header.party_details.organisation_flag = true;
    const account_id = 77;

    const result: IFinesAccountState = service.transformDefendantAccountHeaderForStore(account_id, header);

    expect(result).toEqual({
      account_number: header.account_number,
      account_id: account_id,
      pg_party_id: header.parent_guardian_party_id,
      party_id: header.defendant_account_party_id,
      party_type: header.debtor_type,
      party_name: header.party_details.organisation_details?.organisation_name ?? '',
      base_version: header.version,
      business_unit_id: header.business_unit_summary.business_unit_id,
      business_unit_user_id: getExpectedBusinessUnitUserId(header.business_unit_summary.business_unit_id),
      welsh_speaking: header.business_unit_summary.welsh_speaking,
      originator_type: header.originator_type,
    });

    expect(mockGlobalStore.userState).toHaveBeenCalled();
  });

  it('should return an empty party name when organisation details are missing', () => {
    const header: IOpalFinesAccountDefendantDetailsHeader = structuredClone(FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK);
    header.party_details.organisation_flag = true;
    header.party_details.organisation_details = null;

    const result = service.transformDefendantAccountHeaderForStore(77, header);

    expect(result.party_name).toBe('');
  });

  it('should set a null business unit user ID when the user has no matching business unit', () => {
    const header: IOpalFinesAccountDefendantDetailsHeader = structuredClone(FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK);
    header.business_unit_summary.business_unit_id = String(Number.MAX_SAFE_INTEGER);

    const result = service.transformDefendantAccountHeaderForStore(77, header);

    expect(result.business_unit_user_id).toBeNull();
  });

  it('should handle missing surname gracefully in defendant account header', () => {
    const header: IOpalFinesAccountDefendantDetailsHeader = structuredClone(FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK);
    header.party_details.organisation_flag = false;
    if (header.party_details.individual_details) {
      header.party_details.individual_details.surname = '';
    }
    const account_id = 77;

    const result = service.transformDefendantAccountHeaderForStore(account_id, header);

    expect(result.party_name).toBe(
      [header.party_details.individual_details?.title, header.party_details.individual_details?.forenames]
        .filter(Boolean)
        .join(' '),
    );
    expect(result.base_version).toBe(header.version);
    expect(result.business_unit_user_id).toBe(
      getExpectedBusinessUnitUserId(header.business_unit_summary.business_unit_id),
    );
  });

  it('should transform minor creditor account header for store for a minor creditor (organisation)', () => {
    const header: IOpalFinesAccountMinorCreditorDetailsHeader = structuredClone(
      FINES_ACC_MINOR_CREDITOR_DETAILS_HEADER_MOCK,
    );
    const account_id = 77;

    const result: IFinesAccountState = service.transformMinorCreditorAccountHeaderForStore(account_id, header);

    expect(result).toEqual({
      account_number: header.creditor.account_number,
      account_id: account_id,
      pg_party_id: null,
      party_id: header.party.party_id,
      party_type: header.creditor.account_type.display_name,
      party_name: header.party.organisation_details?.organisation_name ?? null,
      base_version: header.version,
      business_unit_id: header.business_unit.business_unit_id,
      business_unit_user_id: getExpectedBusinessUnitUserId(header.business_unit.business_unit_id),
      welsh_speaking: header.business_unit.welsh_speaking,
      originator_type: null,
    });

    expect(mockGlobalStore.userState).toHaveBeenCalled();
  });

  it('should transform major creditor account header for store', () => {
    const header = structuredClone(FINES_ACC_MAJOR_CREDITOR_DETAILS_HEADER_MOCK);
    const account_id = header.major_creditor.creditor_account_id;

    const result: IFinesAccountState = service.transformMajorCreditorAccountHeaderForStore(account_id, header);

    expect(result).toEqual({
      account_number: header.major_creditor.account_number,
      account_id,
      pg_party_id: null,
      party_id: header.major_creditor.creditor_account_id.toString(),
      party_type: 'Major Creditor',
      party_name: header.major_creditor.name,
      base_version: header.version,
      business_unit_id: header.business_unit_details.business_unit_id,
      business_unit_user_id: getExpectedBusinessUnitUserId(header.business_unit_details.business_unit_id),
      welsh_speaking: header.business_unit_details.welsh_speaking,
      originator_type: null,
    });

    expect(mockGlobalStore.userState).toHaveBeenCalled();
  });

  it('should map the Central Fund display name to the account store', () => {
    const header = structuredClone(FINES_ACC_MAJOR_CREDITOR_DETAILS_HEADER_MOCK);
    header.major_creditor.account_reference = {
      creditor_account_type: 'CF',
      creditor_account_display_name: 'Central Fund',
    };

    const result = service.transformMajorCreditorAccountHeaderForStore(
      header.major_creditor.creditor_account_id,
      header,
    );

    expect(result.party_type).toBe('Central Fund');
  });

  it.each(['MJ', 'CF'])('should store a null party type when the %s display name is omitted', (accountType) => {
    const header = structuredClone(FINES_ACC_MAJOR_CREDITOR_DETAILS_HEADER_MOCK);
    header.major_creditor.account_reference = { creditor_account_type: accountType };

    const result = service.transformMajorCreditorAccountHeaderForStore(
      header.major_creditor.creditor_account_id,
      header,
    );

    expect(result.party_type).toBeNull();
  });

  it('should transform account header for store for a minor creditor (individual)', () => {
    const header: IOpalFinesAccountMinorCreditorDetailsHeader = structuredClone(
      FINES_ACC_MINOR_CREDITOR_DETAILS_HEADER_MOCK,
    );
    const account_id = 77;
    header.party.organisation_flag = false;
    header.party.individual_details = {
      title: 'Mr',
      forenames: 'John',
      surname: 'Doe',
    };
    delete header.party.organisation_details;

    const result: IFinesAccountState = service.transformMinorCreditorAccountHeaderForStore(account_id, header);

    expect(result).toEqual({
      account_number: header.creditor.account_number,
      account_id: account_id,
      pg_party_id: null,
      party_id: header.party.party_id,
      party_type: header.creditor.account_type.display_name,
      party_name:
        header.party.individual_details?.title +
        ' ' +
        header.party.individual_details?.forenames +
        ' ' +
        header.party.individual_details?.surname?.toUpperCase(),
      base_version: header.version,
      business_unit_id: header.business_unit.business_unit_id,
      business_unit_user_id: getExpectedBusinessUnitUserId(header.business_unit.business_unit_id),
      welsh_speaking: header.business_unit.welsh_speaking,
      originator_type: null,
    });

    expect(mockGlobalStore.userState).toHaveBeenCalled();
  });

  it('should return empty party_name when organisation details are missing for minor creditor organisation', () => {
    const header: IOpalFinesAccountMinorCreditorDetailsHeader = structuredClone(
      FINES_ACC_MINOR_CREDITOR_DETAILS_HEADER_MOCK,
    );
    const account_id = 77;
    header.party.organisation_flag = true;
    delete header.party.organisation_details;

    const result = service.transformMinorCreditorAccountHeaderForStore(account_id, header);

    expect(result.party_name).toBe('');
    expect(result.account_number).toBe(header.creditor.account_number);
    expect(result.account_id).toBe(account_id);
    expect(result.base_version).toBe(header.version);
  });

  it('should build minor creditor individual party_name without surname when surname is empty', () => {
    const header: IOpalFinesAccountMinorCreditorDetailsHeader = structuredClone(
      FINES_ACC_MINOR_CREDITOR_DETAILS_HEADER_MOCK,
    );
    const account_id = 77;
    header.party.organisation_flag = false;
    header.party.individual_details = {
      title: 'Ms',
      forenames: 'Jane',
      surname: '',
    };
    delete header.party.organisation_details;

    const result = service.transformMinorCreditorAccountHeaderForStore(account_id, header);

    expect(result.party_name).toBe('Ms Jane');
    expect(result.party_type).toBe('Minor Creditor');
    expect(result.party_id).toBe(header.party.party_id);
  });

  describe('transformDefendantDataToDebtorForm', () => {
    it('should transform complete defendant data to debtor form', () => {
      const mockDefendantData: IOpalFinesAccountDefendantAccountParty = structuredClone(
        OPAL_FINES_ACCOUNT_DEFENDANT_ACCOUNT_PARTY_MOCK,
      );

      const result = service.mapDebtorAccountPartyPayload(mockDefendantData, 'individual', true);

      const { defendant_account_party } = mockDefendantData;
      const { party_details, address, contact_details, vehicle_details } = defendant_account_party;
      const individualDetails = party_details.individual_details;

      expect(result.facc_party_add_amend_convert_title).toBe(individualDetails?.title || null);
      expect(result.facc_party_add_amend_convert_forenames).toBe(individualDetails?.forenames || null);
      expect(result.facc_party_add_amend_convert_surname).toBe(individualDetails?.surname || null);
      expect(result.facc_party_add_amend_convert_dob).toBe(individualDetails?.date_of_birth || null);
      expect(result.facc_party_add_amend_convert_national_insurance_number).toBe(
        individualDetails?.national_insurance_number || null,
      );
      expect(result.facc_party_add_amend_convert_address_line_1).toBe(address?.address_line_1 || null);
      expect(result.facc_party_add_amend_convert_address_line_2).toBe(address?.address_line_2 || null);
      expect(result.facc_party_add_amend_convert_address_line_3).toBe(address?.address_line_3 || null);
      expect(result.facc_party_add_amend_convert_post_code).toBe(address?.postcode || null);
      expect(result.facc_party_add_amend_convert_contact_email_address_1).toBe(
        contact_details?.primary_email_address || null,
      );
      expect(result.facc_party_add_amend_convert_contact_email_address_2).toBe(
        contact_details?.secondary_email_address || null,
      );
      expect(result.facc_party_add_amend_convert_contact_telephone_number_mobile).toBe(
        contact_details?.mobile_telephone_number || null,
      );
      expect(result.facc_party_add_amend_convert_contact_telephone_number_home).toBe(
        contact_details?.home_telephone_number || null,
      );
      expect(result.facc_party_add_amend_convert_contact_telephone_number_business).toBe(
        contact_details?.work_telephone_number || null,
      );
      expect(result.facc_party_add_amend_convert_vehicle_make).toBe(vehicle_details?.vehicle_make_and_model || null);
      expect(result.facc_party_add_amend_convert_vehicle_registration_mark).toBe(
        vehicle_details?.vehicle_registration || null,
      );
    });

    it('should handle aliases transformation', () => {
      const mockDefendantData: IOpalFinesAccountDefendantAccountParty = structuredClone(
        OPAL_FINES_ACCOUNT_DEFENDANT_ACCOUNT_PARTY_MOCK,
      );

      // Add aliases to the mock data
      if (mockDefendantData.defendant_account_party.party_details.individual_details) {
        mockDefendantData.defendant_account_party.party_details.individual_details.individual_aliases = [
          {
            alias_id: '1',
            sequence_number: 1,
            forenames: 'Johnny',
            surname: 'Smith',
          },
          {
            alias_id: '2',
            sequence_number: 2,
            forenames: 'Jon',
            surname: 'Doe',
          },
        ];
      }

      const result = service.mapDebtorAccountPartyPayload(mockDefendantData, 'individual', true);

      expect(result.facc_party_add_amend_convert_individual_aliases).toEqual([
        {
          facc_party_add_amend_convert_alias_forenames_0: 'Johnny',
          facc_party_add_amend_convert_alias_surname_0: 'Smith',
          facc_party_add_amend_convert_alias_id_0: '1',
        },
        {
          facc_party_add_amend_convert_alias_forenames_1: 'Jon',
          facc_party_add_amend_convert_alias_surname_1: 'Doe',
          facc_party_add_amend_convert_alias_id_1: '2',
        },
      ]);
      expect(result.facc_party_add_amend_convert_add_alias).toBe(true); // Should be true when aliases exist
    });

    it('should handle employer details transformation', () => {
      const mockDefendantData: IOpalFinesAccountDefendantAccountParty = structuredClone(
        OPAL_FINES_ACCOUNT_DEFENDANT_ACCOUNT_PARTY_MOCK,
      );

      // Add employer details to the mock data
      mockDefendantData.defendant_account_party.employer_details = {
        employer_name: 'Test Company Ltd',
        employer_reference: 'EMP123',
        employer_email_address: 'hr@testcompany.com',
        employer_telephone_number: '01234567890',
        employer_address: {
          address_line_1: '123 Business Park',
          address_line_2: 'Business District',
          address_line_3: 'City Center',
          address_line_4: 'County',
          address_line_5: 'Region',
          postcode: 'BU5 1NE',
        },
      };

      const result = service.mapDebtorAccountPartyPayload(mockDefendantData, 'individual', true);

      expect(result.facc_party_add_amend_convert_employer_company_name).toBe('Test Company Ltd');
      expect(result.facc_party_add_amend_convert_employer_reference).toBe('EMP123');
      expect(result.facc_party_add_amend_convert_employer_email_address).toBe('hr@testcompany.com');
      expect(result.facc_party_add_amend_convert_employer_telephone_number).toBe('01234567890');
      expect(result.facc_party_add_amend_convert_employer_address_line_1).toBe('123 Business Park');
      expect(result.facc_party_add_amend_convert_employer_address_line_2).toBe('Business District');
      expect(result.facc_party_add_amend_convert_employer_address_line_3).toBe('City Center');
      expect(result.facc_party_add_amend_convert_employer_address_line_4).toBe('County');
      expect(result.facc_party_add_amend_convert_employer_address_line_5).toBe('Region');
      expect(result.facc_party_add_amend_convert_employer_post_code).toBe('BU5 1NE');
    });

    it('should transform defendant payload using the transformation service', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      vi.spyOn<any, any>(service['transformationService'], 'transformObjectValues').mockImplementation(
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (...args: any[]) => args[0],
      );
      const inputPayload = {
        date_of_birth: '2000-09-09',
      };

      const result = service.transformPayload(inputPayload, FINES_MAC_MAP_TRANSFORM_ITEMS_CONFIG);

      expect(service['transformationService'].transformObjectValues).toHaveBeenCalledWith(
        inputPayload,
        FINES_MAC_MAP_TRANSFORM_ITEMS_CONFIG,
      );
      expect(result).toEqual(inputPayload);
    });

    it('should handle language preferences transformation', () => {
      const mockDefendantData: IOpalFinesAccountDefendantAccountParty = structuredClone(
        OPAL_FINES_ACCOUNT_DEFENDANT_ACCOUNT_PARTY_MOCK,
      );

      // Add language preferences to the mock data
      mockDefendantData.defendant_account_party.language_preferences = {
        document_language_preference: {
          language_code: 'CY',
          language_display_name: 'Welsh and English',
        },
        hearing_language_preference: {
          language_code: 'EN',
          language_display_name: 'English only',
        },
      };

      const result = service.mapDebtorAccountPartyPayload(mockDefendantData, 'individual', true);

      expect(result.facc_party_add_amend_convert_language_preferences_document_language).toBe('CY');
      expect(result.facc_party_add_amend_convert_language_preferences_hearing_language).toBe('EN');
    });

    it('should handle null and undefined values gracefully', () => {
      const mockDefendantData: IOpalFinesAccountDefendantAccountParty = structuredClone(
        OPAL_FINES_ACCOUNT_DEFENDANT_ACCOUNT_PARTY_MOCK,
      );

      // Set all optional fields to null
      mockDefendantData.defendant_account_party.party_details.individual_details = null;
      mockDefendantData.defendant_account_party.address = {
        address_line_1: '',
        address_line_2: null,
        address_line_3: null,
        address_line_4: null,
        address_line_5: null,
        postcode: '',
      };
      mockDefendantData.defendant_account_party.contact_details = {
        primary_email_address: null,
        secondary_email_address: null,
        mobile_telephone_number: null,
        home_telephone_number: null,
        work_telephone_number: null,
      };
      mockDefendantData.defendant_account_party.vehicle_details = null;
      mockDefendantData.defendant_account_party.employer_details = null;
      mockDefendantData.defendant_account_party.language_preferences = null;

      const result = service.mapDebtorAccountPartyPayload(mockDefendantData, 'individual', true);

      expect(result.facc_party_add_amend_convert_title).toBeNull();
      expect(result.facc_party_add_amend_convert_forenames).toBeNull();
      expect(result.facc_party_add_amend_convert_surname).toBeNull();
      expect(result.facc_party_add_amend_convert_individual_aliases).toEqual([]);
      expect(result.facc_party_add_amend_convert_organisation_aliases).toEqual([]);
      expect(result.facc_party_add_amend_convert_address_line_1).toBeNull(); // Empty string becomes null due to || null
      expect(result.facc_party_add_amend_convert_address_line_2).toBeNull();
      expect(result.facc_party_add_amend_convert_post_code).toBeNull(); // Empty string becomes null due to || null
      expect(result.facc_party_add_amend_convert_contact_email_address_1).toBeNull();
      expect(result.facc_party_add_amend_convert_employer_company_name).toBeNull();
      expect(result.facc_party_add_amend_convert_language_preferences_document_language).toBeNull();
    });
    it('should transform at-a-glance data to comments form state', () => {
      const atAGlanceData = OPAL_FINES_ACCOUNT_DEFENDANT_AT_A_GLANCE_MOCK;

      const result: IFinesAccAddCommentsFormState = service.transformAtAGlanceDataToCommentsForm(atAGlanceData);

      expect(result).toEqual({
        facc_add_comment: atAGlanceData.comments_and_notes?.account_comment || '',
        facc_add_free_text_1: atAGlanceData.comments_and_notes?.free_text_note_1 || '',
        facc_add_free_text_2: atAGlanceData.comments_and_notes?.free_text_note_2 || '',
        facc_add_free_text_3: atAGlanceData.comments_and_notes?.free_text_note_3 || '',
      });
    });

    it('should handle null account notes gracefully', () => {
      const atAGlanceData = {
        ...OPAL_FINES_ACCOUNT_DEFENDANT_AT_A_GLANCE_MOCK,
        comments_and_notes: {
          account_comment: null,
          free_text_note_1: null,
          free_text_note_2: null,
          free_text_note_3: null,
        },
      };

      const result: IFinesAccAddCommentsFormState = service.transformAtAGlanceDataToCommentsForm(atAGlanceData);

      expect(result).toEqual({
        facc_add_comment: '',
        facc_add_free_text_1: '',
        facc_add_free_text_2: '',
        facc_add_free_text_3: '',
      });
    });

    describe('buildCommentsFormPayload', () => {
      it('should transform form state to update payload correctly', () => {
        const formState: IFinesAccAddCommentsFormState = {
          facc_add_comment: 'Updated comment',
          facc_add_free_text_1: 'Updated note 1',
          facc_add_free_text_2: 'Updated note 2',
          facc_add_free_text_3: 'Updated note 3',
        };

        const result = service.buildCommentsFormPayload(formState);

        expect(result).toEqual({
          comment_and_notes: {
            account_comment: 'Updated comment',
            free_text_note_1: 'Updated note 1',
            free_text_note_2: 'Updated note 2',
            free_text_note_3: 'Updated note 3',
          },
        });
      });

      it('should handle null/empty values in form state', () => {
        const formState: IFinesAccAddCommentsFormState = {
          facc_add_comment: '',
          facc_add_free_text_1: null,
          facc_add_free_text_2: '',
          facc_add_free_text_3: null,
        };

        const result = service.buildCommentsFormPayload(formState);

        expect(result).toEqual({
          comment_and_notes: {
            account_comment: null,
            free_text_note_1: null,
            free_text_note_2: null,
            free_text_note_3: null,
          },
        });
      });

      it('should build collection order payload correctly', () => {
        const result = service.buildCollectionOrderPayload({
          formData: {
            facc_enf_collection_order_made: true,
          },
          nestedFlow: false,
        });

        expect(result).toEqual({
          collection_order: {
            collection_order_date: null,
            collection_order_flag: true,
          },
        });
      });

      it('should transform comments payload using the transformation service', () => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        vi.spyOn<any, any>(service['transformationService'], 'transformObjectValues').mockImplementation(
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (...args: any[]) => args[0],
        );
        const inputPayload = {
          date_of_birth: '2000-09-09',
        };

        const result = service.transformPayload(inputPayload, FINES_MAC_MAP_TRANSFORM_ITEMS_CONFIG);

        expect(service['transformationService'].transformObjectValues).toHaveBeenCalledWith(
          inputPayload,
          FINES_MAC_MAP_TRANSFORM_ITEMS_CONFIG,
        );
        expect(result).toEqual(inputPayload);
      });

      it('should transform collection order payload using the transformation service', () => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        vi.spyOn<any, any>(service['transformationService'], 'transformObjectValues').mockImplementation(
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (...args: any[]) => args[0],
        );
        const inputPayload = {
          date_of_birth: '2000-09-09',
        };

        const result = service.transformPayload(inputPayload, FINES_MAC_MAP_TRANSFORM_ITEMS_CONFIG);

        expect(service['transformationService'].transformObjectValues).toHaveBeenCalledWith(
          inputPayload,
          FINES_MAC_MAP_TRANSFORM_ITEMS_CONFIG,
        );
        expect(result).toEqual(inputPayload);
      });
    });

    describe('buildEnforcementOverrideFormPayload', () => {
      it('should transform enforcement override form state to update payload correctly', () => {
        const formState: IFinesAccEnfOverrideAddChangeFormState = {
          fenf_account_enforcement_action: 'R1',
          fenf_account_enforcement_enforcer: 'E1',
          fenf_account_enforcement_lja: 'L1',
        };

        const result = service.buildEnforcementOverrideFormPayload(formState);

        expect(result).toEqual({
          enforcement_override: {
            enforcement_override_result: {
              enforcement_override_result_id: 'R1',
            },
            enforcer: {
              enforcer_id: 'E1',
            },
            lja: {
              lja_id: 'L1',
            },
          },
        });
      });

      it('should map empty enforcement override form values to null nested payload values', () => {
        const formState: IFinesAccEnfOverrideAddChangeFormState = {
          fenf_account_enforcement_action: null,
          fenf_account_enforcement_enforcer: '',
          fenf_account_enforcement_lja: null,
        };

        const result = service.buildEnforcementOverrideFormPayload(formState);

        expect(result).toEqual({
          enforcement_override: {
            enforcement_override_result: null,
            enforcer: null,
            lja: null,
          },
        });
      });
    });

    it('should delegate to buildAccountPartyPayload utility function', () => {
      // This test ensures the service method properly delegates to the utility
      const formState = {
        ...MOCK_EMPTY_FINES_ACC_PARTY_ADD_AMEND_CONVERT_FORM_DATA.formData,
        facc_party_add_amend_convert_title: 'Mr',
        facc_party_add_amend_convert_forenames: 'John',
        facc_party_add_amend_convert_surname: 'Doe',
        facc_party_add_amend_convert_address_line_1: '123 Main St',
      };

      const result = service.buildAccountPartyPayload(formState, 'individual', true, 'party123');

      // Verify it returns a proper payload structure
      expect(result).toBeDefined();
      expect(result.defendant_account_party_type).toBe('Defendant');
      expect(result.is_debtor).toBe(true);
      expect(result.party_details).toBeDefined();
      expect(result.address).toBeDefined();
      expect(result.contact_details).toBeDefined();
      expect(result.language_preferences).toBeDefined();
    });

    it.each([
      { enabled: true, action: 'remove spaces from' },
      { enabled: false, action: 'preserve spaces in' },
    ])('should $action party telephone numbers for release 1A 1.2', ({ enabled }) => {
      mockGlobalStore.featureFlags.mockReturnValue({ [RELEASE_1A_1_2_FEATURE_FLAG]: enabled });
      const formState = {
        ...MOCK_EMPTY_FINES_ACC_PARTY_ADD_AMEND_CONVERT_FORM_DATA.formData,
        facc_party_add_amend_convert_contact_telephone_number_mobile: '07123 456 789',
        facc_party_add_amend_convert_contact_telephone_number_home: '01234 567 890',
        facc_party_add_amend_convert_contact_telephone_number_business: '020 1234 5678',
        facc_party_add_amend_convert_employer_company_name: 'Acme Corp',
        facc_party_add_amend_convert_employer_telephone_number: '01234 567 890',
      };

      const result = service.buildAccountPartyPayload(formState, 'individual', true, 'party123');

      expect(result.contact_details?.mobile_telephone_number).toBe(enabled ? '07123456789' : '07123 456 789');
      expect(result.contact_details?.home_telephone_number).toBe(enabled ? '01234567890' : '01234 567 890');
      expect(result.contact_details?.work_telephone_number).toBe(enabled ? '02012345678' : '020 1234 5678');
      expect(result.employer_details?.employer_telephone_number).toBe(enabled ? '01234567890' : '01234 567 890');
    });

    it('should build the wrapped add defendant account payload with only individual party details', () => {
      const formState = {
        ...MOCK_EMPTY_FINES_ACC_PARTY_ADD_AMEND_CONVERT_FORM_DATA.formData,
        facc_party_add_amend_convert_forenames: 'Jane',
        facc_party_add_amend_convert_surname: 'Doe',
        facc_party_add_amend_convert_address_line_1: '123 Main St',
      };

      const result = service.buildAddDefendantAccountPayload(formState, 'parentGuardian', false, '');
      const { defendant_account_party: defendantAccountParty } = result;

      expect(defendantAccountParty.defendant_account_party_type).toBe('Parent/Guardian');
      expect(defendantAccountParty.is_debtor).toBe(false);
      expect(defendantAccountParty.party_details.organisation_flag).toBe(false);
      expect(defendantAccountParty.party_details.individual_details?.forenames).toBe('Jane');
      expect(defendantAccountParty.party_details).not.toHaveProperty('organisation_details');
    });

    it('should build the wrapped add defendant account payload with only organisation party details', () => {
      const formState = {
        ...MOCK_EMPTY_FINES_ACC_PARTY_ADD_AMEND_CONVERT_FORM_DATA.formData,
        facc_party_add_amend_convert_organisation_name: 'Test Company Ltd',
        facc_party_add_amend_convert_address_line_1: '123 Main St',
      };

      const result = service.buildAddDefendantAccountPayload(formState, 'company', true, '');
      const { defendant_account_party: defendantAccountParty } = result;

      expect(defendantAccountParty.defendant_account_party_type).toBe('Defendant');
      expect(defendantAccountParty.is_debtor).toBe(true);
      expect(defendantAccountParty.party_details.organisation_flag).toBe(true);
      expect(defendantAccountParty.party_details.organisation_details?.organisation_name).toBe('Test Company Ltd');
      expect(defendantAccountParty.party_details).not.toHaveProperty('individual_details');
    });
  });

  describe('buildEnforcementCourtFormPayload', () => {
    it('should build the correct payload for an enforcement court change', () => {
      const formState: IFinesAccEnfCourtChangeFormState = {
        facc_enf_court: 202,
      };

      const result = service.buildEnforcementCourtFormPayload(formState);

      expect(result).toEqual({
        enforcement_court: {
          court_id: 202,
        },
      });
    });
  });

  describe('buildEnforcementOverrideFormPayload', () => {
    it('should build the correct payload when all enforcement override values are present', () => {
      const formState: IFinesAccEnfOverrideAddChangeFormState = {
        fenf_account_enforcement_action: '101',
        fenf_account_enforcement_enforcer: '202',
        fenf_account_enforcement_lja: '303',
      };

      const result = service.buildEnforcementOverrideFormPayload(formState);

      expect(result).toEqual({
        enforcement_override: {
          enforcement_override_result: {
            enforcement_override_result_id: '101',
          },
          enforcer: {
            enforcer_id: '202',
          },
          lja: {
            lja_id: '303',
          },
        },
      });
    });

    it('should return null nested values when enforcement override fields are empty', () => {
      const formState: IFinesAccEnfOverrideAddChangeFormState = {
        fenf_account_enforcement_action: null,
        fenf_account_enforcement_enforcer: null,
        fenf_account_enforcement_lja: null,
      };

      const result = service.buildEnforcementOverrideFormPayload(formState);

      expect(result).toEqual({
        enforcement_override: {
          enforcement_override_result: null,
          enforcer: null,
          lja: null,
        },
      });
    });
  });

  describe('transformPaymentTermsPayload', () => {
    it('should return form structure with nestedFlow false', () => {
      const mockPaymentTermsData = {
        payment_terms: {
          payment_terms_type: { payment_terms_type_code: 'B' },
          effective_date: '2025-01-01',
        },
      } as never;
      const mockResultData = null;

      const result = service.transformPaymentTermsPayload(mockPaymentTermsData, mockResultData);

      expect(result).toEqual(
        expect.objectContaining({
          nestedFlow: false,
          formData: expect.any(Object),
        }),
      );
    });
  });

  describe('mapMinorCreditorAccountPayload', () => {
    it('should map minor creditor creditor-tab data into amend form state', () => {
      const minorCreditorData = structuredClone(OPAL_FINES_ACCOUNT_MINOR_CREDITOR_CREDITOR_MOCK);

      const result = service.mapMinorCreditorAccountPayload(minorCreditorData);

      expect(result).toEqual(MOCK_FINES_ACC_MINOR_CREDITOR_ADD_AMEND_CONVERT_COMPANY_FORM.formData);
    });
  });

  describe('buildMinorCreditorAccountAmendPayload', () => {
    it('should build a company minor creditor amend payload with BACS details', () => {
      const currentData = structuredClone(OPAL_FINES_ACCOUNT_MINOR_CREDITOR_CREDITOR_MOCK);
      const formState = {
        ...structuredClone(MOCK_FINES_ACC_MINOR_CREDITOR_ADD_AMEND_CONVERT_COMPANY_FORM.formData),
        facc_minor_creditor_company_name: 'Updated Organisation',
        facc_minor_creditor_address_line_1: '10 New Street',
        facc_minor_creditor_address_line_2: 'Floor 2',
        facc_minor_creditor_address_line_3: 'West Wing',
        facc_minor_creditor_address_line_4: 'County',
        facc_minor_creditor_address_line_5: 'Region',
        facc_minor_creditor_post_code: 'CD34 5EF',
        facc_minor_creditor_pay_by_bacs: true,
        facc_minor_creditor_bank_account_name: 'Updated Account',
        facc_minor_creditor_bank_sort_code: '30-94 30',
        facc_minor_creditor_bank_account_number: '00733445',
        facc_minor_creditor_bank_account_reference: 'UPDATED-REF',
      };

      const result = service.buildMinorCreditorAccountAmendPayload(currentData, formState);

      expect(result).toEqual({
        party_details: {
          party_id: currentData.party_details.party_id,
          organisation_flag: true,
          organisation_details: {
            organisation_name: 'Updated Organisation',
            organisation_aliases: currentData.party_details.organisation_details?.organisation_aliases ?? null,
          },
          individual_details: null,
        },
        address: {
          ...currentData.address,
          address_line_1: '10 New Street',
          address_line_2: 'Floor 2',
          address_line_3: 'West Wing',
          address_line_4: 'County',
          address_line_5: 'Region',
          postcode: 'CD34 5EF',
        },
        payment: {
          account_name: 'Updated Account',
          sort_code: '309430',
          account_number: '00733445',
          account_reference: 'UPDATED-REF',
        },
      });
    });

    it('should preserve a separators-only sort-code change when normalization is disabled', () => {
      const currentData = structuredClone(OPAL_FINES_ACCOUNT_MINOR_CREDITOR_CREDITOR_MOCK);
      const formState = {
        ...service.mapMinorCreditorAccountPayload(currentData),
        facc_minor_creditor_bank_sort_code: '12-34 56',
      };
      mockGlobalStore.featureFlags.mockReturnValue({ [RELEASE_1A_1_2_FEATURE_FLAG]: false });

      const result = service.buildMinorCreditorAccountAmendPayload(currentData, formState);

      expect(result.payment?.sort_code).toBe('12-34 56');
    });

    it('should omit payment when only the name and sort-code formatting change', () => {
      const currentData = structuredClone(OPAL_FINES_ACCOUNT_MINOR_CREDITOR_CREDITOR_MOCK);
      const formState = {
        ...service.mapMinorCreditorAccountPayload(currentData),
        facc_minor_creditor_company_name: 'Updated Organisation',
        facc_minor_creditor_bank_sort_code: '12-34 56',
      };

      const result = service.buildMinorCreditorAccountAmendPayload(currentData, formState);

      expect(result.party_details.organisation_details?.organisation_name).toBe('Updated Organisation');
      expect(result).not.toHaveProperty('payment');
      expect(result).not.toHaveProperty('payment_hold');
    });

    it.each([
      ['facc_minor_creditor_bank_account_name', 'Changed account name', 'account_name'],
      ['facc_minor_creditor_bank_sort_code', '309430', 'sort_code'],
      ['facc_minor_creditor_bank_account_number', '98765432', 'account_number'],
      ['facc_minor_creditor_bank_account_reference', 'Changed reference', 'account_reference'],
    ] as const)('should send the complete payment group when only %s changes', (control, value, field) => {
      const currentData = structuredClone(OPAL_FINES_ACCOUNT_MINOR_CREDITOR_CREDITOR_MOCK);
      const formState = { ...service.mapMinorCreditorAccountPayload(currentData), [control]: value };

      const result = service.buildMinorCreditorAccountAmendPayload(currentData, formState);

      expect(result.payment).toEqual({
        account_name: 'Test Account',
        sort_code: '123456',
        account_number: '12345678',
        account_reference: 'REF-001',
        [field]: value,
      });
      expect(result).not.toHaveProperty('pay_by_bacs');
      expect(result).not.toHaveProperty('payment_hold');
    });

    it('should use an empty organisation name when company minor creditor amend form name is missing', () => {
      const currentData = structuredClone(OPAL_FINES_ACCOUNT_MINOR_CREDITOR_CREDITOR_MOCK);
      const formState = {
        ...structuredClone(MOCK_FINES_ACC_MINOR_CREDITOR_ADD_AMEND_CONVERT_COMPANY_FORM.formData),
        facc_minor_creditor_company_name: null,
      };

      const result = service.buildMinorCreditorAccountAmendPayload(currentData, formState);

      expect(result.party_details.organisation_details?.organisation_name).toBe('');
    });

    it('should build an individual minor creditor amend payload and preserve bank details when BACS is turned off', () => {
      const currentData = structuredClone(OPAL_FINES_ACCOUNT_MINOR_CREDITOR_CREDITOR_INDIVIDUAL_MOCK);
      currentData.payment.pay_by_bacs = true;
      currentData.party_details.individual_details = {
        date_of_birth: '1980-01-01',
        age: '45',
        national_insurance_number: 'AB123456C',
        individual_aliases: null,
        title: 'Mrs',
        forenames: 'Existing',
        surname: 'Person',
      };
      const formState = {
        ...structuredClone(MOCK_FINES_ACC_MINOR_CREDITOR_ADD_AMEND_CONVERT_INDIVIDUAL_FORM.formData),
        facc_minor_creditor_title: 'Dr',
        facc_minor_creditor_forenames: 'Jane',
        facc_minor_creditor_surname: 'DOE',
        facc_minor_creditor_address_line_1: '1 Individual Road',
        facc_minor_creditor_address_line_2: null,
        facc_minor_creditor_address_line_3: null,
        facc_minor_creditor_address_line_4: null,
        facc_minor_creditor_address_line_5: null,
        facc_minor_creditor_post_code: null,
        facc_minor_creditor_pay_by_bacs: false,
        facc_minor_creditor_bank_account_name: currentData.payment.account_name ?? null,
        facc_minor_creditor_bank_sort_code: currentData.payment.sort_code ?? null,
        facc_minor_creditor_bank_account_number: currentData.payment.account_number ?? null,
        facc_minor_creditor_bank_account_reference: currentData.payment.account_reference ?? null,
      };

      const result = service.buildMinorCreditorAccountAmendPayload(currentData, formState);

      expect(result.party_details).toEqual({
        party_id: currentData.party_details.party_id,
        organisation_flag: false,
        organisation_details: null,
        individual_details: {
          date_of_birth: '1980-01-01',
          age: '45',
          national_insurance_number: 'AB123456C',
          individual_aliases: null,
          title: 'Dr',
          forenames: 'Jane',
          surname: 'DOE',
        },
      });
      expect(result.pay_by_bacs).toEqual({ pay_by_bacs: false });
      expect(result).not.toHaveProperty('payment');
      expect(result).not.toHaveProperty('payment_hold');
    });

    it('should omit payment for an unrelated edit to a cheque account with stored bank details', () => {
      const currentData = structuredClone(OPAL_FINES_ACCOUNT_MINOR_CREDITOR_CREDITOR_INDIVIDUAL_MOCK);
      const formState = {
        ...service.mapMinorCreditorAccountPayload(currentData),
        facc_minor_creditor_forenames: 'Updated name',
      };

      const result = service.buildMinorCreditorAccountAmendPayload(currentData, formState);

      expect(result).not.toHaveProperty('payment');
      expect(result).not.toHaveProperty('pay_by_bacs');
      expect(result).not.toHaveProperty('payment_hold');
    });

    it.each([true, false])(
      'should omit both payment sections when an unchanged cheque account has saved bank details: %s',
      (hasSavedBankDetails) => {
        const currentData = structuredClone(OPAL_FINES_ACCOUNT_MINOR_CREDITOR_CREDITOR_INDIVIDUAL_MOCK);
        if (!hasSavedBankDetails) {
          currentData.payment.account_name = null;
          currentData.payment.sort_code = null;
          currentData.payment.account_number = null;
          currentData.payment.account_reference = null;
        }
        const formState = service.mapMinorCreditorAccountPayload(currentData);

        const result = service.buildMinorCreditorAccountAmendPayload(currentData, formState);

        expect(result).not.toHaveProperty('payment');
        expect(result).not.toHaveProperty('pay_by_bacs');
        expect(result).not.toHaveProperty('payment_hold');
      },
    );

    it('should send the stored bank details when BACS is enabled again', () => {
      const currentData = structuredClone(OPAL_FINES_ACCOUNT_MINOR_CREDITOR_CREDITOR_INDIVIDUAL_MOCK);
      const formState = {
        ...service.mapMinorCreditorAccountPayload(currentData),
        facc_minor_creditor_pay_by_bacs: true,
      };

      const result = service.buildMinorCreditorAccountAmendPayload(currentData, formState);

      expect(result.pay_by_bacs).toEqual({ pay_by_bacs: true });
      expect(result.payment).toEqual({
        account_name: currentData.payment.account_name,
        sort_code: '123456',
        account_number: currentData.payment.account_number,
        account_reference: currentData.payment.account_reference,
      });
    });

    it('should use individual minor creditor amend payload fallbacks when optional current and form values are missing', () => {
      const currentData = structuredClone(OPAL_FINES_ACCOUNT_MINOR_CREDITOR_CREDITOR_INDIVIDUAL_MOCK);
      currentData.party_details.individual_details = null;
      const formState = {
        ...structuredClone(MOCK_FINES_ACC_MINOR_CREDITOR_ADD_AMEND_CONVERT_INDIVIDUAL_FORM.formData),
        facc_minor_creditor_surname: null,
        facc_minor_creditor_address_line_1: null,
        facc_minor_creditor_pay_by_bacs: false,
      };

      const result = service.buildMinorCreditorAccountAmendPayload(currentData, formState);

      expect(result.party_details.individual_details).toEqual({
        date_of_birth: null,
        age: null,
        national_insurance_number: null,
        individual_aliases: null,
        title: formState.facc_minor_creditor_title,
        forenames: formState.facc_minor_creditor_forenames,
        surname: '',
      });
      expect(result.address.address_line_1).toBe('');
    });
  });

  describe('buildPaymentTermsAmendPayload', () => {
    it('should build and return payment terms amend payload', () => {
      const mockFormData = {
        facc_payment_terms_payment_terms: 'payInFull',
        facc_payment_terms_pay_by_date: '2025-01-01',
      } as never;

      vi.spyOn(service, 'transformPayload').mockImplementation((payload) => payload);

      const result = service.buildPaymentTermsAmendPayload(mockFormData);

      expect(service.transformPayload).toHaveBeenCalled();
      expect(result).toBeDefined();
      expect(result).toEqual(
        expect.objectContaining({
          payment_terms: expect.any(Object),
        }),
      );
    });

    it('preserves null posted user details in the final amendment payload', () => {
      const result = service.buildPaymentTermsAmendPayload({
        facc_payment_terms_payment_terms: 'payInFull',
        facc_payment_terms_pay_by_date: '2025-01-01',
      } as never);

      expect(result.payment_terms.posted_details).toEqual(
        expect.objectContaining({
          posted_by: null,
          posted_by_name: null,
        }),
      );
    });
  });

  describe('buildEnforcementActionAddPayload', () => {
    it.each([true, false, undefined])('uses the release-1b-1-1 flag value %s for payload names', (enabled) => {
      mockGlobalStore.featureFlags.mockReturnValue(enabled === undefined ? {} : { 'release-1b-1-1': enabled });
      const fields = structuredClone(FINES_ACC_PAYLOAD_ENFORCEMENT_ACTION_ADD_FIELDS_MOCK);
      fields[0].parameterName = 'basisofcommittal';
      fields[1].parameterName = 'hearingdate';
      const payload = service.buildEnforcementActionAddPayload(
        FINES_ACC_PAYLOAD_ENFORCEMENT_ACTION_ADD_RESULT_MOCK,
        fields,
        FINES_ACC_PAYLOAD_ENFORCEMENT_ACTION_ADD_LUMP_SUM_PLUS_INSTALMENTS_FORM_STATE_MOCK,
      );
      expect(payload.enforcement_result_responses).toContainEqual({
        parameter_name: 'hearingdate',
        response: '2026-05-20',
      });
      expect(payload.enforcement_result_responses).toContainEqual({
        parameter_name: enabled ? 'basisofcommittal' : 'basis_of_committal',
        response: 'Reason',
      });
    });

    it('should build and return add enforcement action payload', () => {
      const result = service.buildEnforcementActionAddPayload(
        FINES_ACC_PAYLOAD_ENFORCEMENT_ACTION_ADD_RESULT_MOCK,
        FINES_ACC_PAYLOAD_ENFORCEMENT_ACTION_ADD_FIELDS_MOCK,
        FINES_ACC_PAYLOAD_ENFORCEMENT_ACTION_ADD_LUMP_SUM_PLUS_INSTALMENTS_FORM_STATE_MOCK,
      );

      expect(result).toEqual(
        expect.objectContaining({
          result_id: FINES_ACC_PAYLOAD_ENFORCEMENT_ACTION_ADD_RESULT_MOCK.result_id,
          enforcement_result_responses: expect.any(Array),
          payment_terms: expect.any(Object),
        }),
      );
    });
  });
});

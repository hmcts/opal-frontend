import { inject, Injectable } from '@angular/core';
import { DateService } from '@hmcts/opal-frontend-common/services/date-service';
import { IFinesAccAddNoteForm } from '../fines-acc-note-add/interfaces/fines-acc-note-add-form.interface';
import { IOpalFinesAddNotePayload } from '@services/fines/opal-fines-service/interfaces/opal-fines-add-note.interface';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { FinesAccountStore } from '../stores/fines-acc.store';
import { IOpalFinesAccountDefendantDetailsHeader } from '../fines-acc-defendant-details/interfaces/fines-acc-defendant-details-header.interface';
import { IFinesAccountState } from '../interfaces/fines-acc-state-interface';
import { IOpalFinesAccountDefendantAtAGlance } from '@services/fines/opal-fines-service/interfaces/opal-fines-account-defendant-at-a-glance.interface';
import { IFinesAccAddCommentsFormState } from '../fines-acc-comments-add/interfaces/fines-acc-comments-add-form-state.interface';
import { IOpalFinesUpdateDefendantAccountPayload } from '@services/fines/opal-fines-service/interfaces/opal-fines-update-defendant-account.interface';
import { ITransformItem } from '@hmcts/opal-frontend-common/services/transformation-service/interfaces';
import { FINES_ACC_BUILD_TRANSFORM_ITEMS_CONFIG } from './constants/fines-acc-transform-items-config.constant';
import { IOpalFinesAccountDefendantAccountParty } from '@services/fines/opal-fines-service/interfaces/opal-fines-account-defendant-account-party.interface';
import { IOpalFinesAccountDefendantAccountPartyPayload } from '@services/fines/opal-fines-service/interfaces/opal-fines-account-defendant-account-party-payload.interface';
import { IOpalFinesAccountPartyDetails } from '@services/fines/opal-fines-service/interfaces/opal-fines-account-party-details.interface';
import { IFinesAccPartyAddAmendConvertState } from '../fines-acc-party-add-amend-convert/interfaces/fines-acc-party-add-amend-convert-state.interface';
import { TransformationService } from '@hmcts/opal-frontend-common/services/transformation-service';
import { transformDefendantAccountPartyPayload } from './utils/fines-acc-payload-transform-defendant-data.utils';
import { IOpalFinesAccountDefendantDetailsPaymentTermsLatest } from '@services/fines/opal-fines-service/interfaces/opal-fines-account-defendant-details-payment-terms-latest.interface';
import { IOpalFinesResultRefData } from '@services/fines/opal-fines-service/interfaces/opal-fines-result-ref-data.interface';
import { IFinesAccPaymentTermsAmendState } from '../fines-acc-payment-terms-amend/interfaces/fines-acc-payment-terms-amend-state.interface';
import { IFinesAccPaymentTermsAmendForm } from '../fines-acc-payment-terms-amend/interfaces/fines-acc-payment-terms-amend-form.interface';
import { transformPaymentTermsData } from './utils/fines-acc-payload-transform-payment-terms-data.utils';
import { IOpalFinesAmendPaymentTermsPayload } from '@services/fines/opal-fines-service/interfaces/opal-fines-amend-payment-terms-payload.interface';
import { buildPaymentTermsAmendPayloadUtil } from './utils/fines-acc-payload-build-payment-terms-amend.utils';
import { buildAccountPartyFromFormState } from './utils/fines-acc-payload-build-defendant-data.utils';
import { IOpalFinesAccountMinorCreditorDetailsHeader } from '../fines-acc-minor-creditor-details/interfaces/fines-acc-minor-creditor-details-header.interface';
import { IFinesAccEnfOverrideAddChangeFormState } from '../fines-acc-enf-override-add-change/interfaces/fines-acc-enf-override-add-change-form-state.interface';
import { IFinesAccEnfCourtChangeFormState } from '../fines-acc-enf-court-change/interfaces/fines-acc-enf-court-change-form-state.interface';
import { IOpalFinesUpdateDefendantAccountCollectionOrder } from '@services/fines/opal-fines-service/interfaces/opal-fines-update-defendant-account-collection-order.interface';
import { IAbstractFormBaseForm } from '@hmcts/opal-frontend-common/components/abstract/abstract-form-base/interfaces';
import { IFinesAccEnfColloChangeFormState } from '../fines-acc-enf-collo-change/interfaces/fines-acc-enf-collo-change-form-state.interface';
import { FINES_ACC_COLLECTION_ORDER_PAYLOAD_DEFAULTS } from './constants/fines-acc-collection-order-payload-defaults.constant';
import { IOpalFinesUpdateMinorCreditorAccountPayload } from '../../services/opal-fines-service/interfaces/opal-fines-update-minor-creditor-account-payload.interface';
import { IOpalFinesAccountMinorCreditorAtAGlance } from '../../services/opal-fines-service/interfaces/opal-fines-account-minor-creditor-at-a-glance.interface';
import { normalizeSortCode } from '../../validators/sort-code.validator';
import { RELEASE_1A_1_2_FEATURE_FLAG } from '../../constants/release-feature-flags.constant';
import { getFeatureFlagReleaseState } from '../../utils/fines-section-permissions.utils';
import { FINES_ACC_PARTY_TYPES } from '../constants/fines-acc-party-types.constant';
import { IOpalFinesAccountMajorCreditorDetailsHeader } from '../fines-acc-major-creditor-details/interfaces/fines-acc-major-creditor-details-header.interface';
import { IFinesAccEnfActionAddFormState } from '../fines-acc-enf-action-add/interfaces/fines-acc-enf-action-add-form-state.interface';
import { IFinesAccEnfActionAddFormField } from '../fines-acc-enf-action-add/interfaces/fines-acc-enf-action-add-form-field.interface';
import { IOpalFinesAddEnforcementActionPayload } from '../../services/opal-fines-service/interfaces/opal-fines-add-enforcement-action-payload.interface';
import { buildEnforcementActionAddPayload } from './utils/fines-acc-payload-build-enforcement-action-add.utils';
import { IOpalFinesAccountMinorCreditorCreditor } from '../../services/opal-fines-service/interfaces/opal-fines-account-minor-creditor-creditor.interface';
import { IFinesAccMinorCreditorAddAmendConvertState } from '../fines-acc-minor-creditor-add-amend-convert/interfaces/fines-acc-minor-creditor-add-amend-convert-state.interface';
import { transformMinorCreditorAccountPayload } from './utils/fines-acc-payload-transform-minor-creditor-data.utils';
import { IFinesAccDefendantDetailsHistoryAndNotesFilterForm } from '../fines-acc-defendant-details/fines-acc-defendant-details-history-and-notes-tab/interfaces/fines-acc-defendant-details-history-and-notes-filter-form.interface';
import { IOpalFinesDefendantAccountHistoryParams } from '@services/fines/opal-fines-service/interfaces/opal-fines-defendant-account-history-params.interface';
import { buildHistoryFilterPayload } from './utils/fines-acc-payload-build-history-filter.utils';
import { IFinesAccMinorCreditorDetailsHistoryAndNotesFilterForm } from '../fines-acc-minor-creditor-details/fines-acc-minor-creditor-details-history-and-notes-tab/interfaces/fines-acc-minor-creditor-details-history-and-notes-filter-form.interface';
import { IOpalFinesMinorCreditorAccountHistoryParams } from '@services/fines/opal-fines-service/interfaces/opal-fines-minor-creditor-account-history-params.interface';
import { buildMinorCreditorHistoryFilterPayload } from './utils/fines-acc-payload-build-minor-creditor-history-filter.utils';
import { IFinesAccHistoryAndNotesFilterForm } from '../fines-acc-history-and-notes/interfaces/fines-acc-history-and-notes-filter-form.interface';
import { IOpalFinesMajorCreditorAccountHistoryParams } from '@services/fines/opal-fines-service/interfaces/opal-fines-major-creditor-account-history-params.interface';
import { buildMajorCreditorHistoryFilterPayload } from './utils/fines-acc-payload-build-major-creditor-history-filter.utils';
import {
  HistoryTransformationService,
  IHistoryDetails as IFinesAccHistoryAndNotesDetails,
  IHistoryTransformationConfig,
  THistoryDetailsRawItem as TFinesAccHistoryAndNotesRawItem,
} from '@hmcts/opal-frontend-common/services/history-transformation-service';
import { FINES_ACC_HISTORY_AND_NOTES_DETAILS_TRANSFORMATION_CONFIG } from './constants/fines-acc-history-and-notes-details-transformation-config.constant';
import { OPAL_FINES_NOTE_RECORD_TYPES } from '@services/fines/opal-fines-service/constants/opal-fines-note-record-types.constant';
import { IOpalFinesAprPayload } from '@services/fines/opal-fines-service/interfaces/opal-fines-apr-payload.interface';
import { IOpalFinesApr } from '@services/fines/opal-fines-service/interfaces/opal-fines-apr.interface';
import { IOpalFinesAprsResponse } from '@services/fines/opal-fines-service/interfaces/opal-fines-aprs-response.interface';
import { IFinesAccAprAddChangeFormState } from '../fines-acc-apr-add-change/interfaces/fines-acc-apr-add-change-form-state.interface';
import { IFinesAccAprManageData } from '../fines-acc-apr-manage/interfaces/fines-acc-apr-manage-data.interface';
import { buildAprPayload } from './utils/fines-acc-payload-build-apr.utils';
import { transformAprToForm, transformAprsPayload } from './utils/fines-acc-payload-transform-apr-data.utils';
import { TOpalFinesWriteOffRequest } from '@services/fines/opal-fines-service/types/opal-fines-write-off-request.type';
import { IFinesAccWriteOffAmountValues } from '../fines-acc-write-off/fines-acc-write-off-amount/interfaces/fines-acc-write-off-amount-values.interface';
import { buildWriteOffImpositionsPayload } from './utils/fines-acc-payload-build-write-off-impositions.utils';

@Injectable({
  providedIn: 'root',
})
export class FinesAccPayloadService {
  private readonly transformationService = inject(TransformationService);
  private readonly globalStore = inject(GlobalStore);
  private readonly finesAccStore = inject(FinesAccountStore);
  private readonly historyDetailsTransformationService = inject(HistoryTransformationService);
  private readonly dateService = inject(DateService);

  private get release1A12Enabled(): boolean {
    return getFeatureFlagReleaseState(this.globalStore.featureFlags())[RELEASE_1A_1_2_FEATURE_FLAG] === true;
  }

  /**
   * Returns the current local datetime without a timezone suffix.
   */
  private getCurrentLocalDateTime(): string {
    return this.dateService.toFormat(this.dateService.getDateNow(), "yyyy-MM-dd'T'HH:mm:ss");
  }

  /**
   * Retrieves the current user's business unit user ID for a business unit.
   *
   * @param businessUnitId - Business unit ID to find.
   * @returns The matching business unit user ID, or null when none exists.
   */
  private getBusinessUnitBusinessUserId(businessUnitId: number): string | null {
    return (
      this.globalStore
        .userState()
        .business_unit_users.find((businessUnitUser) => businessUnitUser.business_unit_id === businessUnitId)
        ?.business_unit_user_id ?? null
    );
  }

  /**
   * Builds the APR write payload using the shared payload utility.
   *
   * @param formState - The validated Add or Change form state.
   * @returns The payment reference text to send to the API, with its case preserved.
   */
  public buildAprPayload(formState: IFinesAccAprAddChangeFormState): IOpalFinesAprPayload {
    return buildAprPayload(formState);
  }

  /** Builds a full or partial write-off request from the validated amount form values. */
  public buildWriteOffImpositionsPayload(values: IFinesAccWriteOffAmountValues): TOpalFinesWriteOffRequest {
    return buildWriteOffImpositionsPayload(values);
  }

  /**
   * Prepares the shared Add or Change form from the selected APR.
   *
   * @param reference - The selected reference for Change, or null for Add.
   * @returns The initial form state, with an empty reference text for Add.
   */
  public transformAprToForm(reference: IOpalFinesApr | null): IFinesAccAprAddChangeFormState {
    return transformAprToForm(reference);
  }

  /**
   * Prepares APR API data for the Manage page using the shared payload transformation utility.
   *
   * @param response - The account's APRs and defendant-account version returned by the API.
   * @returns Grouped user-entered references with local display dates and action eligibility.
   */
  public transformAprsPayload(response: IOpalFinesAprsResponse): IFinesAccAprManageData {
    return transformAprsPayload(response);
  }

  /**
   * Constructs the payload for adding a note against the requested account record type.
   *
   * This method collects necessary data from the finesAccStore as well as the form input to build the
   * payload required for adding a new note to the account. It gathers the associated record's type and ID,
   * the note type (hardcoded as 'AA'), and the note text from the form data.
   *
   * @param form - The form containing note data for the fines account.
   * @param recordType - The associated account record type for the note.
   * @returns The payload object conforming to the IOpalFinesAddNotePayload interface.
   */
  public buildAddNotePayload(
    form: IFinesAccAddNoteForm,
    recordType: IOpalFinesAddNotePayload['activity_note']['record_type'] = OPAL_FINES_NOTE_RECORD_TYPES.defendantAccounts,
  ): IOpalFinesAddNotePayload {
    return {
      activity_note: {
        record_type: recordType,
        record_id: this.finesAccStore.account_id()!,
        note_text: form.formData.facc_add_notes!,
        note_type: 'AA',
      },
    };
  }

  /**
   * Builds query parameters for filtering defendant account history.
   *
   * @param form - The submitted history and notes filter form.
   * @returns The query parameters expected by the account history API.
   */
  public buildHistoryFilterPayload(
    form: IFinesAccDefendantDetailsHistoryAndNotesFilterForm,
  ): IOpalFinesDefendantAccountHistoryParams {
    return this.transformPayload(
      buildHistoryFilterPayload(form),
      FINES_ACC_BUILD_TRANSFORM_ITEMS_CONFIG,
    ) as IOpalFinesDefendantAccountHistoryParams;
  }

  /**
   * Builds query parameters for filtering minor creditor account history.
   *
   * @param form - The submitted history and notes filter form.
   * @returns The query parameters expected by the minor creditor account history API.
   */
  public buildMinorCreditorHistoryFilterPayload(
    form: IFinesAccMinorCreditorDetailsHistoryAndNotesFilterForm,
  ): IOpalFinesMinorCreditorAccountHistoryParams {
    return this.transformPayload(
      buildMinorCreditorHistoryFilterPayload(form),
      FINES_ACC_BUILD_TRANSFORM_ITEMS_CONFIG,
    ) as IOpalFinesMinorCreditorAccountHistoryParams;
  }

  /**
   * Builds query parameters for filtering major creditor account history.
   *
   * @param form - The submitted history and notes filter form.
   * @returns The query parameters expected by the major creditor account history API.
   */
  public buildMajorCreditorHistoryFilterPayload(
    form: IFinesAccHistoryAndNotesFilterForm,
  ): IOpalFinesMajorCreditorAccountHistoryParams {
    return this.transformPayload(
      buildMajorCreditorHistoryFilterPayload(form),
      FINES_ACC_BUILD_TRANSFORM_ITEMS_CONFIG,
    ) as IOpalFinesMajorCreditorAccountHistoryParams;
  }

  /**
   * Transforms a raw history item into the structured details model consumed by the History and notes UI.
   *
   * @param item - A raw history item returned by the defendant account history API.
   * @returns The fragment-based details model for the item.
   */
  public transformHistoryAndNotesDetails(
    item: TFinesAccHistoryAndNotesRawItem,
    config: IHistoryTransformationConfig = FINES_ACC_HISTORY_AND_NOTES_DETAILS_TRANSFORMATION_CONFIG,
  ): IFinesAccHistoryAndNotesDetails {
    return this.historyDetailsTransformationService.transformDetails(item, config);
  }

  /**
   * Transforms raw history items by replacing each item's details value with the structured details model.
   *
   * @param items - Raw history items returned by the defendant account history API.
   * @returns History items with structured details.
   */
  public transformHistoryAndNotesItems<T extends TFinesAccHistoryAndNotesRawItem>(
    items: T[],
    config: IHistoryTransformationConfig = FINES_ACC_HISTORY_AND_NOTES_DETAILS_TRANSFORMATION_CONFIG,
  ): Array<Omit<T, 'details'> & { details: IFinesAccHistoryAndNotesDetails }> {
    return this.historyDetailsTransformationService.transformItems(items, config);
  }

  /**
   * Transforms the given IOpalFinesAccountDefendantDetailsHeader into IFinesAccountState for the store
   * @param account_id The account ID for which the header data was fetched. This is needed to set the account_id in the store state, as the header data does not contain the account_id field.
   * @param headingData The heading data as either IOpalFinesAccountDefendantDetailsHeader
   * @returns The transformed account state to be set in the store.
   */
  public transformDefendantAccountHeaderForStore(
    account_id: number,
    headingData: IOpalFinesAccountDefendantDetailsHeader,
  ): IFinesAccountState {
    const party_name = headingData.party_details.organisation_flag
      ? (headingData.party_details.organisation_details?.organisation_name ?? '')
      : [
          headingData.party_details.individual_details?.title,
          headingData.party_details.individual_details?.forenames,
          headingData.party_details.individual_details?.surname
            ? headingData.party_details.individual_details.surname.toUpperCase()
            : undefined,
        ]
          .filter(Boolean)
          .join(' ');

    const business_unit_user_id = this.getBusinessUnitBusinessUserId(
      Number(headingData.business_unit_summary.business_unit_id),
    );

    return {
      account_number: headingData.account_number,
      account_id: Number(account_id),
      pg_party_id: headingData.parent_guardian_party_id,
      party_id: headingData.defendant_account_party_id,
      party_type: headingData.debtor_type,
      party_name,
      base_version: headingData.version,
      business_unit_id: headingData.business_unit_summary.business_unit_id,
      business_unit_user_id,
      welsh_speaking: headingData.business_unit_summary.welsh_speaking,
      originator_type: headingData.originator_type,
    };
  }

  /**
   * Transforms the given IOpalFinesAccountMinorCreditorDetailsHeader into IFinesAccountState for the store
   * @param account_id The account ID for which the header data was fetched. This is needed to set the account_id in the store state, as the header data does not contain the account_id field.
   * @param headingData The heading data as either IOpalFinesAccountMinorCreditorDetailsHeader
   * @returns The transformed account state to be set in the store.
   */
  public transformMinorCreditorAccountHeaderForStore(
    account_id: number,
    headingData: IOpalFinesAccountMinorCreditorDetailsHeader,
  ): IFinesAccountState {
    const party_name = headingData.party.organisation_flag
      ? (headingData.party.organisation_details?.organisation_name ?? '')
      : [
          headingData.party.individual_details?.title,
          headingData.party.individual_details?.forenames,
          headingData.party.individual_details?.surname
            ? headingData.party.individual_details.surname.toUpperCase()
            : undefined,
        ]
          .filter(Boolean)
          .join(' ');

    const business_unit_user_id = this.getBusinessUnitBusinessUserId(
      Number(headingData.business_unit.business_unit_id),
    );

    return {
      account_number: headingData.creditor.account_number,
      account_id: Number(account_id),
      pg_party_id: null,
      party_id: headingData.party.party_id,
      party_type: FINES_ACC_PARTY_TYPES.minorCreditor,
      party_name,
      base_version: headingData.version,
      business_unit_id: headingData.business_unit.business_unit_id,
      business_unit_user_id,
      welsh_speaking: headingData.business_unit.welsh_speaking,
      originator_type: null,
    };
  }

  /**

   * Transforms the given IOpalFinesAccountDefendantAtAGlance into IFinesAccAddCommentsFormState for the Comments Add form
   *
   * @param atAGlanceData - The at-a-glance data from the API.
   * @returns The transformed form state object for comments add form.
   */
  public transformAtAGlanceDataToCommentsForm(
    atAGlanceData: IOpalFinesAccountDefendantAtAGlance,
  ): IFinesAccAddCommentsFormState {
    const { comments_and_notes } = atAGlanceData;
    return {
      facc_add_comment: comments_and_notes?.account_comment || '',
      facc_add_free_text_1: comments_and_notes?.free_text_note_1 || '',
      facc_add_free_text_2: comments_and_notes?.free_text_note_2 || '',
      facc_add_free_text_3: comments_and_notes?.free_text_note_3 || '',
    };
  }

  /**
   * Transforms the given IFinesAccAddCommentsFormState into an update payload
   * for the defendant account API.
   *
   * @param formState - The form state containing the comment and note data
   * @returns The transformed payload for updating the defendant account
   */
  public buildCommentsFormPayload(formState: IFinesAccAddCommentsFormState): IOpalFinesUpdateDefendantAccountPayload {
    return {
      comment_and_notes: {
        account_comment: formState.facc_add_comment || null,
        free_text_note_1: formState.facc_add_free_text_1 || null,
        free_text_note_2: formState.facc_add_free_text_2 || null,
        free_text_note_3: formState.facc_add_free_text_3 || null,
      },
    };
  }

  /**
   * Transforms the given collection order form into an update payload
   * for the defendant account API.
   *
   * @param form - The submitted collection order form
   * @returns The transformed payload for updating the defendant account
   */
  public buildCollectionOrderPayload(
    form: IAbstractFormBaseForm<IFinesAccEnfColloChangeFormState>,
  ): IOpalFinesUpdateDefendantAccountPayload {
    const collectionOrderFlag = form.formData.facc_enf_collection_order_made as boolean;

    const collectionOrder: IOpalFinesUpdateDefendantAccountCollectionOrder = {
      ...FINES_ACC_COLLECTION_ORDER_PAYLOAD_DEFAULTS,
      collection_order_flag: collectionOrderFlag,
    };

    return {
      collection_order: collectionOrder,
    };
  }

  /**
   * Transforms the given IFinesAccEnfOverrideAddChangeFormState into an update payload
   * for the defendant account API.
   *
   * @param formState - The form state containing the enforcement override data
   * @returns The transformed payload for updating the defendant account
   */
  public buildEnforcementOverrideFormPayload(
    formState: IFinesAccEnfOverrideAddChangeFormState,
  ): IOpalFinesUpdateDefendantAccountPayload {
    const {
      fenf_account_enforcement_action: enforcement_override_result_id,
      fenf_account_enforcement_enforcer: enforcer_id,
      fenf_account_enforcement_lja: lja_id,
    } = formState;
    return {
      enforcement_override: {
        enforcement_override_result: enforcement_override_result_id
          ? {
              enforcement_override_result_id,
            }
          : null,
        enforcer: enforcer_id
          ? {
              enforcer_id,
            }
          : null,
        lja: lja_id
          ? {
              lja_id,
            }
          : null,
      },
    };
  }

  /**
   * Transforms the given IFinesAccEnfCourtChangeFormState into an update payload
   * for the defendant account API.
   *
   * @param formState - The form state containing the enforcement court data
   * @returns The transformed payload for updating the defendant account
   */
  public buildEnforcementCourtFormPayload(
    formState: IFinesAccEnfCourtChangeFormState,
  ): IOpalFinesUpdateDefendantAccountPayload {
    return {
      enforcement_court: {
        court_id: Number(formState.facc_enf_court),
      },
    };
  }

  /**

   * Transforms the given finesMacPayload object by applying the transformations
   * defined in the FINES_MAC_BUILD_TRANSFORM_ITEMS_CONFIG.
   *
   * @param finesAccPayload - The payload object to be transformed.
   * @returns The transformed payload object.
   */
  /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
  public transformPayload<T extends { [key: string]: any }>(
    finesAccPayload: T,
    transformItemsConfig: ITransformItem[],
  ): T {
    return this.transformationService.transformObjectValues(finesAccPayload, transformItemsConfig);
  }

  /**
   * Transforms the given IOpalFinesAccountDefendantAccountParty into IFinesAccPartyAddAmendConvertState for the party Amend form
   *
   * @param defendantData - The defendant tab data from the API.
   * @param partyType - The party type (company, individual, parentGuardian) to determine which fields to return
   * @returns The transformed form state object for debtor add/amend form.
   */
  public mapDebtorAccountPartyPayload(
    defendantData: IOpalFinesAccountDefendantAccountParty,
    partyType: string,
    isDebtor: boolean,
  ): IFinesAccPartyAddAmendConvertState {
    return transformDefendantAccountPartyPayload(defendantData, partyType, isDebtor);
  }

  /**
   * Transforms payment terms data from API response format to form data format.
   * Combines payment terms latest data with enforcement action result data.
   *
   * @param paymentTermsData - The payment terms latest data from the API
   * @param resultData - The enforcement action result data from the API (optional)
   * @returns Transformed data in the form structure format
   */
  public transformPaymentTermsPayload(
    paymentTermsData: IOpalFinesAccountDefendantDetailsPaymentTermsLatest,
    resultData: IOpalFinesResultRefData | null,
  ): IFinesAccPaymentTermsAmendForm {
    const formData = transformPaymentTermsData(paymentTermsData, resultData);
    return {
      formData,
      nestedFlow: false,
    };
  }

  /**
   * Transforms minor creditor account details into the form state for the amend screen.
   *
   * @param minorCreditorData - The creditor-tab data from the minor creditor account API
   * @returns The transformed form state object for minor creditor amend
   */
  public mapMinorCreditorAccountPayload(
    minorCreditorData: IOpalFinesAccountMinorCreditorCreditor,
  ): IFinesAccMinorCreditorAddAmendConvertState {
    return transformMinorCreditorAccountPayload(minorCreditorData);
  }

  /**
   * Builds the update payload for amending minor creditor account details.
   *
   * @param currentData - The current creditor-tab data from the API
   * @param formState - The submitted minor creditor amend form state
   * @returns The payload object conforming to the minor creditor update API contract
   */
  public buildMinorCreditorAccountAmendPayload(
    currentData: IOpalFinesAccountMinorCreditorCreditor,
    formState: IFinesAccMinorCreditorAddAmendConvertState,
  ): IOpalFinesUpdateMinorCreditorAccountPayload {
    const isCompany = formState.facc_minor_creditor_creditor_type === 'company';
    const hasBacsDetails = formState.facc_minor_creditor_pay_by_bacs === true;
    let sortCode: string | null = null;

    if (hasBacsDetails) {
      sortCode = this.release1A12Enabled
        ? normalizeSortCode(formState.facc_minor_creditor_bank_sort_code)
        : formState.facc_minor_creditor_bank_sort_code;
    }

    return {
      creditor_account_id: currentData.creditor_account_id,
      party_details: {
        party_id: currentData.party_details.party_id,
        organisation_flag: isCompany,
        organisation_details: isCompany
          ? {
              organisation_name: formState.facc_minor_creditor_company_name ?? '',
              organisation_aliases: currentData.party_details.organisation_details?.organisation_aliases ?? null,
            }
          : null,
        individual_details: isCompany
          ? null
          : {
              date_of_birth: currentData.party_details.individual_details?.date_of_birth ?? null,
              age: currentData.party_details.individual_details?.age ?? null,
              national_insurance_number:
                currentData.party_details.individual_details?.national_insurance_number ?? null,
              individual_aliases: currentData.party_details.individual_details?.individual_aliases ?? null,
              title: formState.facc_minor_creditor_title,
              forenames: formState.facc_minor_creditor_forenames,
              surname: formState.facc_minor_creditor_surname ?? '',
            },
      },
      address: {
        ...currentData.address,
        address_line_1: formState.facc_minor_creditor_address_line_1 ?? '',
        address_line_2: formState.facc_minor_creditor_address_line_2,
        address_line_3: formState.facc_minor_creditor_address_line_3,
        address_line_4: formState.facc_minor_creditor_address_line_4,
        address_line_5: formState.facc_minor_creditor_address_line_5,
        postcode: formState.facc_minor_creditor_post_code,
      },
      payment: {
        pay_by_bacs: hasBacsDetails,
        hold_payment: currentData.payment.hold_payment,
        account_name: hasBacsDetails ? formState.facc_minor_creditor_bank_account_name : null,
        sort_code: sortCode,
        account_number: hasBacsDetails ? formState.facc_minor_creditor_bank_account_number : null,
        account_reference: hasBacsDetails ? formState.facc_minor_creditor_bank_account_reference : null,
      },
    };
  }

  /**
   * Builds the payload for amending payment terms on a defendant account.
   * Transforms form data into the API payload format required for payment terms amendment.
   *
   * @param formData - The payment terms form data from the component
   * @returns The payload object conforming to the IOpalFinesAmendPaymentTermsPayload interface
   */
  public buildPaymentTermsAmendPayload(formData: IFinesAccPaymentTermsAmendState): IOpalFinesAmendPaymentTermsPayload {
    return this.transformPayload(
      buildPaymentTermsAmendPayloadUtil(formData, this.getCurrentLocalDateTime()),
      FINES_ACC_BUILD_TRANSFORM_ITEMS_CONFIG,
    );
  }

  /**
   * Builds the request payload for adding an enforcement action.
   *
   * @param result - The selected enforcement result.
   * @param fields - The mapped dynamic result parameter fields.
   * @param formState - Submitted add enforcement action form state.
   * @returns The add enforcement action payload.
   */
  public buildEnforcementActionAddPayload(
    result: IOpalFinesResultRefData,
    fields: IFinesAccEnfActionAddFormField[],
    formState: IFinesAccEnfActionAddFormState,
  ): IOpalFinesAddEnforcementActionPayload {
    const preserveParameterNames =
      (this.globalStore.featureFlags() as Record<string, unknown>)['release-1b-1-1'] === true;
    return buildEnforcementActionAddPayload(
      result,
      fields,
      formState,
      this.getCurrentLocalDateTime(),
      preserveParameterNames,
    );
  }

  /**
   * This is the reverse transformation of mapDebtorAccountPartyPayload.
   *
   * @param formState - The form state containing party add/amend/convert data
   * @param partyType - The party type (company, individual, parentGuardian)
   * @param isDebtor - Whether this is a debtor party
   * @returns The transformed payload object for updating party details
   */
  public buildAccountPartyPayload(
    formState: IFinesAccPartyAddAmendConvertState,
    partyType: string,
    isDebtor: boolean,
    partyId: string,
  ): IOpalFinesAccountPartyDetails {
    return this.transformPayload(
      buildAccountPartyFromFormState(formState, partyType, isDebtor, partyId, this.release1A12Enabled),
      FINES_ACC_BUILD_TRANSFORM_ITEMS_CONFIG,
    );
  }

  /**
   * Builds the request body for adding a defendant account party.
   *
   * The POST endpoint expects the account party fields under a root
   * defendant_account_party property, while the amend/convert PUT endpoint
   * expects the party object directly.
   *
   * @param formState - The form state containing party add/amend/convert data
   * @param partyType - The party type (company, individual, parentGuardian)
   * @param isDebtor - Whether this is a debtor party
   * @param partyId - The unique party identifier
   * @returns The transformed POST payload object for adding party details
   */
  public buildAddDefendantAccountPayload(
    formState: IFinesAccPartyAddAmendConvertState,
    partyType: string,
    isDebtor: boolean,
    partyId: string,
  ): IOpalFinesAccountDefendantAccountPartyPayload {
    const defendantAccountParty = this.buildAccountPartyPayload(formState, partyType, isDebtor, partyId);
    const { individual_details, organisation_details, ...partyDetails } = defendantAccountParty.party_details;

    return {
      defendant_account_party: {
        ...defendantAccountParty,
        party_details: {
          ...partyDetails,
          ...(partyDetails.organisation_flag ? { organisation_details } : { individual_details }),
        },
      },
    };
  }

  /**
   * Builds the base payload for updating a minor creditor account.
   * @param data - The minor creditor account at a glance data
   * @returns The payload object conforming to the IOpalFinesUpdateMinorCreditorAccountPayload interface
   */
  public buildMinorCreditorAccountUpdatePayload(
    data: IOpalFinesAccountMinorCreditorAtAGlance,
  ): IOpalFinesUpdateMinorCreditorAccountPayload {
    return {
      creditor_account_id: data.creditor_account_id,
      party_details: data.party,
      address: data.address,
      payment: {
        pay_by_bacs: data.payment.is_bacs,
        hold_payment: data.payment.hold_payment,
      },
    };
  }

  /**
   * Transforms the given IOpalFinesAccountMajorCreditorDetailsHeader into IFinesAccountState for the store
   * @param account_id The account ID for which the header data was fetched. This is needed to set the account_id in the store state, as the header data does not contain the account_id field.
   * @param headingData The heading data as either IOpalFinesAccountMajorCreditorDetailsHeader
   * @returns The transformed account state to be set in the store.
   */
  public transformMajorCreditorAccountHeaderForStore(
    account_id: number,
    headingData: IOpalFinesAccountMajorCreditorDetailsHeader,
  ): IFinesAccountState {
    const business_unit_user_id = this.getBusinessUnitBusinessUserId(
      Number(headingData.business_unit_details.business_unit_id),
    );

    return {
      account_number: headingData.major_creditor.account_number,
      account_id: Number(account_id),
      pg_party_id: null,
      party_id: headingData.major_creditor.creditor_account_id.toString(),
      party_type: headingData.major_creditor.account_reference.creditor_account_display_name ?? null,
      party_name: headingData.major_creditor.name,
      base_version: headingData.version,
      business_unit_id: headingData.business_unit_details.business_unit_id,
      business_unit_user_id,
      welsh_speaking: headingData.business_unit_details.welsh_speaking,
      originator_type: null,
    };
  }
}

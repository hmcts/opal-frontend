import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  EventEmitter,
  Input,
  OnDestroy,
  OnInit,
  Output,
  computed,
  effect,
  inject,
} from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { AbstractFormAliasBaseComponent } from '@hmcts/opal-frontend-common/components/abstract/abstract-form-alias-base';
import { IFinesMacFixedPenaltyDetailsForm } from '../interfaces/fines-mac-fixed-penalty-details-form.interface';
import { FINES_MAC_ROUTING_NESTED_ROUTES } from '../../routing/constants/fines-mac-routing-nested-routes.constant';
import { FINES_MAC_ROUTING_PATHS } from '../../routing/constants/fines-mac-routing-paths.constant';
import { MojTicketPanelComponent } from '@hmcts/opal-frontend-common/components/moj/moj-ticket-panel';
import { MojDatePickerComponent } from '@hmcts/opal-frontend-common/components/moj/moj-date-picker';
import { EMPTY, Observable, of, takeUntil } from 'rxjs';
import { FINES_MAC_TITLE_DROPDOWN_OPTIONS } from '../../constants/fines-mac-title-dropdown-options.constant';
import { FinesMacStore } from '../../stores/fines-mac.store';
import { GovukButtonComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-button';
import { GovukCancelLinkComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-cancel-link';
import { GovukErrorSummaryComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-error-summary';

import { DateService } from '@hmcts/opal-frontend-common/services/date-service';
import { GovukSelectComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-select';
import { GovukTextInputComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-text-input';
import { GovukTextAreaComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-text-area';
import { IGovUkSelectOptions } from '@hmcts/opal-frontend-common/components/govuk/govuk-select/interfaces';
import { CapitalisationDirective } from '@hmcts/opal-frontend-common/directives/capitalisation';
import { TrimLeadingTrailingWhitespaceDirective } from '@hmcts/opal-frontend-common/directives/trim-leading-trailing-whitespace';
import { IFinesMacFixedPenaltyDetailsFieldErrors } from '../interfaces/fines-mac-fixed-penalty-details-field-errors.interface';
import { FINES_MAC_FIXED_PENALTY_DETAILS_FIELD_ERRORS } from '../constants/fines-mac-fixed-penalty-details-field-errors';
import { IAlphagovAccessibleAutocompleteItem } from '@hmcts/opal-frontend-common/components/alphagov/alphagov-accessible-autocomplete/interfaces';
import { AlphagovAccessibleAutocompleteComponent } from '@hmcts/opal-frontend-common/components/alphagov/alphagov-accessible-autocomplete';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { FINES_MAC_LANGUAGE_PREFERENCES_OPTIONS } from '../../fines-mac-language-preferences/constants/fines-mac-language-preferences-options';
import {
  GovukRadioComponent,
  GovukRadiosConditionalComponent,
  GovukRadiosItemComponent,
} from '@hmcts/opal-frontend-common/components/govuk/govuk-radio';
import { GovukTextInputPrefixSuffixComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-text-input-prefix-suffix';
import { FINES_ROUTING_PATHS } from '@routing/fines/constants/fines-routing-paths.constant';
import { FINES_MAC_OFFENCE_DETAILS_ROUTING_PATHS } from '../../fines-mac-offence-details/routing/constants/fines-mac-offence-details-routing-paths.constant';
import { FINES_MAC_OFFENCE_DETAILS_SEARCH_OFFENCES_ROUTING_PATHS } from '../../fines-mac-offence-details/fines-mac-offence-details-search-offences/routing/constants/fines-mac-offence-details-search-offences-routing-paths.constant';
import { IOpalFinesOffencesRefData } from '@services/fines/opal-fines-service/interfaces/opal-fines-offences-ref-data.interface';
import { AsyncPipe, NgTemplateOutlet } from '@angular/common';
import { IAgeObject } from '@hmcts/opal-frontend-common/services/date-service/interfaces';
import { FinesMacOffenceDetailsService } from '../../fines-mac-offence-details/services/fines-mac-offence-details.service';
import { TransformationService } from '@hmcts/opal-frontend-common/services/transformation-service';
import { FINES_MAC_DEFENDANT_TYPES_KEYS } from '../../constants/fines-mac-defendant-types-keys';
import { IFinesMacFixedPenaltyDetailsState } from '../interfaces/fines-mac-fixed-penalty-details-state.interface';
import { FINES_MAC_FIXED_PENALTY_DETAILS_FORM_VALIDATORS } from '../validators/fines-mac-fixed-penalty-details-form-validators';
import { GovukBackLinkComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-back-link';
import { FinesMacOffenceCodeHintComponent } from '../../components/fines-mac-offence-code-hint/fines-mac-offence-code-hint.component';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { RELEASE_1A_1_2_FEATURE_FLAG } from '../../../constants/release-feature-flags.constant';
import { getFeatureFlagReleaseState } from '../../../utils/fines-section-permissions.utils';
import { getAccountNotesMaxLengthError } from '../../fines-mac-account-comments-notes/constants/fines-mac-account-comments-notes-field-errors.constant';
import { PageBackLinkDirective } from '@app/layout/page-back-link/page-back-link.directive';

@Component({
  selector: 'app-fines-mac-fixed-penalty-details-form',
  imports: [
    PageBackLinkDirective,
    AsyncPipe,
    NgTemplateOutlet,
    FormsModule,
    ReactiveFormsModule,
    GovukButtonComponent,
    GovukErrorSummaryComponent,
    GovukSelectComponent,
    GovukCancelLinkComponent,
    GovukTextAreaComponent,
    GovukRadioComponent,
    GovukRadiosItemComponent,
    GovukRadiosConditionalComponent,
    GovukTextInputComponent,
    GovukTextInputPrefixSuffixComponent,
    MojTicketPanelComponent,
    MojDatePickerComponent,
    CapitalisationDirective,
    TrimLeadingTrailingWhitespaceDirective,
    AlphagovAccessibleAutocompleteComponent,
    GovukBackLinkComponent,
    FinesMacOffenceCodeHintComponent,
  ],
  templateUrl: './fines-mac-fixed-penalty-details-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesMacFixedPenaltyDetailsFormComponent
  extends AbstractFormAliasBaseComponent
  implements OnInit, OnDestroy
{
  private hasAttemptedSubmit = false;
  private readonly changeDetector: ChangeDetectorRef = inject(ChangeDetectorRef);
  private readonly globalStore = inject(GlobalStore);
  private readonly vehicleOffenceControls = [
    'fm_fp_offence_details_vehicle_registration_number',
    'fm_fp_offence_details_driving_licence_number',
    'fm_fp_offence_details_nto_nth',
    'fm_fp_offence_details_date_nto_issued',
  ];
  @Output() protected override formSubmit = new EventEmitter<IFinesMacFixedPenaltyDetailsForm>();
  protected readonly finesMacStore = inject(FinesMacStore);
  protected readonly dateService = inject(DateService);
  protected readonly opalFinesService = inject(OpalFines);
  protected readonly offenceDetailsService = inject(FinesMacOffenceDetailsService);
  protected readonly transformationService = inject(TransformationService);
  protected readonly fineMacRoutingPaths = FINES_MAC_ROUTING_PATHS;
  protected readonly finesMacNestedRoutes = FINES_MAC_ROUTING_NESTED_ROUTES;
  protected readonly finesPrefix = 'fm_';
  protected readonly fixedPenaltyPrefix = 'fm_fp_';
  protected readonly defendantTypesKeys = FINES_MAC_DEFENDANT_TYPES_KEYS;
  public readonly vehicleOffenceConditionalId = 'fm_fp_offence_details_offence_type_vehicle_conditional';
  public readonly release1a1_2Enabled = computed(
    () => getFeatureFlagReleaseState(this.globalStore.featureFlags())[RELEASE_1A_1_2_FEATURE_FLAG] === true,
  );

  public readonly accountNotesMaxLength = computed(() => (this.release1a1_2Enabled() ? 500 : 1000));

  @Input() public defendantType!: string;
  @Input({ required: true }) public enforcingCourtAutoCompleteItems!: IAlphagovAccessibleAutocompleteItem[];
  @Input({ required: true }) public issuingAuthorityAutoCompleteItems!: IAlphagovAccessibleAutocompleteItem[];

  public readonly searchOffenceUrl = `${FINES_ROUTING_PATHS.root}/${FINES_MAC_ROUTING_PATHS.root}/${FINES_MAC_OFFENCE_DETAILS_ROUTING_PATHS.root}/${FINES_MAC_OFFENCE_DETAILS_SEARCH_OFFENCES_ROUTING_PATHS.root}`;
  public readonly languageOptions: { key: string; value: string }[] = Object.entries(
    FINES_MAC_LANGUAGE_PREFERENCES_OPTIONS,
  ).map(([key, value]) => ({ key, value }));
  public readonly titleOptions: IGovUkSelectOptions[] = FINES_MAC_TITLE_DROPDOWN_OPTIONS;

  public offenceCode$: Observable<IOpalFinesOffencesRefData> = EMPTY;
  public selectedOffenceConfirmation!: boolean;
  public selectedOffenceSuccessful!: boolean;
  public selectedOffenceTitle!: string;
  public today: string = this.dateService.getPreviousDate({ days: 0 });
  public yesterday = this.dateService.getPreviousDate({ days: 1 });
  public age: IAgeObject | null = null;

  override fieldErrors: IFinesMacFixedPenaltyDetailsFieldErrors = {
    ...FINES_MAC_FIXED_PENALTY_DETAILS_FIELD_ERRORS,
    fm_fp_account_comments_notes_notes: {
      ...FINES_MAC_FIXED_PENALTY_DETAILS_FIELD_ERRORS.fm_fp_account_comments_notes_notes,
      ...getAccountNotesMaxLengthError(this.accountNotesMaxLength()),
    },
  };

  constructor() {
    super();

    effect(() => {
      this.updateAccountNotesValidation(this.accountNotesMaxLength());
    });
  }

  /**
   * Replaced during listener setup with a callback that retries the current offence-code lookup.
   */
  private retryOffenceCodeLookup = (): void => {};

  /*
   * Sets up the form for fixed penalty details, including all sections.
   */
  private setupFixedPenaltyDetailsForm(): void {
    this.form = new FormGroup({
      // Personal Details
      fm_fp_personal_details_title: new FormControl(null),
      fm_fp_personal_details_forenames: new FormControl(null),
      fm_fp_personal_details_surname: new FormControl(null),
      fm_fp_personal_details_dob: new FormControl(null),
      fm_fp_personal_details_address_line_1: new FormControl(null),
      fm_fp_personal_details_address_line_2: new FormControl(null),
      fm_fp_personal_details_address_line_3: new FormControl(null),
      fm_fp_personal_details_post_code: new FormControl(null),
      // Company Details
      fm_fp_company_details_company_name: new FormControl(null),
      fm_fp_company_details_address_line_1: new FormControl(null),
      fm_fp_company_details_address_line_2: new FormControl(null),
      fm_fp_company_details_address_line_3: new FormControl(null),
      fm_fp_company_details_postcode: new FormControl(null),
      // Court Details
      fm_fp_court_details_originator_id: new FormControl(null),
      fm_fp_court_details_originator_name: new FormControl(null),
      fm_fp_court_details_imposing_court_id: new FormControl(null),
      // Comments and Notes
      fm_fp_account_comments_notes_comments: new FormControl(null),
      fm_fp_account_comments_notes_notes: new FormControl(null, [
        ...FINES_MAC_FIXED_PENALTY_DETAILS_FORM_VALIDATORS.fm_fp_account_comments_notes_notes!,
        Validators.maxLength(this.accountNotesMaxLength()),
      ]),
      fm_fp_account_comments_notes_system_notes: new FormControl(null),
      // Language Preferences
      fm_fp_language_preferences_document_language: new FormControl(null),
      fm_fp_language_preferences_hearing_language: new FormControl(null),
      // Offence Details
      fm_fp_offence_details_notice_number: new FormControl(null),
      fm_fp_offence_details_offence_type: new FormControl(null),
      fm_fp_offence_details_date_of_offence: new FormControl(null),
      fm_fp_offence_details_offence_id: new FormControl(null),
      fm_fp_offence_details_offence_cjs_code: new FormControl(''),
      fm_fp_offence_details_time_of_offence: new FormControl(null),
      fm_fp_offence_details_place_of_offence: new FormControl(null),
      fm_fp_offence_details_amount_imposed: new FormControl(null),
      // Offence Details Vehicle
      fm_fp_offence_details_vehicle_registration_number: new FormControl(null),
      fm_fp_offence_details_driving_licence_number: new FormControl(null),
      fm_fp_offence_details_nto_nth: new FormControl(null),
      fm_fp_offence_details_date_nto_issued: new FormControl(null),
    });
  }

  /**
   * Updates the account notes validators and error message based on the maximum character limit.
   *
   * @param maxLength - The maximum number of characters allowed for account notes.
   */
  private updateAccountNotesValidation(maxLength: number): void {
    const notesControl = this.form?.get('fm_fp_account_comments_notes_notes');

    if (!notesControl) return;

    notesControl.setValidators([
      ...FINES_MAC_FIXED_PENALTY_DETAILS_FORM_VALIDATORS.fm_fp_account_comments_notes_notes!,
      Validators.maxLength(maxLength),
    ]);

    notesControl.updateValueAndValidity({ emitEvent: false });

    this.fieldErrors = {
      ...this.fieldErrors,
      fm_fp_account_comments_notes_notes: {
        ...this.fieldErrors.fm_fp_account_comments_notes_notes,
        ...getAccountNotesMaxLengthError(maxLength),
      },
    };

    if (this.formErrorSummaryMessage?.length) {
      this.handleErrorMessages();
    }
  }

  /**
   * Sets the validators for the fixed penalty details form controls.
   */
  private setValidators(): void {
    this.addValidatorsToControl(`${this.fixedPenaltyPrefix}court_details_imposing_court_id`);
    this.addValidatorsToControl(`${this.fixedPenaltyPrefix}account_comments_notes_comments`);
    this.addValidatorsToControl(`${this.fixedPenaltyPrefix}account_comments_notes_system_notes`);
    this.addValidatorsToControl(`${this.fixedPenaltyPrefix}language_preferences_document_language`);
    this.addValidatorsToControl(`${this.fixedPenaltyPrefix}language_preferences_hearing_language`);
    this.addValidatorsToControl(`${this.fixedPenaltyPrefix}offence_details_notice_number`);
    this.addValidatorsToControl(`${this.fixedPenaltyPrefix}offence_details_offence_type`);
    this.addValidatorsToControl(`${this.fixedPenaltyPrefix}offence_details_date_of_offence`);
    this.addValidatorsToControl(`${this.fixedPenaltyPrefix}offence_details_offence_id`);
    this.addValidatorsToControl(`${this.fixedPenaltyPrefix}offence_details_offence_cjs_code`);
    this.addValidatorsToControl(`${this.fixedPenaltyPrefix}offence_details_time_of_offence`);
    this.addValidatorsToControl(`${this.fixedPenaltyPrefix}offence_details_place_of_offence`);
    this.addValidatorsToControl(`${this.fixedPenaltyPrefix}offence_details_amount_imposed`);
    this.addValidatorsToControl(`${this.fixedPenaltyPrefix}offence_details_nto_nth`);
    this.addValidatorsToControl(`${this.fixedPenaltyPrefix}offence_details_date_nto_issued`);
    this.addValidatorsToControl(`${this.fixedPenaltyPrefix}offence_details_vehicle_registration_number`);
    this.addValidatorsToControl(`${this.fixedPenaltyPrefix}offence_details_driving_licence_number`);
    this.addValidatorsToControl(`${this.fixedPenaltyPrefix}court_details_originator_id`);

    if (this.defendantType === this.defendantTypesKeys.company) {
      this.addValidatorsToControl(`${this.fixedPenaltyPrefix}company_details_company_name`);
      this.addValidatorsToControl(`${this.fixedPenaltyPrefix}company_details_address_line_1`);
      this.addValidatorsToControl(`${this.fixedPenaltyPrefix}company_details_address_line_2`);
      this.addValidatorsToControl(`${this.fixedPenaltyPrefix}company_details_address_line_3`);
      this.addValidatorsToControl(`${this.fixedPenaltyPrefix}company_details_postcode`);
    }

    if (this.defendantType !== this.defendantTypesKeys.company) {
      this.addValidatorsToControl(`${this.fixedPenaltyPrefix}personal_details_title`);
      this.addValidatorsToControl(`${this.fixedPenaltyPrefix}personal_details_forenames`);
      this.addValidatorsToControl(`${this.fixedPenaltyPrefix}personal_details_surname`);
      this.addValidatorsToControl(`${this.fixedPenaltyPrefix}personal_details_dob`);
      this.addValidatorsToControl(`${this.fixedPenaltyPrefix}personal_details_address_line_1`);
      this.addValidatorsToControl(`${this.fixedPenaltyPrefix}personal_details_address_line_2`);
      this.addValidatorsToControl(`${this.fixedPenaltyPrefix}personal_details_address_line_3`);
      this.addValidatorsToControl(`${this.fixedPenaltyPrefix}personal_details_post_code`);
    }

    this.updateOffenceControlValidators();
  }

  /**
   * Adds validators to forn control.
   */
  private addValidatorsToControl(controlName: keyof typeof FINES_MAC_FIXED_PENALTY_DETAILS_FORM_VALIDATORS): void {
    const control = this.form.controls[controlName];
    if (control && FINES_MAC_FIXED_PENALTY_DETAILS_FORM_VALIDATORS[controlName]) {
      control.setValidators(FINES_MAC_FIXED_PENALTY_DETAILS_FORM_VALIDATORS[controlName]);
      control.updateValueAndValidity();
    }
  }

  /**
   * Listens for changes in the offence type and updates the required fields within the vehicle section.
   */
  private offenceTypeListener(): void {
    const offenceTypeControl = this.form.controls[`${this.fixedPenaltyPrefix}offence_details_offence_type`];

    // Subscribe to changes in the offence type control
    offenceTypeControl.valueChanges.pipe(takeUntil(this['ngUnsubscribe'])).subscribe(() => {
      this.updateOffenceControlValidators();
    });
  }

  /**
   * Updates the validators for the vehicle registration number and driving licence number fields depending on the offence type.
   * @param offenceType - The type of offence (e.g., 'vehicle' or other).
   */
  private updateOffenceControlValidators(): void {
    const offenceType = this.form.controls[`${this.fixedPenaltyPrefix}offence_details_offence_type`].value;
    const isVehicle = offenceType === 'vehicle';
    if (isVehicle) {
      this.addValidatorsToControl(`${this.fixedPenaltyPrefix}offence_details_vehicle_registration_number`);
      this.addValidatorsToControl(`${this.fixedPenaltyPrefix}offence_details_driving_licence_number`);
    } else {
      this.form.controls[`${this.fixedPenaltyPrefix}offence_details_vehicle_registration_number`].clearValidators();
      this.form.controls[`${this.fixedPenaltyPrefix}offence_details_driving_licence_number`].clearValidators();
      // Clear vehicle related values if the offence type is not 'vehicle'
      this.form.controls[`${this.fixedPenaltyPrefix}offence_details_vehicle_registration_number`].setValue(null);
      this.form.controls[`${this.fixedPenaltyPrefix}offence_details_driving_licence_number`].setValue(null);
      this.form.controls[`${this.fixedPenaltyPrefix}offence_details_date_nto_issued`].setValue(null);
      this.form.controls[`${this.fixedPenaltyPrefix}offence_details_nto_nth`].setValue(null);
    }
    this.form.controls[
      `${this.fixedPenaltyPrefix}offence_details_vehicle_registration_number`
    ].updateValueAndValidity();
    this.form.controls[`${this.fixedPenaltyPrefix}offence_details_driving_licence_number`].updateValueAndValidity();

    for (const controlName of this.vehicleOffenceControls) {
      const control = this.form.controls[controlName as keyof typeof this.form.controls];
      if (control) {
        if (isVehicle) {
          control.enable({ emitEvent: false });
        } else {
          control.disable({ emitEvent: false });
        }
        control.updateValueAndValidity({ emitEvent: false });
      }
    }
  }

  /**
   * Listens for changes in the date of birth control and updates the age and label accordingly.
   */
  private dateOfBirthListener(): void {
    const dobControl = this.form.controls[`${this.fixedPenaltyPrefix}personal_details_dob`];

    // Initial update if the date of birth is already populated
    if (dobControl.value) {
      this.age = this.dateService.getAgeObject(dobControl.value);
    }

    // Subscribe to changes in the date of birth control
    dobControl.valueChanges.pipe(takeUntil(this['ngUnsubscribe'])).subscribe((dateOfBirth) => {
      this.age = this.dateService.getAgeObject(dateOfBirth);
    });
  }

  /**
   * Retrieves an issuing authority from the autocomplete items by its originator ID.
   * The comparison handles IDs populated from stored form data as strings and reference data as numbers.
   *
   * @param originatorId - The stored originator ID.
   * @returns The matching issuing authority, or null when no match exists.
   */
  private getIssuingAuthorityFromId(originatorId: string): IAlphagovAccessibleAutocompleteItem | null {
    return this.issuingAuthorityAutoCompleteItems.find((authority) => String(authority.value) === originatorId) ?? null;
  }

  /**
   * Clears a stored issuing authority when it is not available in the reference data resolved for the current flag state.
   * This prevents a legacy originator ID from satisfying required validation while its autocomplete is blank.
   */
  private clearUnmatchedIssuingAuthority(): void {
    const idControl = this.form.controls[`${this.fixedPenaltyPrefix}court_details_originator_id`];
    const idValue = idControl.value;

    if (idValue && !this.getIssuingAuthorityFromId(String(idValue))) {
      idControl.setValue(null);
      this.form.controls[`${this.fixedPenaltyPrefix}court_details_originator_name`].setValue(null);
    }
  }

  /**
   * Sets the stored originator name from the selected Fixed Penalty issuing authority.
   */
  private setIssuingAuthorityName(): void {
    const idControl = this.form.controls[`${this.fixedPenaltyPrefix}court_details_originator_id`];
    const idValue = idControl.value ? idControl.value.toString() : '';
    const issuingAuthority = this.getIssuingAuthorityFromId(idValue);

    if (issuingAuthority && typeof issuingAuthority.name === 'string') {
      // Remove any parenthesis and content inside, and trim whitespace
      const issuingAuthorityName = this.utilsService.stripFirstParenthesesBlock(issuingAuthority.name);
      this.form.controls[`${this.fixedPenaltyPrefix}court_details_originator_name`].setValue(issuingAuthorityName);
    } else {
      this.form.controls[`${this.fixedPenaltyPrefix}court_details_originator_name`].setValue('');
    }
  }

  /**
   *
   * @returns An object containing the form data for fixed penalty details, including personal details, court details,
   * comments and notes, language preferences, and offence details.
   * If the defendant type is a company, it also includes company details instead of personal details.
   * The form data is transformed to replace keys with the appropriate prefixes for fines and fixed penalty
   * details, ensuring that the data structure is consistent with the expected format for storage.
   */
  private buildFormData(): IFinesMacFixedPenaltyDetailsState {
    const formData: IFinesMacFixedPenaltyDetailsState = {
      ...this.transformationService.replaceKeys(
        this.finesMacStore.personalDetails().formData,
        this.finesPrefix,
        this.fixedPenaltyPrefix,
      ),
      ...this.transformationService.replaceKeys(
        this.finesMacStore.courtDetails().formData,
        this.finesPrefix,
        this.fixedPenaltyPrefix,
      ),
      ...this.transformationService.replaceKeys(
        this.finesMacStore.accountCommentsNotes().formData,
        this.finesPrefix,
        this.fixedPenaltyPrefix,
      ),
      ...this.transformationService.replaceKeys(
        this.finesMacStore.languagePreferences().formData,
        this.finesPrefix,
        this.fixedPenaltyPrefix,
      ),
      ...this.transformationService.replaceKeys(
        this.finesMacStore.fixedPenaltyDetails().formData,
        this.finesPrefix,
        this.fixedPenaltyPrefix,
      ),
      ...this.transformationService.replaceKeys(
        this.finesMacStore.companyDetails().formData,
        this.finesPrefix,
        this.fixedPenaltyPrefix,
      ),
    } as IFinesMacFixedPenaltyDetailsState;

    return formData;
  }

  /**
   * Sets up the Fixed Penalty details form, repopulates stored data, clears an issuing authority
   * that is unavailable for the current flag state, applies validators, and initializes listeners.
   */
  private initialFixedPenaltyDetailsSetup(): void {
    this.setupFixedPenaltyDetailsForm();
    this.setInitialErrorMessages();
    this.rePopulateForm(this.buildFormData());
    this.clearUnmatchedIssuingAuthority();
    this.setValidators();

    // Set up listeners
    if (this.defendantType !== this.defendantTypesKeys.company) this.dateOfBirthListener();
    this.offenceTypeListener();
    this.retryOffenceCodeLookup = this.offenceDetailsService.setupOffenceCodeLookup({
      form: this.form,
      codeControlName: `${this.fixedPenaltyPrefix}offence_details_offence_cjs_code`,
      idControlName: `${this.fixedPenaltyPrefix}offence_details_offence_id`,
      destroy$: this.ngUnsubscribe,
      getOffenceByCjsCode: this.opalFinesService.getOffenceByCjsCode.bind(this.opalFinesService),
      onResult: (result) => {
        this.changeDetector.markForCheck();
        this.offenceCode$ = of(result);
      },
      onConfirmChange: (confirmed) => {
        this.selectedOffenceConfirmation = confirmed;
      },
      hasAttemptedSubmit: () => this.hasAttemptedSubmit,
      refreshSubmittedErrors: () => {
        this.handleErrorMessages();
        this.changeDetector.markForCheck();
      },
    });
  }

  public override ngOnInit(): void {
    this.initialFixedPenaltyDetailsSetup();
    super.ngOnInit();
  }

  /**
   * Marks the form as submitted, derives the issuing authority name, enforces offence-code
   * validation, and then delegates to the base submit handler.
   *
   * @param event - The submit event triggered by the form submission.
   */
  public override handleFormSubmit(event: SubmitEvent): void {
    this.hasAttemptedSubmit = true;
    this.setIssuingAuthorityName();
    this.offenceDetailsService.enforceOffenceCodeValidationBeforeSubmit(
      this.form,
      `${this.fixedPenaltyPrefix}offence_details_offence_cjs_code`,
      `${this.fixedPenaltyPrefix}offence_details_offence_id`,
      this.retryOffenceCodeLookup,
    );
    super.handleFormSubmit(event);
  }
}

import {
  ChangeDetectionStrategy,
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
import { FormArray, FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import {
  RELEASE_1A_1_2_FEATURE_FLAG,
  RELEASE_1A_1_3_FEATURE_FLAG,
} from '../../../constants/release-feature-flags.constant';
import { getFeatureFlagReleaseState } from '../../../utils/fines-section-permissions.utils';
import { FinesVehicleRegistrationConfigService } from '@services/fines/fines-vehicle-registration-config.service';
import { FinesMacAbstractAliasFormComponent } from '../../abstracts/fines-mac-abstract-alias-form.component';
import { FinesMacAliasRowComponent } from '../../components/fines-mac-alias-row/fines-mac-alias-row.component';
import { IFinesMacPersonalDetailsFieldErrors } from '../interfaces/fines-mac-personal-details-field-errors.interface';
import { IFinesMacPersonalDetailsForm } from '../interfaces/fines-mac-personal-details-form.interface';
import { FINES_MAC_PERSONAL_DETAILS_FIELD_ERRORS } from '../constants/fines-mac-personal-details-field-errors.constant';
import { FINES_MAC_PERSONAL_DETAILS_ALIAS } from '../constants/fines-mac-personal-details-alias';
import { FINES_MAC_ROUTING_NESTED_ROUTES } from '../../routing/constants/fines-mac-routing-nested-routes.constant';
import { FINES_MAC_ROUTING_PATHS } from '../../routing/constants/fines-mac-routing-paths.constant';
import { MojTicketPanelComponent } from '@hmcts/opal-frontend-common/components/moj/moj-ticket-panel';
import { MojDatePickerComponent } from '@hmcts/opal-frontend-common/components/moj/moj-date-picker';
import { takeUntil } from 'rxjs';
import { IFinesMacDefendantTypes } from '../../interfaces/fines-mac-defendant-types.interface';
import { FINES_MAC_TITLE_DROPDOWN_OPTIONS } from '../../constants/fines-mac-title-dropdown-options.constant';
import { FinesMacStore } from '../../stores/fines-mac.store';
import { GovukButtonComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-button';
import { GovukCancelLinkComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-cancel-link';
import {
  GovukCheckboxesComponent,
  GovukCheckboxesConditionalComponent,
  GovukCheckboxesItemComponent,
} from '@hmcts/opal-frontend-common/components/govuk/govuk-checkboxes';
import { GovukErrorSummaryComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-error-summary';

import { DateService } from '@hmcts/opal-frontend-common/services/date-service';
import { dateOfBirthValidator } from '@hmcts/opal-frontend-common/validators/date-of-birth';
import { nationalInsuranceNumberValidator } from '@hmcts/opal-frontend-common/validators/national-insurance-number';
import { optionalMaxLengthValidator } from '@hmcts/opal-frontend-common/validators/optional-max-length';
import { optionalValidDateValidator } from '@hmcts/opal-frontend-common/validators/optional-valid-date';
import { GovukSelectComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-select';
import { GovukTextInputComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-text-input';
import { IGovUkSelectOptions } from '@hmcts/opal-frontend-common/components/govuk/govuk-select/interfaces';
import { CapitalisationDirective } from '@hmcts/opal-frontend-common/directives/capitalisation';
import { TrimLeadingTrailingWhitespaceDirective } from '@hmcts/opal-frontend-common/directives/trim-leading-trailing-whitespace';
import { patternValidator } from '@hmcts/opal-frontend-common/validators/pattern-validator';
import { SINGLE_ASCII_CHARACTERS, ALPHANUMERIC_WITH_SPACES_PATTERN } from '@hmcts/opal-frontend-common/constants';
import { FINES_MAC_DEFENDANT_TYPES_KEYS } from '../../constants/fines-mac-defendant-types-keys';

// regex pattern validators for the form controls
const SINGLE_ASCII_CHARACTERS_PATTERN_VALIDATOR = patternValidator(SINGLE_ASCII_CHARACTERS, 'singleAsciiCharacters');
const ALPHANUMERIC_WITH_SPACES_PATTERN_VALIDATOR = patternValidator(
  ALPHANUMERIC_WITH_SPACES_PATTERN,
  'alphanumericTextPattern',
);

@Component({
  selector: 'app-fines-mac-personal-details-form',
  imports: [
    FormsModule,
    ReactiveFormsModule,
    GovukButtonComponent,
    GovukErrorSummaryComponent,
    GovukSelectComponent,
    GovukCancelLinkComponent,
    GovukCheckboxesComponent,
    GovukCheckboxesItemComponent,
    GovukCheckboxesConditionalComponent,
    GovukTextInputComponent,
    MojTicketPanelComponent,
    MojDatePickerComponent,
    CapitalisationDirective,
    TrimLeadingTrailingWhitespaceDirective,
    FinesMacAliasRowComponent,
  ],
  templateUrl: './fines-mac-personal-details-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesMacPersonalDetailsFormComponent
  extends FinesMacAbstractAliasFormComponent
  implements OnInit, OnDestroy
{
  private readonly finesMacStore = inject(FinesMacStore);
  private readonly globalStore = inject(GlobalStore);
  private readonly vehicleRegistrationConfigService = inject(FinesVehicleRegistrationConfigService);

  /** Returns the current length message and validator for the personal registration field. */
  private get vehicleRegistrationConfig() {
    return this.vehicleRegistrationConfigService.getConfig('Registration number', 11);
  }

  @Output() protected override formSubmit = new EventEmitter<IFinesMacPersonalDetailsForm>();
  protected readonly dateService = inject(DateService);
  protected readonly fineMacRoutingPaths = FINES_MAC_ROUTING_PATHS;
  protected readonly finesMacNestedRoutes = FINES_MAC_ROUTING_NESTED_ROUTES;
  protected override readonly aliasFormArrayName = 'fm_personal_details_aliases';

  @Input() public defendantType!: string;
  override fieldErrors: IFinesMacPersonalDetailsFieldErrors = {
    ...FINES_MAC_PERSONAL_DETAILS_FIELD_ERRORS,
    fm_personal_details_vehicle_registration_mark: {
      ...FINES_MAC_PERSONAL_DETAILS_FIELD_ERRORS.fm_personal_details_vehicle_registration_mark,
      maxlength: {
        ...FINES_MAC_PERSONAL_DETAILS_FIELD_ERRORS.fm_personal_details_vehicle_registration_mark['maxlength'],
        message: this.vehicleRegistrationConfig.errorMessage,
      },
    },
  };

  /** Indicates whether R1A-1-2 registration rules should be shown in the form. */
  public readonly release1a1_2Enabled = computed(
    () => getFeatureFlagReleaseState(this.globalStore.featureFlags())[RELEASE_1A_1_2_FEATURE_FLAG] === true,
  );
  public readonly release1a1_3Enabled = computed(
    () => getFeatureFlagReleaseState(this.globalStore.featureFlags())[RELEASE_1A_1_3_FEATURE_FLAG] === true,
  );

  public readonly titleOptions: IGovUkSelectOptions[] = FINES_MAC_TITLE_DROPDOWN_OPTIONS;
  public readonly nationalInsuranceNumberHintText =
    "Enter a National Insurance number that is 2 letters, 6 numbers, then A, B, C or D, for example 'QQ 12 34 56 C’";
  public yesterday!: string;
  public age!: number;
  public ageLabel!: string;
  public readonly defendantTypesKeys = FINES_MAC_DEFENDANT_TYPES_KEYS;

  /** Keeps the registration error message and validation state synchronized with the release flag. */
  constructor() {
    super();
    effect(() => {
      const { errorMessage } = this.vehicleRegistrationConfig;
      const controlName = 'fm_personal_details_vehicle_registration_mark';
      this.fieldErrors[controlName]['maxlength'].message = errorMessage;
      const control = this.form?.get(controlName);
      if (!control) return;

      control.updateValueAndValidity({ emitEvent: false });
      if (this.formControlErrorMessages?.[controlName]) this.handleErrorMessages();
    });
  }

  /**
   * Sets up the personal details form.
   */
  private setupPersonalDetailsForm(): void {
    this.form = new FormGroup({
      fm_personal_details_title: new FormControl(null, [Validators.required]),
      fm_personal_details_forenames: new FormControl(null, [
        Validators.required,
        Validators.maxLength(20),
        SINGLE_ASCII_CHARACTERS_PATTERN_VALIDATOR,
      ]),
      fm_personal_details_surname: new FormControl(null, [
        Validators.required,
        Validators.maxLength(30),
        SINGLE_ASCII_CHARACTERS_PATTERN_VALIDATOR,
      ]),
      fm_personal_details_aliases: new FormArray([]),
      fm_personal_details_add_alias: new FormControl(null),
      fm_personal_details_dob: new FormControl(null, [optionalValidDateValidator(), dateOfBirthValidator()]),
      fm_personal_details_national_insurance_number: new FormControl(null, [
        this.release1a1_3Enabled() ? nationalInsuranceNumberValidator(true) : nationalInsuranceNumberValidator(),
      ]),
      fm_personal_details_address_line_1: new FormControl(null, [
        Validators.required,
        Validators.maxLength(30),
        SINGLE_ASCII_CHARACTERS_PATTERN_VALIDATOR,
      ]),
      fm_personal_details_address_line_2: new FormControl(null, [
        optionalMaxLengthValidator(30),
        SINGLE_ASCII_CHARACTERS_PATTERN_VALIDATOR,
      ]),
      fm_personal_details_address_line_3: new FormControl(null, [
        optionalMaxLengthValidator(16),
        SINGLE_ASCII_CHARACTERS_PATTERN_VALIDATOR,
      ]),
      fm_personal_details_post_code: new FormControl(null, [
        optionalMaxLengthValidator(8),
        ALPHANUMERIC_WITH_SPACES_PATTERN_VALIDATOR,
      ]),
    });
  }

  /** Removes NI number spaces before the form base emits the submitted value when R1A-1-3 is enabled. */
  private normalizeNationalInsuranceNumberInput(): void {
    if (!this.release1a1_3Enabled()) {
      return;
    }

    const nationalInsuranceNumberControl = this.form.get('fm_personal_details_national_insurance_number');
    const nationalInsuranceNumber = nationalInsuranceNumberControl?.value;

    if (typeof nationalInsuranceNumber === 'string') {
      nationalInsuranceNumberControl?.setValue(nationalInsuranceNumber.replace(/\s+/g, ''));
    }
  }

  /** Sets the NI number validation message for the active release. */
  private setNationalInsuranceNumberErrorMessage(): void {
    const nationalInsuranceNumberErrors = this.fieldErrors['fm_personal_details_national_insurance_number'];
    const nationalInsuranceNumberPatternError = nationalInsuranceNumberErrors['nationalInsuranceNumberPattern'];

    this.fieldErrors = {
      ...this.fieldErrors,
      fm_personal_details_national_insurance_number: {
        ...nationalInsuranceNumberErrors,
        nationalInsuranceNumberPattern: {
          ...nationalInsuranceNumberPatternError,
          message: this.release1a1_3Enabled()
            ? "Enter a National Insurance number that is 2 letters, 6 numbers, then A, B, C or D, for example 'QQ 12 34 56 C'"
            : 'Enter a National Insurance number in the format AANNNNNNA',
        },
      },
    };
  }

  /**
   * Sets up the alias configuration for the personal details form.
   * The alias configuration includes the alias fields and controls validation.
   */
  private setupAliasConfiguration(): void {
    this.aliasFields = FINES_MAC_PERSONAL_DETAILS_ALIAS.map((control) => control.controlName);
    this.aliasControlsValidation = FINES_MAC_PERSONAL_DETAILS_ALIAS;
  }

  /**
   * Adds vehicle details controls to the form.
   * Creates the vehicle controls with the current registration limit.
   */
  private addVehicleDetailsControls(): void {
    this.createControl('fm_personal_details_vehicle_make', [optionalMaxLengthValidator(30)]);
    this.createControl('fm_personal_details_vehicle_registration_mark', [this.vehicleRegistrationConfig.validator]);
  }

  /**
   * Listens for changes in the date of birth control and updates the age and label accordingly.
   */
  private dateOfBirthListener(): void {
    const dobControl = this.form.controls['fm_personal_details_dob'];

    // Initial update if the date of birth is already populated
    if (dobControl.value) {
      this.updateAgeAndLabel(dobControl.value);
    }

    // Subscribe to changes in the date of birth control
    dobControl.valueChanges.pipe(takeUntil(this['ngUnsubscribe'])).subscribe((dateOfBirth) => {
      this.updateAgeAndLabel(dateOfBirth);
    });
  }

  /**
   * Updates the age and age label based on the provided date of birth.
   *
   * @param dateOfBirth - The date of birth in string format.
   */
  private updateAgeAndLabel(dateOfBirth: string): void {
    if (this.dateService.isValidDate(dateOfBirth)) {
      this.age = this.dateService.calculateAge(dateOfBirth);
      this.ageLabel = this.age >= 18 ? 'Adult' : 'Youth';

      if (getFeatureFlagReleaseState(this.globalStore.featureFlags())[RELEASE_1A_1_2_FEATURE_FLAG] !== true) {
        this.finesMacStore.resetPaymentTermsDaysInDefault();
      }
    }
  }

  /**
   * Sets up the initial personal details for the fines-mac-personal-details-form component.
   * This method initializes the personal details form, alias configuration, alias form controls,
   * adds vehicle details field errors if the defendant type is 'adultOrYouthOnly', sets initial
   * error messages, repopulates the form with personal details, and sets up the alias checkbox listener.
   */
  private initialPersonalDetailsSetup(): void {
    const { formData } = this.finesMacStore.personalDetails();
    const key = this.defendantType as keyof IFinesMacDefendantTypes;
    this.setNationalInsuranceNumberErrorMessage();
    this.setupPersonalDetailsForm();

    this.setupAliasConfiguration();
    this.setupAliasFormControls(
      [...new Array(formData.fm_personal_details_aliases.length).keys()],
      'fm_personal_details_aliases',
    );
    if (key === FINES_MAC_DEFENDANT_TYPES_KEYS.adultOrYouthOnly) {
      this.addVehicleDetailsControls();
    }
    this.setInitialErrorMessages();
    this.rePopulateForm(formData);
    this.setUpAliasCheckboxListener('fm_personal_details_add_alias', 'fm_personal_details_aliases');
    this.dateOfBirthListener();
    this.yesterday = this.dateService.getPreviousDate({ days: 1 });
  }

  public override ngOnInit(): void {
    this.initialPersonalDetailsSetup();
    super.ngOnInit();
  }

  public override handleFormSubmit(event: SubmitEvent): void {
    this.normalizeNationalInsuranceNumberInput();
    super.handleFormSubmit(event);
  }
}

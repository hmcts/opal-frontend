import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  OnDestroy,
  OnInit,
  Output,
  computed,
  effect,
  inject,
} from '@angular/core';
import { FinesMacAbstractAliasFormComponent } from '../../abstracts/fines-mac-abstract-alias-form.component';
import { FormArray, FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import {
  RELEASE_1A_1_2_FEATURE_FLAG,
  RELEASE_1A_1_3_FEATURE_FLAG,
} from '../../../constants/release-feature-flags.constant';
import { getFeatureFlagReleaseState } from '../../../utils/fines-section-permissions.utils';
import { FinesVehicleRegistrationConfigService } from '@services/fines/fines-vehicle-registration-config.service';
import { IFinesMacParentGuardianDetailsFieldErrors } from '../interfaces/fines-mac-parent-guardian-details-field-errors.interface';
import { IFinesMacParentGuardianDetailsForm } from '../interfaces/fines-mac-parent-guardian-details-form.interface';
import { FINES_MAC_PARENT_GUARDIAN_DETAILS_ALIAS } from '../constants/fines-mac-parent-guardian-details-alias';
import { FINES_MAC_ROUTING_PATHS } from '../../routing/constants/fines-mac-routing-paths.constant';
import { MojTicketPanelComponent } from '@hmcts/opal-frontend-common/components/moj/moj-ticket-panel';
import { MojDatePickerComponent } from '@hmcts/opal-frontend-common/components/moj/moj-date-picker';
import { FINES_MAC_PARENT_GUARDIAN_DETAILS_FIELD_ERRORS } from '../constants/fines-mac-parent-guardian-details-field-errors.constant';
import { FinesMacAliasRowComponent } from '../../components/fines-mac-alias-row/fines-mac-alias-row.component';
import { FinesMacStore } from '../../stores/fines-mac.store';
import { GovukTextInputComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-text-input';
import { GovukButtonComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-button';
import { GovukCancelLinkComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-cancel-link';
import { GovukErrorSummaryComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-error-summary';
import {
  GovukCheckboxesConditionalComponent,
  GovukCheckboxesItemComponent,
  GovukCheckboxesComponent,
} from '@hmcts/opal-frontend-common/components/govuk/govuk-checkboxes';
import { DateService } from '@hmcts/opal-frontend-common/services/date-service';
import { dateOfBirthValidator } from '@hmcts/opal-frontend-common/validators/date-of-birth';
import { nationalInsuranceNumberValidator } from '@hmcts/opal-frontend-common/validators/national-insurance-number';
import { optionalMaxLengthValidator } from '@hmcts/opal-frontend-common/validators/optional-max-length';
import { optionalValidDateValidator } from '@hmcts/opal-frontend-common/validators/optional-valid-date';
import { CapitalisationDirective } from '@hmcts/opal-frontend-common/directives/capitalisation';
import { TrimLeadingTrailingWhitespaceDirective } from '@hmcts/opal-frontend-common/directives/trim-leading-trailing-whitespace';
import { patternValidator } from '@hmcts/opal-frontend-common/validators/pattern-validator';
import { ALPHANUMERIC_WITH_SPACES_PATTERN, SINGLE_ASCII_CHARACTERS } from '@hmcts/opal-frontend-common/constants';

// regex pattern validators for the form controls
const SINGLE_ASCII_CHARACTERS_PATTERN_VALIDATOR = patternValidator(SINGLE_ASCII_CHARACTERS, 'singleAsciiCharacters');
const ALPHANUMERIC_WITH_SPACES_PATTERN_VALIDATOR = patternValidator(
  ALPHANUMERIC_WITH_SPACES_PATTERN,
  'alphanumericTextPattern',
);

@Component({
  selector: 'app-fines-mac-parent-guardian-details-form',
  imports: [
    FormsModule,
    ReactiveFormsModule,
    GovukButtonComponent,
    GovukErrorSummaryComponent,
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
  templateUrl: './fines-mac-parent-guardian-details-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesMacParentGuardianDetailsFormComponent
  extends FinesMacAbstractAliasFormComponent
  implements OnInit, OnDestroy
{
  private readonly finesMacStore = inject(FinesMacStore);
  private readonly globalStore = inject(GlobalStore);
  private readonly vehicleRegistrationConfigService = inject(FinesVehicleRegistrationConfigService);

  /** Returns the current length message and validator for the parent or guardian registration field. */
  private get vehicleRegistrationConfig() {
    return this.vehicleRegistrationConfigService.getConfig('Registration number', 10);
  }

  @Output() protected override formSubmit = new EventEmitter<IFinesMacParentGuardianDetailsForm>();
  protected readonly dateService = inject(DateService);
  protected readonly fineMacRoutingPaths = FINES_MAC_ROUTING_PATHS;
  protected override readonly aliasFormArrayName = 'fm_parent_guardian_details_aliases';

  /** Indicates whether R1A-1-2 registration rules should be shown in the form. */
  public readonly release1a1_2Enabled = computed(
    () => getFeatureFlagReleaseState(this.globalStore.featureFlags())[RELEASE_1A_1_2_FEATURE_FLAG] === true,
  );
  public readonly release1a1_3Enabled = computed(
    () => getFeatureFlagReleaseState(this.globalStore.featureFlags())[RELEASE_1A_1_3_FEATURE_FLAG] === true,
  );
  public readonly nationalInsuranceNumberHintText =
    "Enter a National Insurance number that is 2 letters, 6 numbers, then A, B, C or D, for example 'QQ 12 34 56 C’";

  override fieldErrors: IFinesMacParentGuardianDetailsFieldErrors = {
    ...FINES_MAC_PARENT_GUARDIAN_DETAILS_FIELD_ERRORS,
    fm_parent_guardian_details_vehicle_registration_mark: {
      ...FINES_MAC_PARENT_GUARDIAN_DETAILS_FIELD_ERRORS.fm_parent_guardian_details_vehicle_registration_mark,
      maxlength: {
        ...FINES_MAC_PARENT_GUARDIAN_DETAILS_FIELD_ERRORS.fm_parent_guardian_details_vehicle_registration_mark[
          'maxlength'
        ],
        message: this.vehicleRegistrationConfig.errorMessage,
      },
    },
  };

  public yesterday!: string;
  public age!: number;
  public ageLabel!: string;

  /** Keeps the registration error message and validation state synchronized with the release flag. */
  constructor() {
    super();
    effect(() => {
      const { errorMessage } = this.vehicleRegistrationConfig;
      const controlName = 'fm_parent_guardian_details_vehicle_registration_mark';
      this.fieldErrors[controlName]['maxlength'].message = errorMessage;
      const control = this.form?.get(controlName);
      if (!control) return;

      control.updateValueAndValidity({ emitEvent: false });
      if (this.formControlErrorMessages?.[controlName]) this.handleErrorMessages();
    });
  }

  /**
   * Sets up the parent/guardian details form with the necessary form controls.
   */
  private setupParentGuardianDetailsForm(): void {
    this.form = new FormGroup({
      fm_parent_guardian_details_forenames: new FormControl(null, [
        Validators.required,
        Validators.maxLength(20),
        SINGLE_ASCII_CHARACTERS_PATTERN_VALIDATOR,
      ]),
      fm_parent_guardian_details_surname: new FormControl(null, [
        Validators.required,
        Validators.maxLength(30),
        SINGLE_ASCII_CHARACTERS_PATTERN_VALIDATOR,
      ]),
      fm_parent_guardian_details_aliases: new FormArray([]),
      fm_parent_guardian_details_add_alias: new FormControl(null),
      fm_parent_guardian_details_dob: new FormControl(null, [optionalValidDateValidator(), dateOfBirthValidator()]),
      fm_parent_guardian_details_national_insurance_number: new FormControl(null, [
        this.release1a1_3Enabled() ? nationalInsuranceNumberValidator(true) : nationalInsuranceNumberValidator(),
      ]),
      fm_parent_guardian_details_address_line_1: new FormControl(null, [
        Validators.required,
        Validators.maxLength(25),
        SINGLE_ASCII_CHARACTERS_PATTERN_VALIDATOR,
      ]),
      fm_parent_guardian_details_address_line_2: new FormControl(null, [
        optionalMaxLengthValidator(25),
        SINGLE_ASCII_CHARACTERS_PATTERN_VALIDATOR,
      ]),
      fm_parent_guardian_details_address_line_3: new FormControl(null, [
        optionalMaxLengthValidator(13),
        SINGLE_ASCII_CHARACTERS_PATTERN_VALIDATOR,
      ]),
      fm_parent_guardian_details_post_code: new FormControl(null, [
        optionalMaxLengthValidator(8),
        ALPHANUMERIC_WITH_SPACES_PATTERN_VALIDATOR,
      ]),
      fm_parent_guardian_details_vehicle_make: new FormControl(null, [optionalMaxLengthValidator(30)]),
      fm_parent_guardian_details_vehicle_registration_mark: new FormControl(null, [
        this.vehicleRegistrationConfig.validator,
      ]),
    });
  }

  /** Removes NI number spaces before the base form emits it when R1A-1-3 is enabled. */
  private normalizeNationalInsuranceNumberInput(): void {
    if (!this.release1a1_3Enabled()) {
      return;
    }

    const nationalInsuranceNumberControl = this.form.get('fm_parent_guardian_details_national_insurance_number');
    const nationalInsuranceNumber = nationalInsuranceNumberControl?.value;

    if (typeof nationalInsuranceNumber === 'string') {
      nationalInsuranceNumberControl?.setValue(nationalInsuranceNumber.replace(/\s+/g, ''));
    }
  }

  /** Sets the NI number validation message for the active release. */
  private setNationalInsuranceNumberErrorMessage(): void {
    const fieldName = 'fm_parent_guardian_details_national_insurance_number';
    const nationalInsuranceNumberErrors = this.fieldErrors[fieldName];
    const nationalInsuranceNumberPatternError = nationalInsuranceNumberErrors['nationalInsuranceNumberPattern'];

    this.fieldErrors = {
      ...this.fieldErrors,
      [fieldName]: {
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
   * Sets up the alias configuration for the parent or guardian details form.
   * The alias configuration includes the alias fields and controls validation.
   */
  private setupAliasConfiguration(): void {
    this.aliasFields = FINES_MAC_PARENT_GUARDIAN_DETAILS_ALIAS.map((control) => control.controlName);
    this.aliasControlsValidation = FINES_MAC_PARENT_GUARDIAN_DETAILS_ALIAS;
  }

  /**
   * Sets up the initial parent guardian details.
   * This method initializes the parent guardian details form,
   * sets the initial error messages, and repopulates the form
   * with the existing parent guardian details.
   */
  private initialParentGuardianDetailsSetup(): void {
    const { formData } = this.finesMacStore.parentGuardianDetails();
    this.setNationalInsuranceNumberErrorMessage();
    this.setupParentGuardianDetailsForm();
    this.setupAliasConfiguration();
    this.setupAliasFormControls(
      [...new Array(formData.fm_parent_guardian_details_aliases.length).keys()],
      'fm_parent_guardian_details_aliases',
    );
    this.setInitialErrorMessages();
    this.rePopulateForm(formData);
    this.setUpAliasCheckboxListener('fm_parent_guardian_details_add_alias', 'fm_parent_guardian_details_aliases');
    this.yesterday = this.dateService.getPreviousDate({ days: 1 });
  }

  public override ngOnInit(): void {
    this.initialParentGuardianDetailsSetup();
    super.ngOnInit();
  }

  public override handleFormSubmit(event: SubmitEvent): void {
    this.normalizeNationalInsuranceNumberInput();
    super.handleFormSubmit(event);
  }
}

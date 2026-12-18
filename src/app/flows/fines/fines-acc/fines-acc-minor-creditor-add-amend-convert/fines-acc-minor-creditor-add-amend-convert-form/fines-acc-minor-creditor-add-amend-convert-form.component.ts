import { BANK_ACCOUNT_NUMBER_FIELD_ERRORS } from '../../../constants/bank-account-number-field-errors.constant';
import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  OnDestroy,
  OnInit,
  Output,
  inject,
} from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import {
  ALPHANUMERIC_WITH_SPACES_PATTERN,
  NUMERIC_PATTERN,
  SINGLE_ASCII_CHARACTERS,
} from '@hmcts/opal-frontend-common/constants';
import { IAbstractFormControlErrorMessage } from '@hmcts/opal-frontend-common/components/abstract/interfaces';
import { AbstractNestedFormBaseComponent } from '@hmcts/opal-frontend-common/components/abstract/abstract-nested-form-base';
import { GovukButtonComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-button';

import {
  GovukCheckboxesComponent,
  GovukCheckboxesItemComponent,
  GovukCheckboxesConditionalComponent,
} from '@hmcts/opal-frontend-common/components/govuk/govuk-checkboxes';
import { GovukErrorSummaryComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-error-summary';
import {
  GovukRadioComponent,
  GovukRadiosItemComponent,
  GovukRadiosConditionalComponent,
} from '@hmcts/opal-frontend-common/components/govuk/govuk-radio';
import { GovukSelectComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-select';
import { IGovUkSelectOptions } from '@hmcts/opal-frontend-common/components/govuk/govuk-select/interfaces';
import { GovukTextInputComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-text-input';
import { GovukCancelLinkComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-cancel-link';
import { GovukHeadingWithCaptionComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-heading-with-caption';
import { TrimLeadingTrailingWhitespaceDirective } from '@hmcts/opal-frontend-common/directives/trim-leading-trailing-whitespace';
import { CapitalisationDirective } from '@hmcts/opal-frontend-common/directives/capitalisation';
import { patternValidator } from '@hmcts/opal-frontend-common/validators/pattern-validator';
import { FINES_MAC_TITLE_DROPDOWN_OPTIONS } from '../../../fines-mac/constants/fines-mac-title-dropdown-options.constant';
import { FinesAccountStore } from '../../stores/fines-acc.store';
import { IFinesAccMinorCreditorAddAmendConvertForm } from '../interfaces/fines-acc-minor-creditor-add-amend-convert-form.interface';
import { IFinesAccMinorCreditorAddAmendConvertFieldErrors } from '../interfaces/fines-acc-minor-creditor-add-amend-convert-field-errors.interface';
import { IFinesAccMinorCreditorAddAmendConvertState } from '../interfaces/fines-acc-minor-creditor-add-amend-convert-state.interface';
import { FINES_ACC_MINOR_CREDITOR_ADD_AMEND_CONVERT_FORM } from '../constants/fines-acc-minor-creditor-add-amend-convert-form.constant';
import { FINES_ACC_MINOR_CREDITOR_ADD_AMEND_CONVERT_FIELD_ERRORS } from '../constants/fines-acc-minor-creditor-add-amend-convert-field-errors.constant';
import { FINES_ACC_MINOR_CREDITOR_ADD_AMEND_CONVERT_CONTROL_NAMES } from '../constants/fines-acc-minor-creditor-add-amend-convert-control-names.constant';
import { FINES_ACC_MINOR_CREDITOR_ADD_AMEND_CONVERT_CREDITOR_TYPES } from '../constants/fines-acc-minor-creditor-add-amend-convert-creditor-types.constant';
import { FINES_ACC_MINOR_CREDITOR_ADD_AMEND_CONVERT_INDIVIDUAL_CONTROL_NAMES } from '../constants/fines-acc-minor-creditor-add-amend-convert-control-names-individual.constant';
import { FINES_ACC_MINOR_CREDITOR_ADD_AMEND_CONVERT_COMPANY_CONTROL_NAMES } from '../constants/fines-acc-minor-creditor-add-amend-convert-control-names-company.constant';
import { FINES_ACC_MINOR_CREDITOR_ADD_AMEND_CONVERT_BACS_CONTROL_NAMES } from '../constants/fines-acc-minor-creditor-add-amend-convert-control-names-bacs.constant';
import { hasMinorCreditorPaymentChanged } from '../utils/minor-creditor-payment-changed.utils';
import { sortCodeValidator } from '../../../validators/sort-code.validator';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { RELEASE_1A_1_2_FEATURE_FLAG } from '../../../constants/release-feature-flags.constant';
import { getFeatureFlagReleaseState } from '../../../utils/fines-section-permissions.utils';

const SINGLE_ASCII_CHARACTERS_PATTERN_VALIDATOR = patternValidator(SINGLE_ASCII_CHARACTERS, 'singleAsciiCharacters');
const ALPHANUMERIC_WITH_SPACES_PATTERN_VALIDATOR = patternValidator(
  ALPHANUMERIC_WITH_SPACES_PATTERN,
  'alphanumericTextPattern',
);
const NUMERIC_PATTERN_VALIDATOR = patternValidator(NUMERIC_PATTERN, 'numericalTextPattern');
const NON_WHITESPACE_REQUIRED_VALIDATOR = patternValidator(/\S/, 'required');
@Component({
  selector: 'app-fines-acc-minor-creditor-add-amend-convert-form',
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    GovukButtonComponent,
    GovukCancelLinkComponent,
    GovukCheckboxesComponent,
    GovukCheckboxesItemComponent,
    GovukCheckboxesConditionalComponent,
    GovukErrorSummaryComponent,
    GovukRadioComponent,
    GovukRadiosItemComponent,
    GovukSelectComponent,
    GovukTextInputComponent,
    CapitalisationDirective,
    TrimLeadingTrailingWhitespaceDirective,
    GovukRadiosConditionalComponent,
    GovukHeadingWithCaptionComponent,
  ],
  templateUrl: './fines-acc-minor-creditor-add-amend-convert-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesAccMinorCreditorAddAmendConvertFormComponent
  extends AbstractNestedFormBaseComponent
  implements OnInit, OnDestroy
{
  private readonly finesAccStore = inject(FinesAccountStore);
  private readonly globalStore = inject(GlobalStore);
  private bacsValidationRequired = false;
  protected override formSubmit = new EventEmitter<IFinesAccMinorCreditorAddAmendConvertForm>();
  protected readonly accountNumber = this.finesAccStore.getAccountNumber();
  protected readonly partyName = this.finesAccStore.party_name();

  @Output() public cancelRequested = new EventEmitter<void>();
  @Input({ required: false }) public initialFormData: IFinesAccMinorCreditorAddAmendConvertForm =
    FINES_ACC_MINOR_CREDITOR_ADD_AMEND_CONVERT_FORM;

  public override formControlErrorMessages: IAbstractFormControlErrorMessage = {};
  public readonly controls = FINES_ACC_MINOR_CREDITOR_ADD_AMEND_CONVERT_CONTROL_NAMES;
  public readonly creditorTypes = FINES_ACC_MINOR_CREDITOR_ADD_AMEND_CONVERT_CREDITOR_TYPES;
  public readonly titleOptions: IGovUkSelectOptions[] = FINES_MAC_TITLE_DROPDOWN_OPTIONS;
  public readonly individualConditionalId = 'facc_minor_creditor_creditor_type_individual_conditional';
  public readonly companyConditionalId = 'facc_minor_creditor_creditor_type_company_conditional';

  private get isR1A12Enabled(): boolean {
    return getFeatureFlagReleaseState(this.globalStore.featureFlags())[RELEASE_1A_1_2_FEATURE_FLAG] === true;
  }

  public get sortCodeHintText(): string {
    return 'Must be 6 digits long';
  }

  public override fieldErrors: IFinesAccMinorCreditorAddAmendConvertFieldErrors = {
    ...FINES_ACC_MINOR_CREDITOR_ADD_AMEND_CONVERT_FIELD_ERRORS,
  };

  /**
   * Checks if any of the specified controls have a value that should be considered for validation. Used to determine if the creditor details are sufficiently filled based on the selected creditor type.
   * @param controlNames The names of the form controls to check.
   * @returns True if any of the specified controls have a value, false otherwise.
   */
  private hasAnyControlValue(controlNames: readonly string[]): boolean {
    return controlNames.some((controlName) => this.hasValue(this.form.get(controlName)?.value));
  }

  /**
   * Validator function for minor creditor details. Ensures that the appropriate details are filled based on the selected creditor type.
   * @returns A ValidatorFn that checks the minor creditor details.
   */
  private minorCreditorDetailsValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      if (control.value === 'individual') {
        return this.hasAnyControlValue(FINES_ACC_MINOR_CREDITOR_ADD_AMEND_CONVERT_INDIVIDUAL_CONTROL_NAMES)
          ? null
          : { minorCreditorDetailsMissing: true };
      }

      if (control.value === 'company') {
        return this.hasAnyControlValue(FINES_ACC_MINOR_CREDITOR_ADD_AMEND_CONVERT_COMPANY_CONTROL_NAMES)
          ? null
          : { minorCreditorDetailsMissing: true };
      }

      return null;
    };
  }

  /**
   * Builds detached individual creditor detail controls for the nested-form helpers.
   */
  private buildIndividualControls(): FormGroup {
    return new FormGroup({
      [this.controls.title]: this.createFormControl([Validators.required]),
      [this.controls.forenames]: this.createFormControl([
        Validators.required,
        Validators.maxLength(20),
        SINGLE_ASCII_CHARACTERS_PATTERN_VALIDATOR,
      ]),
      [this.controls.surname]: this.createFormControl([
        Validators.required,
        Validators.maxLength(30),
        SINGLE_ASCII_CHARACTERS_PATTERN_VALIDATOR,
      ]),
    });
  }

  /**
   * Builds detached company creditor detail controls for the nested-form helpers.
   */
  private buildCompanyControls(): FormGroup {
    return new FormGroup({
      [this.controls.companyName]: this.createFormControl([
        Validators.required,
        Validators.maxLength(50),
        SINGLE_ASCII_CHARACTERS_PATTERN_VALIDATOR,
      ]),
    });
  }

  /**
   * Creates a control whose validators run only when the amendment will submit BACS details.
   *
   * @param validators - The rules to apply when BACS validation is required.
   * @returns The control with conditional validation.
   */
  private createBacsControl(validators: ValidatorFn[]): FormControl {
    const validate = Validators.compose(validators);
    return this.createFormControl([(control) => (this.bacsValidationRequired && validate ? validate(control) : null)]);
  }

  /**
   * Builds detached BACS payment detail controls for the nested-form helpers.
   */
  private buildPaymentDetailControls(): FormGroup {
    this.fieldErrors.facc_minor_creditor_bank_account_number = {
      ...FINES_ACC_MINOR_CREDITOR_ADD_AMEND_CONVERT_FIELD_ERRORS.facc_minor_creditor_bank_account_number,
      ...(this.isR1A12Enabled ? BANK_ACCOUNT_NUMBER_FIELD_ERRORS : {}),
    };

    const sortCodeValidators = this.isR1A12Enabled
      ? [Validators.required, sortCodeValidator]
      : [Validators.required, Validators.minLength(6), Validators.maxLength(6), NUMERIC_PATTERN_VALIDATOR];

    return new FormGroup({
      [this.controls.bankAccountName]: this.createBacsControl([
        Validators.required,
        NON_WHITESPACE_REQUIRED_VALIDATOR,
        Validators.maxLength(18),
        SINGLE_ASCII_CHARACTERS_PATTERN_VALIDATOR,
      ]),
      [this.controls.bankSortCode]: this.createBacsControl(sortCodeValidators),
      [this.controls.bankAccountNumber]: this.createBacsControl([
        Validators.required,
        Validators.minLength(6),
        Validators.maxLength(8),
        NUMERIC_PATTERN_VALIDATOR,
      ]),
      [this.controls.bankAccountReference]: this.createBacsControl([
        Validators.required,
        NON_WHITESPACE_REQUIRED_VALIDATOR,
        Validators.maxLength(18),
      ]),
    });
  }

  /**
   * Adds a detached group to the form and optionally patches resolved state into the new controls.
   */
  private addRepopulatedControls(
    controlsGroup: FormGroup,
    formData?: IFinesAccMinorCreditorAddAmendConvertState,
  ): void {
    this.addControlsToNestedFormGroup(controlsGroup);

    if (formData) {
      this.rePopulateForm(formData);
    }
  }

  /**
   * Sets up listeners for active creditor detail controls so the creditor type summary validation updates as details are entered.
   * @param controlsGroup The active creditor detail controls.
   */
  private setupCreditorDetailValidationListeners(controlsGroup: FormGroup): void {
    this.subscribeValidation(() => this.updateCreditorTypeValidity(), ...Object.values(controlsGroup.controls));
  }

  /**
   * Resets all error messages to their initial state after dynamic controls have changed.
   */
  private resetErrorMessages(): void {
    this.clearAllErrorMessages();
    this.setInitialErrorMessages();
  }

  /**
   * Adds individual creditor detail controls with their validators.
   */
  private addIndividualControls(formData?: IFinesAccMinorCreditorAddAmendConvertState): void {
    const controlsGroup = this.buildIndividualControls();

    this.addRepopulatedControls(controlsGroup, formData);
    this.setupCreditorDetailValidationListeners(controlsGroup);
  }

  /**
   * Adds company creditor detail controls with their validators.
   */
  private addCompanyControls(formData?: IFinesAccMinorCreditorAddAmendConvertState): void {
    const controlsGroup = this.buildCompanyControls();

    this.addRepopulatedControls(controlsGroup, formData);
    this.setupCreditorDetailValidationListeners(controlsGroup);
  }

  /**
   * Adds BACS payment detail controls with their validators.
   */
  private addPaymentDetailControls(formData?: IFinesAccMinorCreditorAddAmendConvertState): void {
    this.addRepopulatedControls(this.buildPaymentDetailControls(), formData);
  }

  /**
   * Updates the validity of the creditor type control. This is typically called after changes to individual or company creditor details to ensure that the creditor type control reflects the current state of the form.
   */
  private updateCreditorTypeValidity(): void {
    this.form.get(this.controls.creditorType)?.updateValueAndValidity({ onlySelf: true, emitEvent: false });
  }

  /**
   * Handles changes to the creditor type by replacing the active creditor detail controls.
   * @param selectedType The selected creditor type, either 'individual' or 'company'.
   * @param formData The initial form data to patch into newly-added controls.
   */
  private handleCreditorTypeChange(
    selectedType: string | null,
    formData?: IFinesAccMinorCreditorAddAmendConvertState,
  ): void {
    this.removeControlsFromNestedFormGroup(this.buildIndividualControls());
    this.removeControlsFromNestedFormGroup(this.buildCompanyControls());

    const isIndividual = selectedType === 'individual';
    const isCompany = selectedType === 'company';

    if (isIndividual) {
      this.addIndividualControls(formData);
    }

    if (isCompany) {
      this.addCompanyControls(formData);
    }

    this.updateCreditorTypeValidity();
  }

  /**
   * Handles changes to payment details by replacing the active BACS controls.
   * @param hasPaymentDetails Whether the payment details are provided.
   * @param formData The initial form data to patch into newly-added controls.
   */
  private handlePaymentDetailsChange(
    hasPaymentDetails: boolean,
    formData?: IFinesAccMinorCreditorAddAmendConvertState,
  ): void {
    this.removeControlsFromNestedFormGroup(this.buildPaymentDetailControls());

    if (hasPaymentDetails) {
      this.addPaymentDetailControls(formData);
    }
  }

  /**
   * Revalidates the full BACS group when the requirement to submit BACS details changes.
   * Saved BACS values can remain as they are during an unrelated edit. Suppress validation
   * events so recalculating validity does not trigger this check again.
   */
  private updateBacsValidation(): void {
    const formData: IFinesAccMinorCreditorAddAmendConvertState = this.form.getRawValue();
    const shouldValidate =
      formData.facc_minor_creditor_pay_by_bacs === true &&
      hasMinorCreditorPaymentChanged(this.initialFormData.formData, formData, this.isR1A12Enabled);

    if (this.bacsValidationRequired === shouldValidate) {
      return;
    }

    this.bacsValidationRequired = shouldValidate;
    for (const name of FINES_ACC_MINOR_CREDITOR_ADD_AMEND_CONVERT_BACS_CONTROL_NAMES) {
      this.form.get(name)?.updateValueAndValidity({ onlySelf: true, emitEvent: false });
    }
    this.form.updateValueAndValidity({ emitEvent: false });
  }

  /**
   * Sets up dynamic validation for the form controls based on changes to the creditor type and payment details.
   * Rechecks whether BACS validation is required as the form values change.
   */
  private setupDynamicValidation(): void {
    this.subscribeValidation(() => {
      this.handleCreditorTypeChange(this.form.get(this.controls.creditorType)?.value ?? null);
      this.resetErrorMessages();
    }, this.form.get(this.controls.creditorType));

    this.subscribeValidation(() => {
      this.handlePaymentDetailsChange(this.form.get(this.controls.payByBacs)?.value === true);
      this.resetErrorMessages();
    }, this.form.get(this.controls.payByBacs));

    this.subscribeValidation(() => this.updateBacsValidation(), this.form);
  }

  /**
   * Creates the minor creditor amend form controls from the resolved initial form data.
   */
  private setupForm(): void {
    const { formData } = this.initialFormData;

    this.form = new FormGroup({
      [this.controls.creditorType]: this.createFormControl([Validators.required]),
      [this.controls.addressLine1]: this.createFormControl([
        Validators.maxLength(30),
        SINGLE_ASCII_CHARACTERS_PATTERN_VALIDATOR,
      ]),
      [this.controls.addressLine2]: this.createFormControl([
        Validators.maxLength(30),
        SINGLE_ASCII_CHARACTERS_PATTERN_VALIDATOR,
      ]),
      [this.controls.addressLine3]: this.createFormControl([
        Validators.maxLength(16),
        SINGLE_ASCII_CHARACTERS_PATTERN_VALIDATOR,
      ]),
      [this.controls.addressLine4]: this.createFormControl([
        Validators.maxLength(16),
        SINGLE_ASCII_CHARACTERS_PATTERN_VALIDATOR,
      ]),
      [this.controls.addressLine5]: this.createFormControl([
        Validators.maxLength(16),
        SINGLE_ASCII_CHARACTERS_PATTERN_VALIDATOR,
      ]),
      [this.controls.postCode]: this.createFormControl([
        Validators.maxLength(8),
        ALPHANUMERIC_WITH_SPACES_PATTERN_VALIDATOR,
      ]),
      [this.controls.payByBacs]: new FormControl(formData.facc_minor_creditor_pay_by_bacs ?? false),
    });

    this.rePopulateForm({
      ...formData,
      [this.controls.payByBacs]: formData.facc_minor_creditor_pay_by_bacs ?? false,
    });
    this.updateControl(this.controls.creditorType, [Validators.required, this.minorCreditorDetailsValidator()]);
    this.handleCreditorTypeChange(formData.facc_minor_creditor_creditor_type, formData);
    this.handlePaymentDetailsChange(formData.facc_minor_creditor_pay_by_bacs === true, formData);
    this.setupDynamicValidation();
    this.setInitialErrorMessages();
  }

  /**
   * Initialises the form before wiring up shared form behaviour.
   */
  public override ngOnInit(): void {
    this.setupForm();
    super.ngOnInit();
  }

  /**
   * Refreshes the BACS validation requirement before the shared submit handler checks form validity.
   *
   * @param event - The form submit event.
   */
  public override handleFormSubmit(event: SubmitEvent): void {
    this.updateBacsValidation();
    super.handleFormSubmit(event);
  }

  /**
   * Emits the cancel action so the routed parent can navigate while preserving guard state.
   */
  public handleCancel(): void {
    this.unsavedChanges.emit(this.hasUnsavedChanges());
    this.cancelRequested.emit();
  }
}

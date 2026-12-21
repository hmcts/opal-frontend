import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  OnChanges,
  output,
  SimpleChanges,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AbstractFormBaseComponent } from '@hmcts/opal-frontend-common/components/abstract/abstract-form-base';
import { GovukErrorSummaryComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-error-summary';
import {
  GovukRadioComponent,
  GovukRadiosItemComponent,
} from '@hmcts/opal-frontend-common/components/govuk/govuk-radio';
import { GovukTextAreaComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-text-area';
import { GovukButtonDirective } from '@hmcts/opal-frontend-common/directives/govuk-button';
import { FINES_FPU_RESOLUTION_DETAILS_MAX_LENGTH } from '../constants/fines-fpu-resolution-details-max-length.constant';
import { FINES_FPU_RESOLUTION_FIELD_ERRORS } from '../constants/fines-fpu-resolution-field-errors.constant';
import { FINES_FPU_RESOLUTION_OPTIONS } from '../constants/fines-fpu-resolution-options.constant';
import { IFinesFpuResolution } from '../interfaces/fines-fpu-resolution.interface';

@Component({
  selector: 'app-fines-fpu-resolution-form',
  imports: [
    ReactiveFormsModule,
    GovukErrorSummaryComponent,
    GovukRadioComponent,
    GovukRadiosItemComponent,
    GovukTextAreaComponent,
    GovukButtonDirective,
  ],
  templateUrl: './fines-fpu-resolution-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesFpuResolutionFormComponent extends AbstractFormBaseComponent implements OnChanges {
  protected readonly detailsLimit = FINES_FPU_RESOLUTION_DETAILS_MAX_LENGTH;
  protected readonly options = FINES_FPU_RESOLUTION_OPTIONS;
  protected override readonly fieldErrors = FINES_FPU_RESOLUTION_FIELD_ERRORS;
  protected readonly submitDisabled = computed(() => !this.referencesReady() || this.submitting());

  public readonly draftAccountId = input<number>();
  public readonly referencesReady = input.required<boolean>();
  public readonly submitting = input(false);
  public readonly resolutionSubmit = output<IFinesFpuResolution>();
  public override readonly form = new FormGroup({
    fpu_resolution_status: new FormControl<IFinesFpuResolution['outcome'] | null>(null, Validators.required),
    fpu_resolution_details: new FormControl('', { nonNullable: true }),
  });

  /** Clears the previous outcome's note when the selection changes and locks the form while saving. */
  constructor() {
    super();
    this.setInitialErrorMessages();
    const details = this.form.controls.fpu_resolution_details;
    const maxLength = Validators.maxLength(this.detailsLimit);
    this.form.controls.fpu_resolution_status.valueChanges.pipe(takeUntilDestroyed()).subscribe((outcome) => {
      details.setValidators(
        outcome === 'furtherAction' ? [Validators.required, Validators.pattern(/\S/u), maxLength] : maxLength,
      );
      details.reset('', { emitEvent: false });
      this.setInitialErrorMessages();
    });
    effect(() => {
      if (this.submitting()) {
        this.form.disable({ emitEvent: false });
      } else {
        this.form.enable({ emitEvent: false });
      }
    });
  }

  /**
   * Discards the previous ticket's selection, note and validation errors when the router reuses the form.
   *
   * @param changes - Input changes used to distinguish a switch of ticket from an update to its submitting state.
   */
  public ngOnChanges(changes: SimpleChanges): void {
    const idChange = changes['draftAccountId'];
    if (idChange && !idChange.firstChange) {
      this.form.reset();
      this.setInitialErrorMessages();
    }
  }

  /**
   * Validates the selected outcome and note once the ticket's reference lookups have settled.
   * Invalid submissions use the shared error summary. The parent clears the unsaved state on success.
   *
   * @param event - The form submission used by the shared validation handler.
   */
  public override handleFormSubmit(event: SubmitEvent): void {
    if (this.submitDisabled()) {
      return;
    }
    const { fpu_resolution_status: outcome, fpu_resolution_details: details } = this.form.getRawValue();
    if (!outcome || this.form.invalid) {
      super.handleFormSubmit(event);
      return;
    }
    this.setInitialErrorMessages();
    this.resolutionSubmit.emit({ outcome, details: details.trim() });
  }
}

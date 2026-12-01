import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  EventEmitter,
  inject,
  input,
  OnChanges,
  OnInit,
  Output,
  SimpleChanges,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { AbstractFormBaseComponent } from '@hmcts/opal-frontend-common/components/abstract/abstract-form-base';
import { IAbstractFormBaseForm } from '@hmcts/opal-frontend-common/components/abstract/abstract-form-base/interfaces';
import { GovukButtonComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-button';
import { GovukErrorSummaryComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-error-summary';
import { GovukTextInputComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-text-input';
import { FINES_SUSPENSE_ITEM_RESULTS_SEARCH_FIELD_ERRORS } from './constants/fines-suspense-item-results-search-field-errors.constant';
import { IFinesSuspenseItemResultsSearchFormState } from './interfaces/fines-suspense-item-results-search-form-state.interface';
import {
  createSuspenseItemReferenceControl,
  normaliseSuspenseItemReferenceControl,
} from '../../utils/fines-suspense-item-reference-control.utils';

@Component({
  selector: 'app-fines-suspense-item-results-search-form',
  imports: [ReactiveFormsModule, GovukButtonComponent, GovukErrorSummaryComponent, GovukTextInputComponent],
  templateUrl: './fines-suspense-item-results-search-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesSuspenseItemResultsSearchFormComponent
  extends AbstractFormBaseComponent
  implements OnInit, OnChanges
{
  private readonly destroyRef = inject(DestroyRef);

  protected override fieldErrors = FINES_SUSPENSE_ITEM_RESULTS_SEARCH_FIELD_ERRORS;

  @Output() protected override formSubmit = new EventEmitter<
    IAbstractFormBaseForm<IFinesSuspenseItemResultsSearchFormState>
  >();

  public readonly initialReference = input.required<string>();
  public readonly businessUnitName = input.required<string>();
  public readonly pending = input(false);

  /**
   * Builds the reference form and registers edit tracking before the shared warning subscriptions.
   * @returns Nothing.
   */
  private initialiseSearchForm(): void {
    this.form = new FormGroup({
      fsir_suspense_reference_number: createSuspenseItemReferenceControl(this.initialReference()),
    });
    this.setInitialErrorMessages();
    // Reset before the shared listener checks edits made after a valid submission.
    this.form.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.formSubmitted = false;
    });
  }

  /**
   * Loads the newly activated reference and clears previous submission and validation state.
   * @returns Nothing; emits false through unsavedChanges to clear the parent's warning.
   */
  private resetSearchForm(): void {
    this.form.reset({ fsir_suspense_reference_number: this.initialReference() });
    this.formSubmitted = false;
    this.setInitialErrorMessages();
    this.unsavedChanges.emit(false);
  }

  /**
   * Ignores pending submissions; otherwise normalises the reference before shared validation.
   * @param event - The browser's form submission event.
   * @returns Nothing; the shared handler emits formSubmit only for a valid submission.
   */
  public override handleFormSubmit(event: SubmitEvent): void {
    // Ignore repeats before the shared submit handler can clear the leave warning.
    if (this.pending()) {
      event.preventDefault();
      return;
    }
    normaliseSuspenseItemReferenceControl(this.form.controls['fsir_suspense_reference_number']);
    super.handleFormSubmit(event);
  }

  /**
   * Initialises edit tracking before the shared base so later edits correctly raise the leave warning.
   * @returns Nothing.
   */
  public override ngOnInit(): void {
    this.initialiseSearchForm();
    super.ngOnInit();
  }

  /**
   * Resets an existing form when navigation supplies a different reference to the reused component.
   * @param changes - Input changes reported by Angular for this update.
   * @returns Nothing.
   */
  public ngOnChanges(changes: SimpleChanges): void {
    if (changes['initialReference'] && this.form) {
      this.resetSearchForm();
    }
  }
}

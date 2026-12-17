import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  OnInit,
  Output,
  SimpleChanges,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AbstractFormBaseComponent } from '@hmcts/opal-frontend-common/components/abstract/abstract-form-base';
import { IAbstractFormBaseFormErrorSummaryMessage } from '@hmcts/opal-frontend-common/components/abstract/interfaces';
import { CustomDeferredLiveRegionAnnouncement } from '@hmcts/opal-frontend-common/components/custom/custom-deferred-live-region-announcement';
import { GovukButtonDirective } from '@hmcts/opal-frontend-common/directives/govuk-button';
import { FINES_FPU_BUSINESS_UNIT_SELECTION } from '../constants/fines-fpu-to-publish-business-unit-selection.constant';
import { FinesFpuToPublishTableWrapperComponent } from './fines-fpu-to-publish-table-wrapper/fines-fpu-to-publish-table-wrapper.component';
import { IFinesFpuBusinessUnit } from '../../interfaces/fines-fpu-business-unit.interface';

@Component({
  selector: 'app-fines-fpu-to-publish-form',
  imports: [
    ReactiveFormsModule,
    CustomDeferredLiveRegionAnnouncement,
    GovukButtonDirective,
    FinesFpuToPublishTableWrapperComponent,
  ],
  templateUrl: './fines-fpu-to-publish-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesFpuToPublishFormComponent extends AbstractFormBaseComponent implements OnInit, OnChanges, OnDestroy {
  protected readonly businessUnitSelection = FINES_FPU_BUSINESS_UNIT_SELECTION;
  protected override fieldErrors = {
    [FINES_FPU_BUSINESS_UNIT_SELECTION.fieldId]: {
      required: { message: FINES_FPU_BUSINESS_UNIT_SELECTION.message, priority: 1 },
    },
  };

  @Input() public businessUnits: readonly IFinesFpuBusinessUnit[] = [];
  @Input() public selectedBusinessUnitIds: readonly number[] = [];
  @Input() public publishing = false;
  @Output() public readonly selectionChanged = new EventEmitter<number[]>();
  @Output() public readonly summaryErrorsChange = new EventEmitter<IAbstractFormBaseFormErrorSummaryMessage[]>();

  public override form = new FormGroup({
    [FINES_FPU_BUSINESS_UNIT_SELECTION.fieldId]: new FormControl<number[]>([], {
      nonNullable: true,
      validators: Validators.required,
    }),
  });

  private clearSelectionErrors(): void {
    const hadErrors = this.formErrorSummaryMessage?.length;
    this.clearAllErrorMessages();
    if (hadErrors) {
      this.summaryErrorsChange.emit(this.formErrorSummaryMessage);
    }
  }

  /**
   * Records checkbox interaction in the form and passes the selection to its parent.
   *
   * @param selectedBusinessUnitIds - The table's updated business unit selection.
   */
  protected handleSelectionChanged(selectedBusinessUnitIds: number[]): void {
    const selectedIds = [...selectedBusinessUnitIds];
    const selectionControl = this.form.controls[this.businessUnitSelection.fieldId];
    selectionControl.markAsDirty();
    selectionControl.setValue(selectedIds);
    this.clearSelectionErrors();
    this.selectionChanged.emit(selectedIds);
  }

  /**
   * Restores parent selections without treating refreshed data as user input.
   *
   * @param changes - Input changes supplied by Angular.
   */
  public ngOnChanges(changes: SimpleChanges): void {
    if (changes['selectedBusinessUnitIds']) {
      this.form.controls[this.businessUnitSelection.fieldId].setValue([...this.selectedBusinessUnitIds], {
        emitEvent: false,
      });
      this.clearSelectionErrors();
    }
  }

  public override handleFormSubmit(event: SubmitEvent): void {
    if (this.publishing) {
      return;
    }

    if (this.form.valid) {
      super.handleFormSubmit(event);
      return;
    }

    this.handleErrorMessages();
    this.summaryErrorsChange.emit(this.formErrorSummaryMessage);
  }

  /** Starts the inherited form value listener after initial selections have been restored. */
  public override ngOnInit(): void {
    this.clearAllErrorMessages();
    super.ngOnInit();
  }

  /** Disposes the inherited form subscriptions when the tab content is removed. */
  public override ngOnDestroy(): void {
    super.ngOnDestroy();
  }
}

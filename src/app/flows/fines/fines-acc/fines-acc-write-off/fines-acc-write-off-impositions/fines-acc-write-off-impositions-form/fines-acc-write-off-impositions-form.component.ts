import { ChangeDetectionStrategy, Component, EventEmitter, input, OnInit, output, viewChild } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AbstractFormBaseComponent } from '@hmcts/opal-frontend-common/components/abstract/abstract-form-base';
import { IAbstractFormBaseForm } from '@hmcts/opal-frontend-common/components/abstract/abstract-form-base/interfaces';
import { IAbstractFormControlErrorMessage } from '@hmcts/opal-frontend-common/components/abstract/interfaces';
import { GovukCancelLinkComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-cancel-link';
import { GovukErrorSummaryComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-error-summary';
import { GovukHeadingWithCaptionComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-heading-with-caption';
import { GovukButtonDirective } from '@hmcts/opal-frontend-common/directives/govuk-button';
import { MultiSelectRowIdentifier } from '@hmcts/opal-frontend-common/directives/moj-multi-select';
import { IOpalFinesAccountDefendantDetailsImposition } from '@services/fines/opal-fines-service/interfaces/opal-fines-account-defendant-details-imposition.interface';
import { FinesAccWriteOffImpositionsTableComponent } from '../fines-acc-write-off-impositions-table/fines-acc-write-off-impositions-table.component';

@Component({
  selector: 'app-fines-acc-write-off-impositions-form',
  imports: [
    FinesAccWriteOffImpositionsTableComponent,
    GovukButtonDirective,
    GovukCancelLinkComponent,
    GovukErrorSummaryComponent,
    GovukHeadingWithCaptionComponent,
    ReactiveFormsModule,
  ],
  templateUrl: './fines-acc-write-off-impositions-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesAccWriteOffImpositionsFormComponent extends AbstractFormBaseComponent implements OnInit {
  private readonly table = viewChild(FinesAccWriteOffImpositionsTableComponent);
  private initialSelection = new Set<number>();

  protected override fieldErrors = {
    selectedImpositionIds: {
      required: { message: 'Select 1 or more impositions', priority: 1 },
    },
  };
  protected override formSubmit = new EventEmitter<IAbstractFormBaseForm<{ selectedImpositionIds: number[] }>>();

  public readonly caption = input.required<string>();
  public readonly rows = input.required<readonly IOpalFinesAccountDefendantDetailsImposition[]>();
  public readonly initialIds = input.required<readonly number[]>();
  public readonly cancelRequested = output<void>();
  public override formControlErrorMessages: IAbstractFormControlErrorMessage = {};
  public override form = new FormGroup({
    selectedImpositionIds: new FormControl<number[]>([], { nonNullable: true, validators: Validators.required }),
  });

  private updateSelection(ids: number[]): void {
    this.form.controls.selectedImpositionIds.setValue(ids);
    if (ids.length && this.formControlErrorMessages['selectedImpositionIds']) {
      this.clearAllErrorMessages();
    }
  }

  protected override hasUnsavedChanges(): boolean {
    const ids = this.form.controls.selectedImpositionIds.value;
    return ids.length !== this.initialSelection.size || ids.some((id) => !this.initialSelection.has(id));
  }

  protected onToggleAll(checked: boolean): void {
    this.updateSelection(checked ? this.rows().map(({ imposition_id }) => imposition_id) : []);
  }

  protected onRowSelectionChange({ rowId, checked }: { rowId: MultiSelectRowIdentifier; checked: boolean }): void {
    const id = Number(rowId);
    const ids = new Set(this.form.controls.selectedImpositionIds.value);
    if (checked) {
      ids.add(id);
    } else {
      ids.delete(id);
    }
    this.updateSelection([...ids]);
  }

  public override scrollTo(fieldId: string): void {
    super.scrollTo(this.table()?.firstVisibleCheckboxId() ?? fieldId);
  }

  public override ngOnInit(): void {
    const eligibleIds = new Set(this.rows().map(({ imposition_id }) => imposition_id));
    this.initialSelection = new Set(this.initialIds().filter((id) => eligibleIds.has(id)));
    this.form.controls.selectedImpositionIds.setValue([...this.initialSelection]);
    super.ngOnInit();
  }
}

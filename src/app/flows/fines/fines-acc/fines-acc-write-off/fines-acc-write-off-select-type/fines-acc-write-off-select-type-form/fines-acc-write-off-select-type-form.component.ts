import { ChangeDetectionStrategy, Component, EventEmitter, OnInit, input, output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AbstractFormBaseComponent } from '@hmcts/opal-frontend-common/components/abstract/abstract-form-base';
import { IAbstractFormBaseForm } from '@hmcts/opal-frontend-common/components/abstract/abstract-form-base/interfaces';
import { IAbstractFormControlErrorMessage } from '@hmcts/opal-frontend-common/components/abstract/interfaces';
import { GovukCancelLinkComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-cancel-link';
import { GovukErrorSummaryComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-error-summary';
import { GovukHeadingWithCaptionComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-heading-with-caption';
import {
  GovukRadioComponent,
  GovukRadiosItemComponent,
} from '@hmcts/opal-frontend-common/components/govuk/govuk-radio';
import { GovukButtonDirective } from '@hmcts/opal-frontend-common/directives/govuk-button';
import { TFinesAccWriteOffType } from '../../types/fines-acc-write-off-type.type';

@Component({
  selector: 'app-fines-acc-write-off-select-type-form',
  imports: [
    ReactiveFormsModule,
    GovukButtonDirective,
    GovukCancelLinkComponent,
    GovukErrorSummaryComponent,
    GovukHeadingWithCaptionComponent,
    GovukRadioComponent,
    GovukRadiosItemComponent,
  ],
  templateUrl: './fines-acc-write-off-select-type-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesAccWriteOffSelectTypeFormComponent extends AbstractFormBaseComponent implements OnInit {
  protected override fieldErrors = {
    writeOffType: {
      required: { message: 'Select whether full or partial write-off', priority: 1 },
    },
  };
  protected override formSubmit = new EventEmitter<
    IAbstractFormBaseForm<{ writeOffType: TFinesAccWriteOffType | null }>
  >();

  public readonly caption = input.required<string>();
  public readonly initialType = input.required<TFinesAccWriteOffType | null>();
  public readonly cancelRequested = output<void>();
  public override formControlErrorMessages: IAbstractFormControlErrorMessage = {};
  public override form = new FormGroup({
    writeOffType: new FormControl<TFinesAccWriteOffType | null>(null, Validators.required),
  });

  protected override hasUnsavedChanges(): boolean {
    return this.form.controls.writeOffType.value !== this.initialType();
  }

  public override ngOnInit(): void {
    this.form.controls.writeOffType.setValue(this.initialType());
    super.ngOnInit();
  }
}

import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AbstractFormBaseComponent } from '@hmcts/opal-frontend-common/components/abstract/abstract-form-base';
import { IAbstractFormControlErrorMessage } from '@hmcts/opal-frontend-common/components/abstract/interfaces';
import { GovukCancelLinkComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-cancel-link';
import { GovukErrorSummaryComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-error-summary';
import { GovukHeadingWithCaptionComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-heading-with-caption';
import {
  GovukRadioComponent,
  GovukRadiosItemComponent,
} from '@hmcts/opal-frontend-common/components/govuk/govuk-radio';
import { GovukButtonDirective } from '@hmcts/opal-frontend-common/directives/govuk-button';
import { FINES_ACC_WRITE_OFF_ROUTING_PATHS } from '../../routing/constants/fines-acc-write-off-routing-paths.constant';
import { FinesAccountStore } from '../../stores/fines-acc.store';
import { getDefendantAccountRoute, getWriteOffImpositionsUrl } from '../fines-acc-write-off-navigation';
import { TFinesAccWriteOffType } from '../types/fines-acc-write-off-type.type';

@Component({
  selector: 'app-fines-acc-write-off-select-type',
  imports: [
    ReactiveFormsModule,
    GovukButtonDirective,
    GovukCancelLinkComponent,
    GovukErrorSummaryComponent,
    GovukHeadingWithCaptionComponent,
    GovukRadioComponent,
    GovukRadiosItemComponent,
  ],
  templateUrl: './fines-acc-write-off-select-type.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesAccWriteOffSelectTypeComponent extends AbstractFormBaseComponent {
  private readonly accountStore = inject(FinesAccountStore);
  private readonly currentRoute = inject(ActivatedRoute);
  private readonly writeOffRouter = inject(Router);

  protected readonly caption = computed(
    () => `${this.accountStore.account_number()} - ${this.accountStore.party_name()}`,
  );
  protected override fieldErrors = {
    writeOffType: {
      required: { message: 'Select whether full or partial write-off', priority: 1 },
    },
  };
  public override formControlErrorMessages: IAbstractFormControlErrorMessage = {};
  public override form = new FormGroup({
    writeOffType: new FormControl<TFinesAccWriteOffType | null>(this.accountStore.writeOffType(), Validators.required),
  });

  protected cancel(): void {
    const accountId = Number(this.currentRoute.snapshot.paramMap.get('accountId'));
    this.accountStore.setWriteOffType(null);
    void this.writeOffRouter.navigateByUrl(getWriteOffImpositionsUrl(this.writeOffRouter, accountId));
  }

  public override handleFormSubmit(event: SubmitEvent): void {
    super.handleFormSubmit(event);
    const type = this.form.controls.writeOffType.value;
    const accountId = Number(this.currentRoute.snapshot.paramMap.get('accountId'));
    if (!type || accountId !== this.accountStore.writeOffAccountId()) {
      return;
    }

    this.accountStore.setWriteOffType(type);
    const { root, amount, selectImpositions } = FINES_ACC_WRITE_OFF_ROUTING_PATHS;
    const destination = type === 'full' ? amount.replace(':type', type) : selectImpositions;
    void this.writeOffRouter.navigate([...getDefendantAccountRoute(accountId), root, ...destination.split('/')]);
  }
}

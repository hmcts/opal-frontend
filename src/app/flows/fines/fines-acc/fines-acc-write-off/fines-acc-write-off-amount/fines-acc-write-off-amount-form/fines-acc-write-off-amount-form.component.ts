import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, EventEmitter, input, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AbstractFormBaseComponent } from '@hmcts/opal-frontend-common/components/abstract/abstract-form-base';
import {
  IAbstractFormBaseFieldError,
  IAbstractFormBaseForm,
} from '@hmcts/opal-frontend-common/components/abstract/abstract-form-base/interfaces';
import { IAbstractFormControlErrorMessage } from '@hmcts/opal-frontend-common/components/abstract/interfaces';
import { CustomAccessibleMonetaryComponent } from '@hmcts/opal-frontend-common/components/custom/custom-accessible-monetary';
import { GovukCancelLinkComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-cancel-link';
import { GovukErrorSummaryComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-error-summary';
import { GovukHeadingWithCaptionComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-heading-with-caption';
import {
  GovukRadioComponent,
  GovukRadiosItemComponent,
} from '@hmcts/opal-frontend-common/components/govuk/govuk-radio';
import { GovukSelectComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-select';
import { GovukTableComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-table';
import { GovukTextAreaComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-text-area';
import { GovukTextInputPrefixSuffixComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-text-input-prefix-suffix';
import { GovukButtonDirective } from '@hmcts/opal-frontend-common/directives/govuk-button';
import { DateFormatPipe } from '@hmcts/opal-frontend-common/pipes/date-format';
import { amountValidator } from '@hmcts/opal-frontend-common/validators/amount';
import { IOpalFinesWriteOffCode } from '@services/fines/opal-fines-service/interfaces/opal-fines-write-off-code.interface';
import { takeUntil } from 'rxjs';
import { mapImpositionCreditor } from '../../../fines-acc-defendant-details/utils/fines-acc-imposition-creditor.utils';
import { FINES_ACC_WRITE_OFF_ROUTING_TITLES } from '../../../routing/constants/fines-acc-write-off-routing-titles.constant';
import { IFinesAccWriteOffAmountContext } from '../../interfaces/fines-acc-write-off-amount-context.interface';
import { getOutstandingImpositionBalance } from '../../utils/get-outstanding-imposition-balance.util';
import { TFinesAccWriteOffAmountFormData } from '../types/fines-acc-write-off-amount-form-data.type';
import {
  parseWriteOffAmountPence,
  writeOffAmountControlId,
  writeOffAmountError,
} from '../utils/fines-acc-write-off-amount.utils';

type Reason = 'ADMIN' | 'JUDICIAL';
type AmountControlId = ReturnType<typeof writeOffAmountControlId>;
type FormControls = {
  facc_write_off_reason: FormControl<Reason | null>;
  facc_write_off_category: FormControl<string>;
  facc_write_off_details: FormControl<string>;
} & Record<AmountControlId, FormControl<string>>;

const AMOUNT_ERRORS: IAbstractFormBaseFieldError = {
  required: { message: 'Enter an amount to write off', priority: 1 },
  nonPositive: { message: 'Amount must be greater than zero', priority: 2 },
  syntax: { message: 'Enter only numbers and decimal points', priority: 3 },
  precision: { message: 'Enter an amount with up to 2 decimal places', priority: 4 },
  balance: { message: 'Amount cannot be more than the remaining balance', priority: 5 },
};

@Component({
  selector: 'app-fines-acc-write-off-amount-form',
  imports: [
    CurrencyPipe,
    CustomAccessibleMonetaryComponent,
    DateFormatPipe,
    ReactiveFormsModule,
    RouterLink,
    GovukButtonDirective,
    GovukCancelLinkComponent,
    GovukErrorSummaryComponent,
    GovukHeadingWithCaptionComponent,
    GovukRadioComponent,
    GovukRadiosItemComponent,
    GovukSelectComponent,
    GovukTableComponent,
    GovukTextAreaComponent,
    GovukTextInputPrefixSuffixComponent,
  ],
  templateUrl: './fines-acc-write-off-amount-form.component.html',
  styleUrl: './fines-acc-write-off-amount-form.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesAccWriteOffAmountFormComponent extends AbstractFormBaseComponent {
  private readonly controls = new FormGroup<FormControls>({
    facc_write_off_reason: new FormControl<Reason | null>(null, Validators.required),
    facc_write_off_category: new FormControl('', {
      nonNullable: true,
      validators: ({ value }) => this.categoryError(value),
    }),
    facc_write_off_details: new FormControl('', {
      nonNullable: true,
      validators: ({ value }) =>
        !value.trim() ? { required: true } : [...value].length > 100 ? { length: true } : null,
    }),
  });

  private readonly sharedAmountValidator = amountValidator(18, 2);
  private readonly formValues = toSignal(this.controls.valueChanges, { initialValue: this.controls.value });

  protected override formSubmit = new EventEmitter<IAbstractFormBaseForm<TFinesAccWriteOffAmountFormData>>();
  protected override fieldErrors = {
    facc_write_off_reason: {
      required: { message: 'Select whether this is a judicial or admin write-off', priority: 1 },
    },
    facc_write_off_category: {
      admin: { message: 'Select an admin category', priority: 1 },
      judicial: { message: 'Select a judicial category', priority: 1 },
    },
    facc_write_off_details: {
      required: { message: 'Provide details', priority: 1 },
      length: { message: 'Details must be 100 characters or fewer', priority: 2 },
    },
  } as Record<string, IAbstractFormBaseFieldError>;

  protected readonly reason = toSignal(this.controls.controls.facc_write_off_reason.valueChanges, {
    initialValue: null,
  });
  protected readonly reasons = [
    { value: 'JUDICIAL', label: 'Judicial', id: 'facc_write_off_reason-judicial' },
    { value: 'ADMIN', label: 'Admin', id: 'facc_write_off_reason-admin' },
  ] as const;
  protected readonly titles = FINES_ACC_WRITE_OFF_ROUTING_TITLES.children;
  protected readonly categoryOptions = computed(() => {
    const reason = this.reason();
    return reason
      ? this.codesForReason(reason).map(({ reason_description, write_off_code_id }) => ({
          name: reason_description!,
          value: write_off_code_id,
        }))
      : [];
  });
  protected readonly rows = computed(() =>
    this.context().rows.map((row) => ({
      row,
      id: writeOffAmountControlId(row.imposition_id),
      balance: getOutstandingImpositionBalance(row),
      creditor: mapImpositionCreditor(row),
    })),
  );
  protected readonly fullBalance = computed(() =>
    Math.abs(this.context().heading.payment_state_summary.account_balance),
  );
  protected readonly partialTotal = computed(() => {
    const values = this.formValues();
    return this.rows().reduce((total, row) => {
      const amount = values[row.id] ?? '';
      return total + (writeOffAmountError(amount, row.balance) ? 0n : (parseWriteOffAmountPence(amount) ?? 0n));
    }, 0n);
  });
  protected readonly totalPounds = computed(() => this.partialTotal() / 100n);
  protected readonly totalPence = computed(() => String(this.partialTotal() % 100n).padStart(2, '0'));
  protected readonly detailsRemaining = computed(
    () => 100 - [...(this.formValues().facc_write_off_details ?? '')].length,
  );
  protected readonly detailsCount = computed(() => {
    const remaining = this.detailsRemaining();
    return remaining < 0
      ? `You are ${-remaining} ${remaining === -1 ? 'character' : 'characters'} over the limit`
      : `You have ${remaining} ${remaining === 1 ? 'character' : 'characters'} remaining`;
  });

  public readonly caption = input.required<string>();
  public readonly context = input.required<IFinesAccWriteOffAmountContext>();
  public readonly codes = input.required<readonly IOpalFinesWriteOffCode[]>();
  public readonly pending = input(false);
  public readonly submitUnavailable = input(false);
  public readonly cancelRequested = output<void>();

  public override formControlErrorMessages: IAbstractFormControlErrorMessage = {};
  public override formErrorSummaryMessage: AbstractFormBaseComponent['formErrorSummaryMessage'] = [];

  public override form: FormGroup<FormControls> = this.controls;

  constructor() {
    super();
    effect(() => this.syncRows(this.rows()));
    effect(() => {
      this.categoryOptions();
      this.form.controls.facc_write_off_category.updateValueAndValidity({ emitEvent: false });
    });
  }

  private codesForReason(reason: Reason): IOpalFinesWriteOffCode[] {
    return this.codes().filter(
      (entry) => entry.category === reason && entry.write_off_code_id.trim() && entry.reason_description?.trim(),
    );
  }

  private categoryError(code: string): ValidationErrors | null {
    const reason = this.form?.controls.facc_write_off_reason.value;
    if (!reason) return null;
    const options = this.codesForReason(reason);
    return !options.length || options.some(({ write_off_code_id }) => write_off_code_id === code)
      ? null
      : { [reason === 'ADMIN' ? 'admin' : 'judicial']: true };
  }

  private syncRows(rows: ReturnType<typeof this.rows>): void {
    const group: FormGroup = this.form;
    const existingIds = Object.keys(group.controls).filter((key): key is AmountControlId =>
      key.startsWith('facc_write_off_amount_'),
    );
    for (const id of existingIds) {
      if (!rows.some((row) => row.id === id)) {
        group.removeControl(id, { emitEvent: false });
        delete this.fieldErrors[id];
      }
    }
    for (const { id, balance, row } of rows) {
      const validator: ValidatorFn = (control) => {
        const error = writeOffAmountError(control.value, balance);
        return error ? { [error]: true } : this.sharedAmountValidator(control);
      };
      const control = this.form.controls[id] ?? new FormControl('', { nonNullable: true });
      control.setValidators(validator);
      control.updateValueAndValidity({ emitEvent: false });
      if (!this.form.controls[id]) this.form.addControl(id, control, { emitEvent: false });
      this.fieldErrors[id] ??= Object.fromEntries(
        Object.entries(AMOUNT_ERRORS).map(([key, error]) => [
          key,
          { ...error, message: `${error.message} - ${row.imposition_id}` },
        ]),
      );
    }
  }

  protected override hasUnsavedChanges(): boolean {
    return Object.values(this.form.getRawValue()).some(Boolean);
  }

  public override ngOnInit(): void {
    this.syncRows(this.rows());
    this.form.controls.facc_write_off_reason.valueChanges.pipe(takeUntil(this.ngUnsubscribe)).subscribe(() => {
      this.form.controls.facc_write_off_category.reset();
    });
    this.form.valueChanges.pipe(takeUntil(this.ngUnsubscribe)).subscribe(() => {
      if (this.formErrorSummaryMessage.length) this.handleErrorMessages();
    });
    super.ngOnInit();
  }

  public override handleFormSubmit(event: SubmitEvent): void {
    if (this.submitUnavailable() || (this.reason() && !this.categoryOptions().length)) return;
    super.handleFormSubmit(event);
  }

  public reset(): void {
    this.form.reset();
    this.clearAllErrorMessages();
  }
}

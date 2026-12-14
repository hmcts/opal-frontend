import { AbstractBackLinkBaseComponent } from '@hmcts/opal-frontend-common/components/abstract/abstract-back-link-base';
import { DOCUMENT } from '@angular/common';
import { FormControl, Validators, ReactiveFormsModule } from '@angular/forms';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { catchError, defaultIfEmpty, finalize, from, map, of, Subject, switchMap, takeUntil } from 'rxjs';
import {
  GovukRadioComponent,
  GovukRadiosItemComponent,
} from '@hmcts/opal-frontend-common/components/govuk/govuk-radio';
import { GovukErrorSummaryComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-error-summary';
import { UtilsService } from '@hmcts/opal-frontend-common/services/utils-service';
import { FinesMciCriminalAccountService } from '../services/fines-mci-criminal-account.service';
import {
  ChangeDetectionStrategy,
  OnInit,
  Component,
  computed,
  inject,
  signal,
  effect,
  DestroyRef,
  ChangeDetectorRef,
  ElementRef,
  ViewChild,
} from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { GovukCancelLinkComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-cancel-link';
import {
  GovukSummaryListComponent,
  GovukSummaryListRowComponent,
} from '@hmcts/opal-frontend-common/components/govuk/govuk-summary-list';
import {
  MojAlertComponent,
  MojAlertContentComponent,
  MojAlertIconComponent,
  MojAlertTextComponent,
} from '@hmcts/opal-frontend-common/components/moj/moj-alert';
import { DateFormatPipe } from '@hmcts/opal-frontend-common/pipes/date-format';
import { MonetaryPipe } from '@hmcts/opal-frontend-common/pipes/monetary';
import { FINES_PAYMENT_TERMS_TYPE_CODE_MAP } from '../../constants/fines-payment-terms-type-code-map.constant';
import { FINES_ROUTING_PATHS } from '../../routing/constants/fines-routing-paths.constant';
import { FINES_ACC_ROUTING_PATHS } from '../../fines-acc/routing/constants/fines-acc-routing-paths.constant';
import { FINES_ACC_DEFENDANT_ROUTING_PATHS } from '../../fines-acc/routing/constants/fines-acc-defendant-routing-paths.constant';
import { FINES_MCI_ROUTING_PATHS } from '../routing/constants/fines-mci-routing-paths.constant';
import { OPAL_FINES_CONFIGURATION_ITEMS } from '@services/fines/opal-fines-service/constants/opal-fines-configuration-items.constant';
import { FinesMciStore } from '../stores/fines-mci.store';
import {
  FINES_MCI_PAYMENT_CATEGORY_CRIMINAL_ACCOUNT_CONTENT,
  FINES_MCI_PAYMENT_CATEGORY_CRIMINAL_ACCOUNT_RESTRICTED_STATUS_WARNINGS,
} from './constants/fines-mci-payment-category-criminal-account-content.constant';

@Component({
  selector: 'app-fines-mci-payment-category-criminal-account',
  imports: [
    RouterLink,
    ReactiveFormsModule,
    GovukRadioComponent,
    GovukRadiosItemComponent,
    GovukErrorSummaryComponent,
    MojAlertComponent,
    MojAlertContentComponent,
    MojAlertIconComponent,
    MojAlertTextComponent,
    GovukCancelLinkComponent,
    GovukSummaryListComponent,
    GovukSummaryListRowComponent,
  ],
  providers: [DateFormatPipe, MonetaryPipe],
  templateUrl: './fines-mci-payment-category-criminal-account.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesMciPaymentCategoryCriminalAccountComponent extends AbstractBackLinkBaseComponent implements OnInit {
  private readonly store = inject(FinesMciStore);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly dateFormat = inject(DateFormatPipe);
  private readonly monetary = inject(MonetaryPipe);

  private readonly accountService = inject(FinesMciCriminalAccountService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly document = inject(DOCUMENT);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly utils = inject(UtilsService);
  private readonly cancelMasterRequest = new Subject<void>();
  private readonly accountId = toSignal(this.route.paramMap.pipe(map((params) => params.get('accountId'))), {
    initialValue: this.route.snapshot.paramMap.get('accountId'),
  });
  @ViewChild('errorSummary', { read: ElementRef }) private readonly errorSummary?: ElementRef<HTMLElement>;

  /** Uses the fresh at-a-glance status when supplied, falling back to the account header. */
  private readonly accountStatusCode = computed(
    () =>
      this.store.selectedCriminalAccountAtAGlance()?.account_status_code ??
      this.store.selectedCriminalAccountHeader()?.account_status_reference.account_status_code,
  );

  private readonly lastEnforcementAction = computed(() => {
    const action = this.store.selectedCriminalAccountAtAGlance()?.enforcement_status?.last_enforcement_action;
    return action
      ? [
          action.last_enforcement_action_title,
          action.last_enforcement_action_id ? `(${action.last_enforcement_action_id})` : null,
        ]
          .filter(Boolean)
          .join(' ')
      : null;
  });

  protected readonly businessUnitName = computed(() => this.store.businessUnit()?.business_unit_name ?? '—');
  protected readonly accountDetailsRoute = computed(() => [
    '/',
    FINES_ROUTING_PATHS.root,
    FINES_ACC_ROUTING_PATHS.root,
    FINES_ACC_ROUTING_PATHS.children.defendant,
    this.store.selectedCriminalAccount()?.defendant_account_id,
    FINES_ACC_DEFENDANT_ROUTING_PATHS.children.details,
  ]);

  /** Builds display rows from fresh details, sorting aliases without mutating the stored response. */
  protected readonly rows = computed(() => {
    const account = this.store.selectedCriminalAccountAtAGlance();
    const party = account?.party_details;
    const individual = party?.individual_details;
    const organisation = party?.organisation_details;
    const isCompany = party?.organisation_flag;
    const aliases = isCompany ? organisation?.organisation_aliases : individual?.individual_aliases;
    const aliasNames = [...(aliases ?? [])]
      .sort((a, b) => a.sequence_number - b.sequence_number)
      .map((alias) =>
        'organisation_name' in alias
          ? alias.organisation_name
          : this.joinName([alias.forenames, alias.surname?.toUpperCase()]),
      );
    const terms = account?.payment_terms;
    const paymentTermsCode = terms?.payment_terms_type?.payment_terms_type_code;
    const lumpSumPlusInstalments =
      paymentTermsCode === FINES_PAYMENT_TERMS_TYPE_CODE_MAP.lumpSumPlusInstalments &&
      (terms?.lump_sum_amount ?? 0) > 0;
    const instalmentBased =
      paymentTermsCode === FINES_PAYMENT_TERMS_TYPE_CODE_MAP.instalmentsOnly || lumpSumPlusInstalments;
    const address = account?.address;
    const notes = account?.comments_and_notes;
    const balance =
      account?.account_balance ?? this.store.selectedCriminalAccountHeader()?.payment_state_summary.account_balance;
    const rows = [
      { label: 'Account number', values: [account?.account_number] },
      {
        label: 'Name',
        values: [
          isCompany
            ? organisation?.organisation_name
            : this.joinName([individual?.title, individual?.forenames, individual?.surname?.toUpperCase()]),
        ],
      },
      { label: 'Aliases', values: aliasNames },
      ...(!isCompany ? [{ label: 'Date of birth', values: [this.formatDate(individual?.date_of_birth)] }] : []),
      {
        label: 'Address',
        values: [
          address?.address_line_1,
          address?.address_line_2,
          address?.address_line_3,
          address?.address_line_4,
          address?.address_line_5,
          address?.postcode,
        ],
      },
      {
        label: 'Balance',
        values: [typeof balance === 'number' && Number.isFinite(balance) ? this.monetary.transform(balance) : null],
      },
      { label: 'Enforcement action', values: [this.lastEnforcementAction()] },
      {
        label: 'Payment terms',
        values: [
          lumpSumPlusInstalments
            ? 'Lump sum plus instalments'
            : terms?.payment_terms_type?.payment_terms_type_display_name,
        ],
      },
      ...(instalmentBased
        ? [
            { label: 'Frequency', values: [terms?.instalment_period?.instalment_period_display_name] },
            { label: 'Instalments', values: [this.monetary.transform(terms?.instalment_amount)] },
          ]
        : []),
      { label: instalmentBased ? 'Start date' : 'Pay by date', values: [this.formatDate(terms?.effective_date)] },
      {
        label: 'Comments',
        values: [notes?.account_comment, notes?.free_text_note_1, notes?.free_text_note_2, notes?.free_text_note_3],
      },
    ];
    return rows.map((row) => ({
      ...row,
      id: row.label.toLowerCase().replaceAll(' ', '-'),
      values: row.values.filter((value) => !!value?.trim()),
    }));
  });

  protected readonly content = FINES_MCI_PAYMENT_CATEGORY_CRIMINAL_ACCOUNT_CONTENT;
  /**
   * Uses at-a-glance restriction data, falling back to the header for optional status and balance fields.
   * Restricted statuses take precedence over zero balance and business-unit enforcement inhibits.
   */
  protected readonly accountState = computed<{ available: boolean; warningMessage: string | null }>(() => {
    const account = this.store.selectedCriminalAccount();
    const atAGlance = this.store.selectedCriminalAccountAtAGlance();
    const header = this.store.selectedCriminalAccountHeader();
    const businessUnit = this.store.businessUnit();
    const statusCode = this.accountStatusCode();
    const accountId = this.accountId();

    if (!account || String(account.defendant_account_id) !== accountId || !atAGlance || !businessUnit || !statusCode) {
      return { available: false, warningMessage: null };
    }

    const statusWarning = FINES_MCI_PAYMENT_CATEGORY_CRIMINAL_ACCOUNT_RESTRICTED_STATUS_WARNINGS[statusCode];
    if (statusWarning) {
      return { available: true, warningMessage: statusWarning };
    }

    const balance = atAGlance.account_balance ?? header?.payment_state_summary.account_balance;
    if (typeof balance !== 'number' || !Number.isFinite(balance)) {
      return { available: false, warningMessage: null };
    }
    if (balance === 0) {
      return { available: true, warningMessage: this.content.zeroBalance };
    }

    const lastEnforcementActionId = atAGlance.enforcement_status?.last_enforcement_action?.last_enforcement_action_id;
    const inhibitedEnforcementActionIds =
      businessUnit.configuration_items.find(
        (item) => item.item_name === OPAL_FINES_CONFIGURATION_ITEMS.resultsToInhibitPayments,
      )?.item_values ?? [];
    if (lastEnforcementActionId && inhibitedEnforcementActionIds.includes(lastEnforcementActionId)) {
      return {
        available: true,
        warningMessage: `${this.content.inhibitedEnforcementAction} ${this.lastEnforcementAction()}`,
      };
    }

    return { available: true, warningMessage: null };
  });
  protected readonly heading = computed(() => {
    const state = this.accountState();
    if (!state.available) return this.content.unavailable;
    return state.warningMessage ? this.content.cannotPay : this.content.success;
  });

  protected readonly nextStep = new FormControl<'master' | 'suspense' | null>(null, Validators.required);
  protected readonly nextStepError = signal<string | null>(null);
  protected readonly isLoadingMaster = signal(false);
  protected readonly isConsolidatedChild = computed(
    () => this.accountState().available && this.accountStatusCode() === 'CS',
  );
  protected readonly consolidatedErrors = computed(() => {
    const message = this.nextStepError();
    return message ? [{ fieldId: 'fines-mci-consolidated-next-step', message }] : [];
  });

  /** Resets choices when the routed account changes and cancels master loading when the user changes their choice. */
  constructor() {
    super();
    effect(() => {
      this.accountId();
      // A route-driven reset must not cancel the master navigation that changed the account.
      this.nextStep.reset(null, { emitEvent: false });
      this.nextStepError.set(null);
    });
    this.nextStep.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      this.cancelMasterRequest.next();
      this.nextStepError.set(null);
    });
  }

  /** Joins available name parts without displaying spaces for missing data. */
  private joinName(parts: (string | null | undefined)[]): string {
    return parts.filter((part) => !!part?.trim()).join(' ');
  }

  /** Supports the ISO API date format and the day-first format used by existing account details. */
  private formatDate(value: string | null | undefined): string {
    return value
      ? this.dateFormat.transform(value, value.includes('/') ? 'dd/MM/yyyy' : 'yyyy-MM-dd', 'dd MMMM yyyy')
      : '—';
  }

  /** Renders and focuses the summary using the search-results validation pattern. */
  private focusConsolidatedError(): void {
    this.changeDetector.detectChanges();
    this.errorSummary?.nativeElement.querySelector<HTMLElement>('.govuk-error-summary')?.focus();
    this.utils.scrollToTop();
  }

  /**
   * Loads the master and replaces the child history entry so browser Back returns to the search results.
   * Restores the child if navigation fails or is cancelled. Failed loads retain the child and scroll
   * to the global error banner; choice changes, Back, Cancel and destruction unsubscribe pending work.
   */
  private loadMasterAccount(): void {
    const child = this.store.selectedCriminalAccount()!;
    const childDetails = this.store.selectedCriminalAccountAtAGlance()!;
    const childHeader = this.store.selectedCriminalAccountHeader();
    let masterId: string | number | null = null;
    this.isLoadingMaster.set(true);
    this.accountService
      .loadMasterAccountDetails(child)
      .pipe(
        switchMap(() => {
          const master = this.store.selectedCriminalAccount()!;
          masterId = master.defendant_account_id;
          return from(
            this.router.navigate(
              [FINES_MCI_ROUTING_PATHS.children.account, masterId, master.organisation_flag ? 'company' : 'individual'],
              { relativeTo: this.route.parent, replaceUrl: true },
            ),
          );
        }),
        catchError(() => of(false)),
        defaultIfEmpty(false),
        finalize(() => this.isLoadingMaster.set(false)),
        takeUntil(this.cancelMasterRequest),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((navigated) => {
        if (navigated) return;
        if (masterId !== null && this.store.selectedCriminalAccount()?.defendant_account_id === masterId) {
          this.store.setSelectedCriminalAccount(child);
          this.store.setSelectedCriminalAccountAtAGlance(childDetails);
          if (childHeader) this.store.setSelectedCriminalAccountHeader(childHeader);
        }
        // Shared HTTP handling owns failed-load feedback, as on Search Results.
        this.utils.scrollToTop();
      });
  }

  /** Opens Suspense Details and discards criminal payment state after successful navigation. */
  private navigateToSuspenseDetails(): void {
    void this.router
      .navigate([
        '/',
        FINES_ROUTING_PATHS.root,
        FINES_MCI_ROUTING_PATHS.root,
        FINES_MCI_ROUTING_PATHS.children.create,
        FINES_MCI_ROUTING_PATHS.children.till,
        FINES_MCI_ROUTING_PATHS.children.suspenseDetails,
      ])
      .then((navigated) => {
        if (navigated) {
          this.store.setDraftJourney('suspense');
          this.store.resetCriminalSearch();
        }
      });
  }

  /** Focuses the choice from its validation-summary link. */
  protected focusNextStep(): void {
    this.document.getElementById('fines-mci-consolidated-next-step')?.focus();
  }

  /**
   * Validates the consolidated-account choice, focusing the error summary when no option is selected.
   * Starts master loading or opens Suspense Details, ignoring duplicate submissions
   * while a master load is pending.
   *
   * @param event The Next steps form submission, whose default browser navigation is prevented.
   */
  protected continueConsolidated(event: Event): void {
    event.preventDefault();
    if (!this.isConsolidatedChild() || this.isLoadingMaster()) return;
    if (this.nextStep.invalid) {
      this.nextStepError.set(this.content.nextStepRequired);
      this.focusConsolidatedError();
      return;
    }
    if (this.nextStep.value === 'suspense') {
      this.navigateToSuspenseDetails();
      return;
    }
    this.loadMasterAccount();
  }

  /** Returns to the submitted search results, retaining the search criteria. */
  protected navigateBack(): void {
    this.cancelMasterRequest.next();
    void this.router.navigate([FINES_MCI_ROUTING_PATHS.children.matches], { relativeTo: this.route.parent });
  }

  /** Continues only while the selected account remains eligible for payment. */
  protected confirm(): void {
    const { available, warningMessage } = this.accountState();
    if (!available || warningMessage) {
      return;
    }
    void this.router.navigate(
      [FINES_MCI_ROUTING_PATHS.children.paymentDetails, this.route.snapshot.paramMap.get('accountId')],
      { relativeTo: this.route.parent },
    );
  }

  /** Opens Suspense Details for a restricted account when Pay into suspense is selected. */
  protected payIntoSuspense(): void {
    const state = this.accountState();
    if (!state.available || !state.warningMessage || this.isConsolidatedChild()) return;
    this.navigateToSuspenseDetails();
  }

  /** Clears the payment draft and search only after returning to Till Details successfully. */
  protected handleCancel(): void {
    this.cancelMasterRequest.next();
    void this.router
      .navigate([
        '/',
        FINES_ROUTING_PATHS.root,
        FINES_MCI_ROUTING_PATHS.root,
        FINES_MCI_ROUTING_PATHS.children.create,
        FINES_MCI_ROUTING_PATHS.children.till,
        FINES_MCI_ROUTING_PATHS.children.details,
      ])
      .then((navigated) => {
        if (navigated) {
          this.store.setDraftJourney(null);
          this.store.resetCriminalSearch();
        }
      });
  }

  public ngOnInit(): void {
    this.setBackLinkAction({ onClick: () => this.navigateBack() });
  }
}

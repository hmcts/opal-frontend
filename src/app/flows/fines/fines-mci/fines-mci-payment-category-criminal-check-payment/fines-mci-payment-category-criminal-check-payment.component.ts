import { filter, take } from 'rxjs';
import { ChangeDetectionStrategy, Component, computed, HostListener, inject, OnDestroy, signal } from '@angular/core';
import { NavigationCancel, NavigationEnd, NavigationError, Router } from '@angular/router';
import { CanDeactivateTypes } from '@hmcts/opal-frontend-common/guards/can-deactivate/types';
import { GovukSummaryCardListComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-summary-card-list';
import {
  MojAlertComponent,
  MojAlertContentComponent,
  MojAlertIconComponent,
  MojAlertTextComponent,
} from '@hmcts/opal-frontend-common/components/moj/moj-alert';
import { FINES_ROUTING_PATHS } from '@app/flows/fines/routing/constants/fines-routing-paths.constant';
import { FinesMciStore } from '../stores/fines-mci.store';
import { FINES_MCI_ROUTING_PATHS } from '../routing/constants/fines-mci-routing-paths.constant';
import { formatPounds, parsePoundsToPence } from '../fines-mci-create-till/utils/fines-mci-court-fee-payment.utils';

@Component({
  selector: 'app-fines-mci-payment-category-criminal-check-payment',
  imports: [
    GovukSummaryCardListComponent,
    MojAlertComponent,
    MojAlertContentComponent,
    MojAlertIconComponent,
    MojAlertTextComponent,
  ],
  templateUrl: './fines-mci-payment-category-criminal-check-payment.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesMciPaymentCategoryCriminalCheckPaymentComponent implements OnDestroy {
  private readonly router = inject(Router);
  private allowNavigation = false;
  private readonly tillPath = [
    '/',
    FINES_ROUTING_PATHS.root,
    FINES_MCI_ROUTING_PATHS.root,
    FINES_MCI_ROUTING_PATHS.children.create,
    FINES_MCI_ROUTING_PATHS.children.till,
  ];
  private readonly criminalPath = [
    ...this.tillPath,
    FINES_MCI_ROUTING_PATHS.children.payment,
    FINES_MCI_ROUTING_PATHS.children.category,
    FINES_MCI_ROUTING_PATHS.children.criminal,
  ];
  private readonly paidPence = computed(() => {
    const amount = this.store.criminalPayment()?.amount ?? '';
    return parsePoundsToPence(amount);
  });

  protected readonly store = inject(FinesMciStore);
  protected readonly isSaving = signal(false);
  protected readonly saveNavigationFailed = signal(false);

  protected readonly overpayment = computed(() => {
    const paid = this.paidPence();
    const balance =
      this.store.selectedCriminalAccountAtAGlance()?.account_balance ??
      this.store.selectedCriminalAccountHeader()?.payment_state_summary.account_balance ??
      this.store
        .tills()
        .flatMap((till) => till.payments)
        .find((payment) => payment.paymentId === this.store.editingPaymentId())?.accountBalance;
    if (paid === null || typeof balance !== 'number' || !Number.isFinite(balance)) return null;
    // Outstanding balances are negative; a positive resulting balance is an overpayment.
    const difference = paid + BigInt(Math.round(balance * 100));
    return difference > 0n ? formatPounds(difference, 2) : null;
  });

  protected readonly rows = computed(() => {
    const payment = this.store.criminalPayment();
    const paid = this.paidPence();
    if (!payment?.payerType || !payment.methodOfPayment || paid === null) return [];
    const account = this.store.selectedCriminalAccountAtAGlance();
    const selected = this.store.selectedCriminalAccount();
    const party = account?.party_details;
    const name = party?.organisation_flag
      ? party.organisation_details?.organisation_name
      : [party?.individual_details?.forenames, party?.individual_details?.surname?.toUpperCase()]
          .filter(Boolean)
          .join(' ');
    const fallbackName = selected?.organisation_flag
      ? selected.organisation_name
      : [selected?.defendant_firstnames, selected?.defendant_surname?.toUpperCase()].filter(Boolean).join(' ');
    const accountNumber = account?.account_number ?? selected?.account_number;
    const methods = {
      notesCoins: 'Notes and coins',
      postalOrder: 'Postal order',
      cheque: 'Cheque',
      creditTransfer: 'Credit transfer',
    };
    const reference =
      payment.methodOfPayment === 'postalOrder'
        ? payment.paymentReferencePostalOrder
        : payment.methodOfPayment === 'cheque'
          ? payment.paymentReferenceCheque
          : payment.methodOfPayment === 'creditTransfer'
            ? payment.paymentReferenceCreditTransfer
            : '';
    return [
      {
        label: 'Defendant',
        value: `${name || fallbackName || '—'}${accountNumber ? ` (${accountNumber})` : ''}`,
      },
      {
        label: 'Amount',
        value: `${paid < 0n ? '-' : ''}${formatPounds(paid < 0n ? -paid : paid, 2)}`,
      },
      {
        label: 'Payment received from',
        value: payment.payerType === 'defendant' ? 'Defendant' : 'Third party',
      },
      ...(payment.payerType === 'thirdParty' ? [{ label: 'Name', value: payment.thirdPartyName }] : []),
      { label: 'Method of payment', value: methods[payment.methodOfPayment] },
      ...(payment.methodOfPayment === 'creditTransfer' ? [{ label: 'Source', value: payment.source }] : []),
      { label: 'Payment reference', value: reference || '—' },
    ];
  });

  /** Opens the saved payment form, or confirms discarding the draft before changing defendant. */
  protected async change(label: string): Promise<void> {
    if (this.isSaving()) return;
    if (label === 'Defendant') {
      const navigated = await this.router
        .navigate([...this.criminalPath, FINES_MCI_ROUTING_PATHS.children.search])
        .catch(() => false);
      if (navigated) {
        this.store.resetCriminalSearch();
      }
      return;
    }
    this.allowNavigation = true;
    const navigated = await this.router
      .navigate([
        ...this.criminalPath,
        FINES_MCI_ROUTING_PATHS.children.paymentDetails,
        this.store.selectedCriminalAccount()?.defendant_account_id,
      ])
      .catch(() => false);
    if (!navigated) this.allowNavigation = false;
  }

  /** Returns to till details after confirming that the draft can be discarded. */
  protected async cancel(): Promise<void> {
    if (this.isSaving()) return;
    const navigated = await this.router
      .navigate([...this.tillPath, FINES_MCI_ROUTING_PATHS.children.details])
      .catch(() => false);
    if (navigated) {
      this.store.clearEditingPayment();
      this.store.setDraftJourney(null);
      this.store.resetCriminalSearch();
    }
  }

  /** Saves once and restores the draft if the chosen till page cannot be opened. */
  protected async save(destination: 'review' | 'add'): Promise<void> {
    if (this.isSaving()) return;
    this.isSaving.set(true);
    this.saveNavigationFailed.set(false);
    const paymentId = this.store.saveCriminalPayment();
    if (!paymentId) {
      this.isSaving.set(false);
      return;
    }
    this.allowNavigation = true;
    const path =
      destination === 'review'
        ? FINES_MCI_ROUTING_PATHS.children.details
        : FINES_MCI_ROUTING_PATHS.children.paymentCategory;
    const navigated = await this.router.navigate([...this.tillPath, path]).catch(() => false);
    if (navigated) {
      this.store.finishCriminalPaymentSave();
      this.store.resetCriminalSearch();
    } else {
      this.store.undoCriminalPaymentSave(paymentId);
      this.allowNavigation = false;
      this.saveNavigationFailed.set(true);
    }
    this.isSaving.set(false);
  }

  /** Lets the shared guard warn before leaving, while allowing payment amendments without a warning. */
  public canDeactivate(): CanDeactivateTypes {
    return this.allowNavigation || this.store.criminalPayment() === null;
  }

  /** Keeps browser unload protection while a payment draft is being checked. */
  @HostListener('window:beforeunload')
  public handleBeforeUnload(): boolean {
    return !this.isSaving() && this.store.criminalPayment() === null;
  }

  /** Discards an abandoned draft after navigation, preserving payment and defendant amendments. */
  public ngOnDestroy(): void {
    const navigation = this.router.currentNavigation();
    if (!navigation) return;
    const account = this.store.selectedCriminalAccount();
    const paymentDetailsUrl = account
      ? this.router
          .createUrlTree([
            ...this.criminalPath,
            FINES_MCI_ROUTING_PATHS.children.paymentDetails,
            account.defendant_account_id,
          ])
          .toString()
      : null;
    const searchUrl = this.router
      .createUrlTree([...this.criminalPath, FINES_MCI_ROUTING_PATHS.children.search])
      .toString();
    this.router.events
      .pipe(
        filter(
          (event) =>
            (event instanceof NavigationEnd || event instanceof NavigationCancel || event instanceof NavigationError) &&
            event.id === navigation.id,
        ),
        take(1),
      )
      .subscribe((event) => {
        if (
          event instanceof NavigationEnd &&
          ![paymentDetailsUrl, searchUrl].includes(event.urlAfterRedirects.split(/[?#]/)[0])
        ) {
          if (this.store.draftJourney() === 'criminal') this.store.setDraftJourney(null);
          this.store.setCriminalPayment(null);
        }
      });
  }
}

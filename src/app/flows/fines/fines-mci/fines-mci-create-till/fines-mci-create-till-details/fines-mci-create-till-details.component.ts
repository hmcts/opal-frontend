import { ChangeDetectionStrategy, Component, computed, HostListener, inject, OnDestroy } from '@angular/core';
import { NavigationExtras, Router } from '@angular/router';
import { FINES_ROUTING_PATHS } from '@app/flows/fines/routing/constants/fines-routing-paths.constant';
import { GovukBackLinkComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-back-link';
import { GovukButtonComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-button';
import {
  GovukSummaryListComponent,
  GovukSummaryListRowComponent,
} from '@hmcts/opal-frontend-common/components/govuk/govuk-summary-list';
import { CanDeactivateTypes } from '@hmcts/opal-frontend-common/guards/can-deactivate/types';
import { FINES_MCI_ROUTING_PATHS } from '../../routing/constants/fines-mci-routing-paths.constant';
import { FinesMciStore } from '../../stores/fines-mci.store';
import { formatPounds, parsePoundsToPence } from '../utils/fines-mci-court-fee-payment.utils';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { IOpalFinesCreateTillRequest } from '@services/fines/opal-fines-service/interfaces/opal-fines-create-till.interface';
import { firstValueFrom } from 'rxjs';
import { MojAlertIconComponent } from '@hmcts/opal-frontend-common/components/moj/moj-alert';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-fines-mci-create-till-details',
  imports: [
    GovukBackLinkComponent,
    GovukButtonComponent,
    GovukSummaryListComponent,
    GovukSummaryListRowComponent,
    MojAlertIconComponent,
  ],
  templateUrl: './fines-mci-create-till-details.component.html',
  styles: [
    '.fines-mci-overpayment { display: flex; align-items: center; gap: 10px; }',
    '.fines-mci-payment-row--overpaid .govuk-table__cell { border-bottom: 0; }',
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesMciCreateTillDetailsComponent implements OnDestroy {
  private allowIntendedNavigation = false;
  private destroyed = false;
  private navigationAttempt = 0;
  private readonly router = inject(Router);
  private readonly api = inject(OpalFines);
  protected readonly finesMciStore = inject(FinesMciStore);
  protected readonly payments = computed(() =>
    this.finesMciStore
      .tills()
      .flatMap((till) => till.payments)
      .filter((payment) => payment.journey === 'criminal' && payment.criminalPayment && payment.criminalAccount)
      .map((payment) => {
        const details = payment.criminalPayment!;
        const account = payment.criminalAccount!;
        const amount = parsePoundsToPence(details.amount);
        const balance = payment.accountBalance ?? account.account_balance;
        const excess =
          amount === null || balance === null || balance === undefined
            ? 0n
            : amount + BigInt(Math.round(balance * 100));
        const name = account.organisation_flag
          ? account.organisation_name
          : [account.defendant_firstnames, account.defendant_surname?.toUpperCase()].filter(Boolean).join(' ');
        return {
          id: payment.paymentId,
          name: `${name || '—'}${account.account_number ? ` (${account.account_number})` : ''}`,
          amount: amount === null ? '—' : formatPounds(amount, 2),
          amountPence: amount,
          receivedFrom: details.payerType === 'defendant' ? 'Defendant' : 'Third party',
          method: (
            {
              notesCoins: 'Notes and coins',
              cheque: 'Cheque',
              postalOrder: 'Postal order',
              creditTransfer: 'Credit transfer',
            } as const
          )[details.methodOfPayment!],
          overpayment: excess > 0n ? formatPounds(excess, 2) : null,
        };
      }),
  );
  protected readonly total = computed(() => {
    const payments = this.payments();
    if (payments.some((payment) => payment.amountPence === null)) return '—';
    return formatPounds(
      payments.reduce((sum, payment) => sum + payment.amountPence!, 0n),
      2,
    );
  });
  protected readonly isCreated = computed(() =>
    this.finesMciStore.tills().some((till) => till.tillId === this.finesMciStore.createdTillId()),
  );
  protected readonly isCreating = computed(() => this.finesMciStore.pendingTillId() !== null);
  protected readonly isOutcomeUnconfirmed = computed(() => this.finesMciStore.unconfirmedTillId() !== null);

  /** Allows navigation within the till flow only when no submission is pending. */
  private async navigateTo(path: string, extras?: NavigationExtras): Promise<boolean> {
    if (this.isCreating()) return false;
    const attempt = ++this.navigationAttempt;
    this.allowIntendedNavigation = true;
    const navigated = await this.router
      .navigate(
        [
          '/',
          FINES_ROUTING_PATHS.root,
          FINES_MCI_ROUTING_PATHS.root,
          FINES_MCI_ROUTING_PATHS.children.create,
          FINES_MCI_ROUTING_PATHS.children.till,
          path,
        ],
        extras,
      )
      .catch(() => false);
    if (!navigated && this.navigationAttempt === attempt) this.allowIntendedNavigation = false;
    return navigated;
  }

  /** Prevents leaving during submission or through an unintended route change. */
  public canDeactivate(): CanDeactivateTypes {
    return !this.isCreating() && (this.allowIntendedNavigation || this.isCreated());
  }

  /** Warns before closing or refreshing while a till is in progress. */
  @HostListener('window:beforeunload')
  public handleBeforeUnload(): boolean {
    return this.isCreated();
  }

  /** Returns to business unit selection without discarding the current selection. */
  public navigateBack(): void {
    void this.navigateTo(FINES_MCI_ROUTING_PATHS.children.selectBusinessUnit, {
      state: { preserveBusinessUnit: true },
    });
  }

  /** Opens payment category selection for another payment in the till. */
  public addPayment(): void {
    if (this.isCreating() || this.isCreated()) return;
    this.finesMciStore.clearEditingPayment();
    this.finesMciStore.resetCriminalSearch();
    void this.navigateTo(FINES_MCI_ROUTING_PATHS.children.paymentCategory);
  }

  /** Loads a saved criminal payment for amendment when it still exists in the till. */
  public async changePayment(paymentId: string): Promise<void> {
    if (this.isCreating() || this.isCreated()) return;
    const previousDraft = this.finesMciStore.captureCriminalEditDraft();
    if (!this.finesMciStore.editCriminalPayment(paymentId)) return;
    const attempt = this.navigationAttempt + 1;
    const navigated = await this.navigateTo(FINES_MCI_ROUTING_PATHS.children.checkPayment);
    if (!navigated && this.navigationAttempt === attempt) {
      this.finesMciStore.restoreCriminalEditDraft(paymentId, previousDraft);
    }
  }

  /** Opens confirmation for removing the selected payment. */
  public removePayment(paymentId: string): void {
    if (this.isCreating() || this.isCreated()) return;
    void this.navigateTo(FINES_MCI_ROUTING_PATHS.children.removePayment, { queryParams: { paymentId } });
  }

  /** Opens the browser print dialog for saving or printing the draft till. */
  public printTill(): void {
    window.print();
  }

  /** Locks and submits a complete draft once, recording success before attempting navigation. */
  public async createTill(): Promise<void> {
    if (this.isCreating() || this.isCreated()) return;
    const businessUnit = this.finesMciStore.businessUnit();
    const tills = this.finesMciStore.tills();
    const payments = tills.flatMap((till) => till.payments);
    if (
      !businessUnit ||
      !payments.length ||
      payments.some(
        (payment) =>
          !payment.criminalPayment ||
          parsePoundsToPence(payment.criminalPayment.amount) === null ||
          !payment.criminalAccount?.defendant_account_id,
      )
    )
      return;
    const tillId = tills[0].tillId;
    const methodNames = {
      notesCoins: 'Notes & Coins',
      cheque: 'Cheque',
      creditTransfer: 'Creditor Transfer',
      postalOrder: 'Postal Order',
    } as const;
    const payload: IOpalFinesCreateTillRequest = {
      business_unit_id: businessUnit.business_unit_id,
      payments_in: payments.map((payment) => {
        const details = payment.criminalPayment!;
        return {
          defendant_account_id: Number(payment.criminalAccount!.defendant_account_id),
          payment_details: {
            amount: details.amount,
            method: methodNames[details.methodOfPayment!],
            destination_type: 'Fines',
            allocation_type: 'FULL',
            additional_information: details.payerType === 'defendant' ? 'Defendant' : 'Third Party',
            ...(details.payerType === 'thirdParty' && { third_party_payer_name: details.thirdPartyName }),
          },
        };
      }),
    };
    if (!this.finesMciStore.beginTillCreation(tillId)) return;
    try {
      await firstValueFrom(this.api.createTill(payload));
      this.finesMciStore.markTillCreated(tillId);
    } catch (error) {
      // A missing acknowledgement can follow a committed POST. Only explicit client rejections release the draft.
      if (error instanceof HttpErrorResponse && [400, 401, 403, 404, 405, 415, 422].includes(error.status)) {
        this.finesMciStore.releaseTillCreation(tillId);
      } else {
        this.finesMciStore.markTillCreationUnconfirmed(tillId);
      }
    }
    if (!this.destroyed && this.isCreated()) await this.returnToTillList();
  }

  /** Retries navigation after creation without posting the draft again. */
  public async returnToTillList(): Promise<void> {
    if (!this.isCreated()) return;
    const businessUnitName = this.finesMciStore.businessUnit()?.business_unit_name;
    try {
      const navigated = await this.router.navigate(
        ['/', FINES_ROUTING_PATHS.root, FINES_MCI_ROUTING_PATHS.root, FINES_MCI_ROUTING_PATHS.children.createAllocate],
        { state: { tillCreatedIn: businessUnitName } },
      );
      if (navigated) this.finesMciStore.reset();
    } catch {
      // The created draft remains in the store so navigation can be retried.
    }
  }

  /** Opens delete confirmation without following the link's default URL. */
  public cancel(event: Event): void {
    event.preventDefault();
    if (this.isCreating() || this.isCreated()) return;
    void this.navigateTo(FINES_MCI_ROUTING_PATHS.children.cancel);
  }

  /** Leaves the in-flight request to settle against its draft without navigating from a destroyed view. */
  public ngOnDestroy(): void {
    this.destroyed = true;
  }
}

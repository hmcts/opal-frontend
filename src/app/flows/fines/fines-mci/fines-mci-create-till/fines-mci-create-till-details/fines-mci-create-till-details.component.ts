import { ChangeDetectionStrategy, Component, computed, HostListener, inject, signal } from '@angular/core';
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
import { formatPounds } from '../utils/fines-mci-court-fee-payment.utils';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { IOpalFinesCreateTillRequest } from '@services/fines/opal-fines-service/interfaces/opal-fines-create-till.interface';
import { firstValueFrom } from 'rxjs';
import { MojAlertIconComponent } from '@hmcts/opal-frontend-common/components/moj/moj-alert';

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
export class FinesMciCreateTillDetailsComponent {
  private allowIntendedNavigation = false;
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
        const amount = BigInt(Math.round(Number(details.amount) * 100));
        const balance = payment.accountBalance ?? account.account_balance;
        const excess = balance === null || balance === undefined ? 0n : amount + BigInt(Math.round(balance * 100));
        const name = account.organisation_flag
          ? account.organisation_name
          : [account.defendant_firstnames, account.defendant_surname?.toUpperCase()].filter(Boolean).join(' ');
        return {
          id: payment.paymentId,
          name: `${name || '—'}${account.account_number ? ` (${account.account_number})` : ''}`,
          amount: formatPounds(amount, 2),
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
  protected readonly total = computed(() =>
    formatPounds(
      this.payments().reduce((sum, payment) => sum + payment.amountPence, 0n),
      2,
    ),
  );
  protected readonly isCreating = signal(false);
  protected readonly wasCreated = signal(false);
  protected readonly createFailed = signal(false);

  /** Allows navigation within the till flow while passing through any route state or query parameters. */
  private navigateTo(path: string, extras?: NavigationExtras): void {
    this.allowIntendedNavigation = true;
    void this.router.navigate(
      [
        '/',
        FINES_ROUTING_PATHS.root,
        FINES_MCI_ROUTING_PATHS.root,
        FINES_MCI_ROUTING_PATHS.children.create,
        FINES_MCI_ROUTING_PATHS.children.till,
        path,
      ],
      extras,
    );
  }

  /** Prevents leaving Till details except through one of its intended actions. */
  public canDeactivate(): CanDeactivateTypes {
    return this.allowIntendedNavigation;
  }

  /** Warns before closing or refreshing while a till is in progress. */
  @HostListener('window:beforeunload')
  public handleBeforeUnload(): boolean {
    return false;
  }

  /** Returns to business unit selection without discarding the current selection. */
  public navigateBack(): void {
    this.navigateTo(FINES_MCI_ROUTING_PATHS.children.selectBusinessUnit, { state: { preserveBusinessUnit: true } });
  }

  /** Opens payment category selection for another payment in the till. */
  public addPayment(): void {
    this.navigateTo(FINES_MCI_ROUTING_PATHS.children.paymentCategory);
  }

  /** Loads a saved criminal payment for amendment when it still exists in the till. */
  public changePayment(paymentId: string): void {
    if (!this.finesMciStore.editCriminalPayment(paymentId)) return;
    this.navigateTo(FINES_MCI_ROUTING_PATHS.children.checkPayment);
  }

  /** Opens confirmation for removing the selected payment. */
  public removePayment(paymentId: string): void {
    this.navigateTo(FINES_MCI_ROUTING_PATHS.children.removePayment, { queryParams: { paymentId } });
  }

  /** Opens the browser print dialog for saving or printing the draft till. */
  public printTill(): void {
    window.print();
  }

  /** Submits a complete till once and clears its draft only after successful navigation to the till list. */
  public async createTill(): Promise<void> {
    if (this.isCreating() || this.wasCreated()) return;
    const businessUnit = this.finesMciStore.businessUnit();
    const payments = this.finesMciStore.tills().flatMap((till) => till.payments);
    if (
      !businessUnit ||
      !payments.length ||
      payments.some((payment) => !payment.criminalPayment || !payment.criminalAccount?.defendant_account_id)
    )
      return;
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
            amount: Number(details.amount),
            method: methodNames[details.methodOfPayment!],
            destination_type: 'Fines',
            allocation_type: 'FULL',
            additional_information: details.payerType === 'defendant' ? 'Defendant' : 'Third Party',
            ...(details.payerType === 'thirdParty' && { third_party_payer_name: details.thirdPartyName }),
          },
        };
      }),
    };
    this.isCreating.set(true);
    this.createFailed.set(false);
    try {
      await firstValueFrom(this.api.createTill(payload));
      this.wasCreated.set(true);
      this.allowIntendedNavigation = true;
      const navigated = await this.router.navigate(
        ['/', FINES_ROUTING_PATHS.root, FINES_MCI_ROUTING_PATHS.root, FINES_MCI_ROUTING_PATHS.children.createAllocate],
        { state: { tillCreatedIn: businessUnit.business_unit_name } },
      );
      if (navigated) this.finesMciStore.reset();
    } catch {
      this.createFailed.set(true);
    } finally {
      this.isCreating.set(false);
    }
  }

  /** Opens delete confirmation without following the link's default URL. */
  public cancel(event: Event): void {
    event.preventDefault();
    this.navigateTo(FINES_MCI_ROUTING_PATHS.children.cancel);
  }
}

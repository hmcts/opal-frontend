import { ChangeDetectionStrategy, Component, computed, HostListener, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FINES_ROUTING_PATHS } from '@app/flows/fines/routing/constants/fines-routing-paths.constant';
import { CanDeactivateTypes } from '@hmcts/opal-frontend-common/guards/can-deactivate/types';
import { FINES_MCI_ROUTING_PATHS } from '../../routing/constants/fines-mci-routing-paths.constant';
import { FinesMciStore } from '../../stores/fines-mci.store';
import { formatPounds, parsePoundsToPence } from '../utils/fines-mci-court-fee-payment.utils';

@Component({
  selector: 'app-fines-mci-create-till-remove-payment',
  templateUrl: './fines-mci-create-till-remove-payment.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesMciCreateTillRemovePaymentComponent {
  private allowNavigation = false;
  private isNavigating = false;
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly store = inject(FinesMciStore);
  private readonly paymentId = this.route.snapshot.queryParamMap.get('paymentId');
  protected readonly payment = computed(() =>
    this.store
      .tills()
      .flatMap((till) => till.payments)
      .find((payment) => payment.paymentId === this.paymentId),
  );
  protected readonly summary = computed(() => {
    const saved = this.payment();
    if (saved?.journey !== 'criminal' || !saved.criminalPayment || !saved.criminalAccount) return null;

    const details = saved.criminalPayment;
    const account = saved.criminalAccount;
    const name = account.organisation_flag
      ? account.organisation_name
      : [account.defendant_firstnames, account.defendant_surname?.toUpperCase()].filter(Boolean).join(' ');
    const methods = {
      notesCoins: 'Notes and coins',
      cheque: 'Cheque',
      postalOrder: 'Postal order',
      creditTransfer: 'Credit transfer',
    } as const;
    const reference =
      details.methodOfPayment === 'cheque'
        ? details.paymentReferenceCheque
        : details.methodOfPayment === 'postalOrder'
          ? details.paymentReferencePostalOrder
          : details.methodOfPayment === 'creditTransfer'
            ? details.paymentReferenceCreditTransfer
            : '';
    const amount = parsePoundsToPence(details.amount);

    return {
      defendant: `${name || '—'}${account.account_number ? ` (${account.account_number})` : ''}`,
      amount: amount === null ? '—' : formatPounds(amount, 2),
      receivedFrom: details.payerType === 'defendant' ? 'Defendant' : 'Third party',
      method: details.methodOfPayment ? methods[details.methodOfPayment] : '—',
      reference: reference || '—',
    };
  });

  /** Allows only explicit page actions to leave without the shared unsaved-draft warning. */
  public canDeactivate(): CanDeactivateTypes {
    return this.allowNavigation || this.store.businessUnit() === null || this.store.createdTillId() !== null;
  }

  /** Warns before closing or refreshing while a till remains in memory. */
  @HostListener('window:beforeunload')
  public handleBeforeUnload(): boolean {
    return this.store.businessUnit() === null || this.store.createdTillId() !== null;
  }

  /** Returns to Till details without changing the selected payment. */
  protected async back(): Promise<boolean> {
    if (this.isNavigating) return false;
    this.isNavigating = true;
    this.allowNavigation = true;
    try {
      const navigated = await this.router.navigate([
        '/',
        FINES_ROUTING_PATHS.root,
        FINES_MCI_ROUTING_PATHS.root,
        FINES_MCI_ROUTING_PATHS.children.create,
        FINES_MCI_ROUTING_PATHS.children.till,
        FINES_MCI_ROUTING_PATHS.children.details,
      ]);
      if (!navigated) this.allowNavigation = false;
      return navigated;
    } catch {
      this.allowNavigation = false;
      return false;
    } finally {
      this.isNavigating = false;
    }
  }

  /** Removes a confirmed criminal payment only after Till details opens successfully. */
  protected async remove(): Promise<void> {
    const paymentId = this.paymentId;
    const canRemove = !!(paymentId && this.summary());
    if ((await this.back()) && canRemove && paymentId) this.store.removePayment(paymentId);
  }
}

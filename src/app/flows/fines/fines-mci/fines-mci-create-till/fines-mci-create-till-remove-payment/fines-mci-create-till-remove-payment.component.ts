import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FINES_ROUTING_PATHS } from '@app/flows/fines/routing/constants/fines-routing-paths.constant';
import { FINES_MCI_ROUTING_PATHS } from '../../routing/constants/fines-mci-routing-paths.constant';
import { FinesMciStore } from '../../stores/fines-mci.store';
import { formatPounds, parsePoundsToPence } from '../utils/fines-mci-court-fee-payment.utils';

@Component({
  selector: 'app-fines-mci-create-till-remove-payment',
  templateUrl: './fines-mci-create-till-remove-payment.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesMciCreateTillRemovePaymentComponent {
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

  /** Returns to Till details without changing the selected payment. */
  protected back(): void {
    void this.router.navigate([
      '/',
      FINES_ROUTING_PATHS.root,
      FINES_MCI_ROUTING_PATHS.root,
      FINES_MCI_ROUTING_PATHS.children.create,
      FINES_MCI_ROUTING_PATHS.children.till,
      FINES_MCI_ROUTING_PATHS.children.details,
    ]);
  }

  /** Removes the selected criminal payment only while its full summary is still available. */
  protected remove(): void {
    if (this.paymentId && this.summary()) this.store.removePayment(this.paymentId);
    this.back();
  }
}

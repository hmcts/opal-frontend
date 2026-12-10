import { ChangeDetectionStrategy, Component, HostListener, inject, signal } from '@angular/core';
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
import {
  FinesMciJourney,
  IFinesMciSuspensePayerDetails,
  IFinesMciSuspensePayment,
} from '../../stores/interfaces/fines-mci.interface';
import { formatPoundsFromDecimal } from '../utils/fines-mci-currency.utils';

@Component({
  selector: 'app-fines-mci-create-till-details',
  imports: [GovukBackLinkComponent, GovukButtonComponent, GovukSummaryListComponent, GovukSummaryListRowComponent],
  templateUrl: './fines-mci-create-till-details.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesMciCreateTillDetailsComponent {
  private allowIntendedNavigation = false;
  private readonly router = inject(Router);
  protected readonly finesMciStore = inject(FinesMciStore);
  protected readonly isOpeningPayment = signal(false);
  protected readonly editPaymentFailed = signal(false);

  /** Opens an MCI till page and restores leave protection if navigation fails. */
  private async navigateTo(path: string, extras?: NavigationExtras): Promise<boolean> {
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
    if (!navigated) this.allowIntendedNavigation = false;
    return navigated;
  }

  /** Formats a saved amount in pounds, or shows a dash when it is missing. */
  protected formatAmount(amount: string | undefined): string {
    return formatPoundsFromDecimal(amount);
  }

  /** Returns the label shown in the Category column for a payment journey. */
  protected paymentCategory(journey: FinesMciJourney): string {
    const categories: Record<FinesMciJourney, string> = {
      criminal: 'Criminal',
      courtFee: 'Court fee',
      suspense: 'Suspense',
    };
    return categories[journey];
  }

  /** Returns the label for who supplied a suspense payment. */
  protected receivedFrom(payerType: IFinesMciSuspensePayment['payerType'] | undefined): string {
    if (payerType === 'defendant') return 'Defendant';
    if (payerType === 'thirdParty') return '3rd party';
    return '—';
  }

  /** Returns the display name of a suspense payment method. */
  protected paymentMethod(method: IFinesMciSuspensePayment['methodOfPayment'] | undefined): string {
    if (!method) return '—';
    const methods: Record<NonNullable<IFinesMciSuspensePayment['methodOfPayment']>, string> = {
      notesCoins: 'Notes and coins',
      postalOrder: 'Postal order',
      cheque: 'Cheque',
      creditTransfer: 'Credit transfer',
    };
    return methods[method];
  }

  /** Returns the company or individual payer name, or a dash when no name was supplied. */
  protected payerName(payer: IFinesMciSuspensePayerDetails | null | undefined): string {
    return payer?.payerType === 'company'
      ? payer.companyName || '—'
      : [payer?.firstNames, payer?.lastName].filter(Boolean).join(' ') || '—';
  }

  /** Blocks navigation away from the till except through an action on this page. */
  public canDeactivate(): CanDeactivateTypes {
    return this.allowIntendedNavigation;
  }

  /** Prevents browser unload while the till is being created. */
  @HostListener('window:beforeunload')
  public handleBeforeUnload(): boolean {
    return false;
  }

  /** Returns to business unit selection while preserving the current choice. */
  public navigateBack(): void {
    void this.navigateTo(FINES_MCI_ROUTING_PATHS.children.selectBusinessUnit, {
      state: { preserveBusinessUnit: true },
    });
  }

  /** Starts a fresh payment draft after the payment category screen opens successfully. */
  public addPayment(): void {
    const destination = FINES_MCI_ROUTING_PATHS.children.paymentCategory;
    void this.navigateTo(destination, { state: { startNewPayment: true } }).then((navigated) => {
      if (navigated && this.router.url.split(/[?#]/)[0].endsWith(`/${destination}`)) {
        this.finesMciStore.discardSuspensePayment();
        this.finesMciStore.setDraftJourney(null);
      } else {
        this.allowIntendedNavigation = false;
      }
    });
  }

  /** Restores a saved suspense payment and opens its check page for amendment. */
  public changeSuspensePayment(paymentId: string): void {
    this.finesMciStore.editSuspensePayment(paymentId);
    void this.navigateTo(FINES_MCI_ROUTING_PATHS.children.checkSuspensePayment);
  }

  /** Opens the cancel journey after suppressing the link's default navigation. */
  public cancel(event: Event): void {
    event.preventDefault();
    void this.navigateTo(FINES_MCI_ROUTING_PATHS.children.cancel);
  }

  /** Opens a saved court fee for editing without changing the saved till entry. */
  public handleEditPayment(paymentId: string): void {
    if (this.isOpeningPayment()) return;
    const tillId = this.finesMciStore.tills()[0]?.tillId;
    const previous = {
      draftJourney: this.finesMciStore.draftJourney(),
      courtFeeDraft: this.finesMciStore.courtFeeDraft(),
      courtFeePaymentDetails: this.finesMciStore.courtFeePaymentDetails(),
      courtFeePaymentOrigin: this.finesMciStore.courtFeePaymentOrigin(),
      courtFeeSuspenseNote: this.finesMciStore.courtFeeSuspenseNote(),
      courtFeeReviewStarted: this.finesMciStore.courtFeeReviewStarted(),
      editingCourtFeePaymentId: this.finesMciStore.editingCourtFeePaymentId(),
    };
    if (!tillId || !this.finesMciStore.beginCourtFeePaymentEdit(tillId, paymentId)) {
      this.editPaymentFailed.set(true);
      return;
    }
    this.editPaymentFailed.set(false);
    this.isOpeningPayment.set(true);
    void this.navigateTo(FINES_MCI_ROUTING_PATHS.children.checkCourtFee).then((navigated) => {
      if (
        !navigated ||
        !this.router.url.split(/[?#]/)[0].endsWith(`/${FINES_MCI_ROUTING_PATHS.children.checkCourtFee}`)
      ) {
        if (this.finesMciStore.editingCourtFeePaymentId() === paymentId)
          this.finesMciStore.restoreCourtFeeDraftState(previous);
        this.editPaymentFailed.set(true);
        this.allowIntendedNavigation = false;
      }
      this.isOpeningPayment.set(false);
    });
  }
}

import { ChangeDetectionStrategy, Component, computed, inject, Input } from '@angular/core';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { IS_LEGACY_MODE_FEATURE_FLAG } from '@app/flows/fines/constants/environment-feature-flags.constant';
import { RELEASE_1B_1_1_FEATURE_FLAG } from '@app/flows/fines/constants/release-feature-flags.constant';
import { FINES_MAC_LANGUAGE_PREFERENCES_OPTIONS } from '../../../fines-mac/fines-mac-language-preferences/constants/fines-mac-language-preferences-options';
import { IFinesAccSummaryTabsContentStyles } from '../interfaces/fines-acc-summary-tabs-content-styles.interface';
import { FINES_ACC_SUMMARY_TABS_CONTENT_STYLES } from '../../constants/fines-acc-summary-tabs-content-styles.constant';
import { IOpalFinesAccountDefendantDetailsPaymentTermsLatest } from '@services/fines/opal-fines-service/interfaces/opal-fines-account-defendant-details-payment-terms-latest.interface';
import { GovukSummaryCardListComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-summary-card-list';
import {
  GovukSummaryListComponent,
  GovukSummaryListRowComponent,
} from '@hmcts/opal-frontend-common/components/govuk/govuk-summary-list';
import { FinesNotProvidedComponent } from '../../../components/fines-not-provided/fines-not-provided.component';
import { DateFormatPipe } from '@hmcts/opal-frontend-common/pipes/date-format';
import { MonetaryPipe } from '@hmcts/opal-frontend-common/pipes/monetary';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FINES_ACC_DEFENDANT_ROUTING_PATHS } from '../../routing/constants/fines-acc-defendant-routing-paths.constant';
import { FINES_ACC_PAYMENT_TERMS_AMEND_FRAGMENTS } from '../../fines-acc-payment-terms-amend/constants/fines-acc-payment-terms-amend-fragments.constant';
import { FINES_ACC_APR_ROUTING_PATHS } from '../../fines-acc-apr-manage/constants/fines-acc-apr-routing-paths.constant';
import { DateService } from '@hmcts/opal-frontend-common/services/date-service';
import {
  MojAlertComponent,
  MojAlertContentComponent,
  MojAlertIconComponent,
  MojAlertTextComponent,
} from '@hmcts/opal-frontend-common/components/moj/moj-alert';
import { PAYMENT_CARD_REQUESTED_TODAY_WARNING_MESSAGE } from './constants/fines-acc-defendant-details-payment-terms-tab-warning-message.constant';

@Component({
  selector: 'app-fines-acc-defendant-details-payment-terms-tab',
  imports: [
    FinesNotProvidedComponent,
    GovukSummaryListComponent,
    GovukSummaryListRowComponent,
    GovukSummaryCardListComponent,
    DateFormatPipe,
    MonetaryPipe,
    DatePipe,
    RouterLink,
    MojAlertComponent,
    MojAlertContentComponent,
    MojAlertIconComponent,
    MojAlertTextComponent,
  ],
  templateUrl: './fines-acc-defendant-details-payment-terms-tab.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesAccDefendantDetailsPaymentTermsTabComponent {
  private readonly router = inject(Router);
  private readonly activatedRoute = inject(ActivatedRoute);
  private readonly dateService = inject(DateService);
  private readonly globalStore = inject(GlobalStore);

  /**
   * Enables the payment card request warning when R1B 1.1 is enabled in legacy mode.
   */
  protected readonly paymentCardRequestWarningEnabled = computed(() => {
    const flags = this.globalStore.featureFlags() as Record<string, unknown>;
    return flags[RELEASE_1B_1_1_FEATURE_FLAG] === true && flags[IS_LEGACY_MODE_FEATURE_FLAG] === true;
  });

  @Input({ required: true }) tabData!: IOpalFinesAccountDefendantDetailsPaymentTermsLatest;
  @Input() hasAmendPaymentTermsPermission: boolean = false;
  @Input() accountAllowsPaymentTermsActions: boolean = false;
  @Input() canAmendPaymentTerms: boolean = false;
  @Input() amendPaymentTermsDeniedType: string = 'permission';
  @Input() canRequestPaymentCard: boolean = false;
  @Input() requestPaymentCardDeniedType: string = 'permission';
  @Input() bankingInterfacesEnabled: boolean = false;
  @Input() hasManageAprPermission: boolean = false;
  @Input() canManageApr: boolean = false;
  @Input() style: IFinesAccSummaryTabsContentStyles = FINES_ACC_SUMMARY_TABS_CONTENT_STYLES;
  public readonly languages = FINES_MAC_LANGUAGE_PREFERENCES_OPTIONS;
  public readonly selectPaymentTermsFragment = FINES_ACC_PAYMENT_TERMS_AMEND_FRAGMENTS.selectPaymentTerms;
  public readonly paymentCardRequestedTodayWarningMessage = PAYMENT_CARD_REQUESTED_TODAY_WARNING_MESSAGE;

  /**
   * Checks whether the last payment card request date matches today's date in dd/MM/yyyy format.
   * @returns true when a payment card was requested today; false when the date is missing or does not match
   */
  public get paymentCardRequestedToday(): boolean {
    const lastRequested = this.tabData.payment_card_last_requested;
    return !!lastRequested && lastRequested === this.dateService.toFormat(this.dateService.getDateNow(), 'dd/MM/yyyy');
  }

  /**
   * Determines the card title based on the payment terms type and lump sum amount.
   * @returns string representing the card title
   */
  public cardTitle(): string {
    const { payment_terms } = this.tabData;

    if (payment_terms.lump_sum_amount && payment_terms.instalment_amount) return 'Lump sum plus instalments';
    if (payment_terms.lump_sum_amount) return 'Pay in full';
    if (payment_terms.instalment_amount) return 'Instalments only';

    const typeCode = payment_terms.payment_terms_type?.payment_terms_type_code;
    if (typeCode === 'B') return 'Pay in full';
    if (typeCode === 'P') return 'Paid';
    return 'Paid'; // default
  }

  /**
   * Determines the target URL for the change payment terms action.
   */
  public changePaymentTermsLink(): string {
    return this.canAmendPaymentTerms
      ? `../${FINES_ACC_DEFENDANT_ROUTING_PATHS.children['payment-terms']}/amend`
      : `../${FINES_ACC_DEFENDANT_ROUTING_PATHS.children['payment-terms']}/denied/${this.amendPaymentTermsDeniedType}`;
  }

  /**
   * Resolves the fragment for the change payment terms action when the amend route is allowed.
   */
  public changePaymentTermsFragment(): string | undefined {
    return this.canAmendPaymentTerms ? this.selectPaymentTermsFragment : undefined;
  }

  /**
   * Routes the APR action to Manage or its business-unit access-denied page.
   */
  public manageAprLink(): string {
    const { root, children } = FINES_ACC_APR_ROUTING_PATHS;
    return `../${root}/${this.canManageApr ? children.manage : children.denied}`;
  }

  /**
   * Determines the target URL for the request payment card action.
   */
  public requestPaymentCardLink(): string {
    return this.canRequestPaymentCard
      ? `../${FINES_ACC_DEFENDANT_ROUTING_PATHS.children['payment-card']}/request`
      : `../${FINES_ACC_DEFENDANT_ROUTING_PATHS.children['payment-card']}/denied/${this.requestPaymentCardDeniedType}`;
  }

  /**
   * Navigates to the request payment card path resolved by the current tab state.
   */
  public handleRequestPaymentCard(): void {
    this.router.navigate([this.requestPaymentCardLink()], {
      relativeTo: this.activatedRoute,
    });
  }
}

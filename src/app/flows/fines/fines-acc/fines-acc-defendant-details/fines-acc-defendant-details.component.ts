import { FinesAccEnfActionAddService } from '../fines-acc-enf-action-add/services/fines-acc-enf-action-add.service';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  inject,
  OnDestroy,
  OnInit,
  signal,
} from '@angular/core';
import {
  catchError,
  distinctUntilChanged,
  EMPTY,
  filter,
  map,
  merge,
  Observable,
  of,
  Subject,
  switchMap,
  takeUntil,
  tap,
} from 'rxjs';
// Services
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
// Stores
import { FinesAccountStore } from '../stores/fines-acc.store';
// Components
import { FinesAccDefendantDetailsAtAGlanceTabComponent } from './fines-acc-defendant-details-at-a-glance-tab/fines-acc-defendant-details-at-a-glance-tab.component';
import {
  MojSubNavigationComponent,
  MojSubNavigationItemComponent,
} from '@hmcts/opal-frontend-common/components/moj/moj-sub-navigation';
import { CustomSummaryMetricBarComponent } from '@hmcts/opal-frontend-common/components/custom/custom-summary-metric-bar';
import { CustomSummaryMetricBarItemComponent } from '@hmcts/opal-frontend-common/components/custom/custom-summary-metric-bar/custom-summary-metric-bar-item';
import { CustomSummaryMetricBarItemLabelComponent } from '@hmcts/opal-frontend-common/components/custom/custom-summary-metric-bar/custom-summary-metric-bar-item/custom-summary-metric-bar-item-label';
import { CustomSummaryMetricBarItemValueComponent } from '@hmcts/opal-frontend-common/components/custom/custom-summary-metric-bar/custom-summary-metric-bar-item/custom-summary-metric-bar-item-value';
import { CustomAccountInformationComponent } from '@hmcts/opal-frontend-common/components/custom/custom-account-information';
import { CustomAccountInformationItemComponent } from '@hmcts/opal-frontend-common/components/custom/custom-account-information/custom-account-information-item';
import { CustomAccountInformationItemLabelComponent } from '@hmcts/opal-frontend-common/components/custom/custom-account-information/custom-account-information-item/custom-account-information-item-label';
import { CustomAccountInformationItemValueComponent } from '@hmcts/opal-frontend-common/components/custom/custom-account-information/custom-account-information-item/custom-account-information-item-value';
import { GovukTagComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-tag';
// Pipes & Directives
import { AsyncPipe, UpperCasePipe } from '@angular/common';
// Constants
import { FINES_PERMISSIONS } from '@constants/fines-permissions.constant';
import { FINES_ACC_RESTRICTED_ACCOUNT_STATUS_CODES } from '../constants/fines-acc-restricted-account-status-codes.constant';
import { FINES_ACC_DEFENDANT_ROUTING_PATHS } from '../routing/constants/fines-acc-defendant-routing-paths.constant';
import { FINES_ACC_DEFENDANT_DETAILS_TABS } from './constants/fines-acc-defendant-details-tabs.constant';
// Interfaces
import { IOpalFinesAccountDefendantDetailsHeader } from './interfaces/fines-acc-defendant-details-header.interface';
import { IFinesAccountDefendantDetailsTabs } from './interfaces/fines-acc-defendant-details-tabs.interface';
import { FinesAccPayloadService } from '../services/fines-acc-payload.service';
import { FINES_ACC_SUMMARY_TABS_CONTENT_STYLES } from '../constants/fines-acc-summary-tabs-content-styles.constant';
import { IFinesAccSummaryTabsContentStyles } from './interfaces/fines-acc-summary-tabs-content-styles.interface';
import { FinesAccDefendantDetailsDefendantTabComponent } from './fines-acc-defendant-details-defendant-tab/fines-acc-defendant-details-defendant-tab.component';
import { FinesAccDefendantDetailsParentOrGuardianTabComponent } from './fines-acc-defendant-details-parent-or-guardian-tab/fines-acc-defendant-details-parent-or-guardian-tab.component';
import { IOpalFinesAccountDefendantAtAGlance } from '@services/fines/opal-fines-service/interfaces/opal-fines-account-defendant-at-a-glance.interface';
import { IOpalFinesAccountDefendantAccountParty } from '@services/fines/opal-fines-service/interfaces/opal-fines-account-defendant-account-party.interface';
import { IOpalFinesAccountDefendantDetailsPaymentTermsLatest } from '@services/fines/opal-fines-service/interfaces/opal-fines-account-defendant-details-payment-terms-latest.interface';
import { IOpalFinesAccountDefendantDetailsEnforcementTabRefData } from '@services/fines/opal-fines-service/interfaces/opal-fines-account-defendant-details-enforcement-tab-ref-data.interface';
import { IOpalFinesAccountDefendantDetailsImpositionsTabRefData } from '@services/fines/opal-fines-service/interfaces/opal-fines-account-defendant-details-impositions-tab-ref-data.interface';
import { IOpalFinesAccountDefendantDetailsHistoryAndNotesTabRefData } from '@services/fines/opal-fines-service/interfaces/opal-fines-account-defendant-details-history-and-notes-tab-ref-data.interface';
import { FINES_ACC_DEBTOR_TYPES } from '../constants/fines-acc-debtor-types.constant';
import { FINES_ACC_MAP_TRANSFORM_ITEMS_CONFIG } from '../services/constants/fines-acc-map-transform-items-config.constant';
import { FinesAccDefendantDetailsPaymentTermsTabComponent } from './fines-acc-defendant-details-payment-terms-tab/fines-acc-defendant-details-payment-terms-tab.component';
import { FINES_ACC_DEFENDANT_ACCOUNT_TABS_CACHE_MAP } from './constants/fines-acc-defendant-account-tabs-cache-map.constant';
import { IFinesAccDefendantAccountTabsCacheMap } from './interfaces/fines-acc-defendant-account-tabs-cache-map.interface';
import { FinesAccDefendantDetailsFixedPenaltyTabComponent } from './fines-acc-defendant-details-fixed-penalty-tab/fines-acc-defendant-details-fixed-penalty-tab.component';
import { IOpalFinesAccountDefendantDetailsFixedPenaltyTabRefData } from '@services/fines/opal-fines-service/interfaces/opal-fines-account-defendant-details-fixed-penalty-tab-ref-data.interface';
import { FINES_ACCOUNT_TYPES } from '../../constants/fines-account-types.constant';
import { IOpalFinesResultRefData } from '@services/fines/opal-fines-service/interfaces/opal-fines-result-ref-data.interface';
import { FinesAccDefendantDetailsEnforcementTab } from './fines-acc-defendant-details-enforcement-tab/fines-acc-defendant-details-enforcement-tab.component';
import { FinesAccDefendantDetailsImpositionsTabComponent } from './fines-acc-defendant-details-impositions-tab/fines-acc-defendant-details-impositions-tab.component';
import { FinesAccSummaryHeaderComponent } from '../fines-acc-summary-header/fines-acc-summary-header.component';
import { AbstractAccountSummaryBaseComponent } from '@hmcts/opal-frontend-common/components/abstract/abstract-account-summary-base';
import { IOpalFinesVersion } from '../../services/opal-fines-service/interfaces/opal-fines-version.interface';
import { FINES_ACC_BANNER_MESSAGES } from '../stores/constants/fines-acc-store-banner-messages.constant';
import { FinesAccDefendantDetailsHistoryAndNotesTabComponent } from './fines-acc-defendant-details-history-and-notes-tab/fines-acc-defendant-details-history-and-notes-tab.component';
import { IOpalFinesAccountDefendantDetailsConsolidatedAccounts } from '@services/fines/opal-fines-service/interfaces/opal-fines-account-defendant-account-consolidated-accounts.interface';
import { FinesAccDefendantDetailsConsolidatedAccountsTabComponent } from './fines-acc-defendant-details-consolidated-accounts-tab/fines-acc-defendant-details-consolidated-accounts-tab.component';
import { getFinesAccCollectionOrderBannerMessage } from '../utils/fines-acc-collection-order-banner.utils';
import { CustomAccessibleMonetaryComponent } from '@hmcts/opal-frontend-common/components/custom/custom-accessible-monetary';
import {
  RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG,
  RELEASE_1C_WRITE_OFF_FEATURE_FLAG,
} from '../../constants/release-feature-flags.constant';
import { getWriteOffEntryDecision } from '../fines-acc-write-off/fines-acc-write-off-entry-decision.utils';
import { TFinesAccWriteOffEntryDecision } from '../fines-acc-write-off/types/fines-acc-write-off-entry-decision.type';

@Component({
  selector: 'app-fines-acc-defendant-details',
  imports: [
    AsyncPipe,
    FinesAccDefendantDetailsAtAGlanceTabComponent,
    FinesAccDefendantDetailsDefendantTabComponent,
    FinesAccDefendantDetailsParentOrGuardianTabComponent,
    FinesAccDefendantDetailsPaymentTermsTabComponent,
    FinesAccDefendantDetailsFixedPenaltyTabComponent,
    MojSubNavigationComponent,
    MojSubNavigationItemComponent,
    CustomSummaryMetricBarComponent,
    CustomSummaryMetricBarItemComponent,
    CustomSummaryMetricBarItemLabelComponent,
    CustomSummaryMetricBarItemValueComponent,
    CustomAccountInformationComponent,
    CustomAccountInformationItemComponent,
    CustomAccountInformationItemLabelComponent,
    CustomAccountInformationItemValueComponent,
    GovukTagComponent,
    UpperCasePipe,
    FinesAccDefendantDetailsEnforcementTab,
    FinesAccDefendantDetailsImpositionsTabComponent,
    FinesAccSummaryHeaderComponent,
    FinesAccDefendantDetailsHistoryAndNotesTabComponent,
    FinesAccDefendantDetailsConsolidatedAccountsTabComponent,
    CustomAccessibleMonetaryComponent,
  ],
  templateUrl: './fines-acc-defendant-details.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesAccDefendantDetailsComponent
  extends AbstractAccountSummaryBaseComponent<IOpalFinesAccountDefendantDetailsHeader, IOpalFinesVersion>
  implements OnInit, OnDestroy
{
  private readonly opalFinesService = inject(OpalFines);
  private readonly enforcementActionService = inject(FinesAccEnfActionAddService);
  private readonly payloadService = inject(FinesAccPayloadService);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly accountChanged$ = new Subject<void>();
  private readonly headingRefreshStarted$ = new Subject<void>();
  private readonly impositionsVersion = signal<'pending' | 'missing' | 'confirmed'>('pending');
  private versionConfirmation: {
    heading: IOpalFinesAccountDefendantDetailsHeader;
    source: 'initial' | 'refresh';
    confirmed: boolean;
  } | null = null;

  public enforcementParameterLabels: ReadonlyMap<string, string> = new Map();
  public accountStore = inject(FinesAccountStore);
  public tabs: IFinesAccountDefendantDetailsTabs = FINES_ACC_DEFENDANT_DETAILS_TABS;
  public accountId = this.routeAccountId;
  public tabContentStyles: IFinesAccSummaryTabsContentStyles = FINES_ACC_SUMMARY_TABS_CONTENT_STYLES;
  public tabAtAGlance$: Observable<IOpalFinesAccountDefendantAtAGlance> = EMPTY;
  public tabDefendant$: Observable<IOpalFinesAccountDefendantAccountParty> = EMPTY;
  public tabParentOrGuardian$: Observable<IOpalFinesAccountDefendantAccountParty> = EMPTY;
  public tabPaymentTerms$: Observable<IOpalFinesAccountDefendantDetailsPaymentTermsLatest> = EMPTY;
  public tabEnforcement$: Observable<IOpalFinesAccountDefendantDetailsEnforcementTabRefData> = EMPTY;
  public tabImpositions$: Observable<IOpalFinesAccountDefendantDetailsImpositionsTabRefData> = EMPTY;
  public tabHistoryAndNotes$: Observable<IOpalFinesAccountDefendantDetailsHistoryAndNotesTabRefData> = EMPTY;
  public tabFixedPenalty$: Observable<IOpalFinesAccountDefendantDetailsFixedPenaltyTabRefData> = EMPTY;
  public tabConsolidatedAccounts$: Observable<IOpalFinesAccountDefendantDetailsConsolidatedAccounts> = EMPTY;
  public debtorTypes = FINES_ACC_DEBTOR_TYPES;
  public accountTypes = FINES_ACCOUNT_TYPES;
  public lastEnforcement: IOpalFinesResultRefData | null = null;
  public finesPermissions = FINES_PERMISSIONS;

  public get bankingInterfacesEnabled(): boolean {
    return (
      (this.globalStore.featureFlags() as Record<string, unknown>)[RELEASE_1C_BANKING_INTERFACES_FEATURE_FLAG] === true
    );
  }

  /**
   * Reads the account ID from the current route snapshot.
   * When Angular reuses this component, the route can change before the new account heading resolves.
   */
  private get routeAccountId(): number {
    return Number(this.activatedRoute.snapshot.paramMap.get('accountId'));
  }

  private fetchTabDataTyped<T extends IOpalFinesVersion>(serviceCall: Observable<T>, tab: string): Observable<T> {
    // Only a response for the current heading and active tab can confirm their version.
    const confirmation = this.versionConfirmation;
    const isImpositions = tab === 'impositions';

    return this.fetchTabData(serviceCall.pipe(takeUntil(this.accountChanged$)), (version) => {
      if (
        !confirmation ||
        confirmation !== this.versionConfirmation ||
        this.activeTab !== tab ||
        confirmation.heading.defendant_account_id !== String(this.routeAccountId)
      ) {
        this.accountStore.compareVersion(version);
        return;
      }

      if (version !== confirmation.heading.version) {
        if (isImpositions) this.impositionsVersion.set('pending');
        this.accountStore.setHasVersionMismatch(true);
        return;
      }

      if (version === null) {
        if (isImpositions) this.impositionsVersion.set('missing');
        return;
      }

      if (isImpositions) this.impositionsVersion.set('confirmed');
      if (confirmation.confirmed) return;

      confirmation.confirmed = true;
      this.accountStore.setHasVersionMismatch(false);
      if (confirmation.source === 'refresh') {
        this.accountStore.setSuccessMessage(FINES_ACC_BANNER_MESSAGES.latest);
      }
    }) as Observable<T>;
  }

  private applyResolvedAccountChange(): string {
    this.accountChanged$.next();
    this.accountStore.clearSuccessMessage();
    this.accountStore.setHasVersionMismatch(false);
    this.lastEnforcement = null;
    this.enforcementParameterLabels = new Map();
    this.getHeaderDataFromRoute();
    this.changeDetector.markForCheck();

    return this.activeTab;
  }

  private getAccountWriteOffEligibility(): TFinesAccWriteOffEntryDecision {
    if (this.accountData.defendant_account_id !== String(this.routeAccountId)) {
      return 'unavailable';
    }

    const featureFlags = this.globalStore.featureFlags() as Record<string, unknown>;
    return getWriteOffEntryDecision({
      heading: this.accountData,
      permissionId: FINES_PERMISSIONS['write-off'],
      releaseEnabled: featureFlags[RELEASE_1C_WRITE_OFF_FEATURE_FLAG] === true,
      businessUnits: this.globalStore.userState()?.business_unit_users,
    });
  }

  protected readonly getWriteOffDecision = (): TFinesAccWriteOffEntryDecision => {
    if (
      this.activeTab !== 'impositions' ||
      this.impositionsVersion() !== 'confirmed' ||
      this.accountStore.hasVersionMismatch()
    ) {
      return 'unavailable';
    }

    return this.getAccountWriteOffEligibility();
  };

  protected get writeOffVersionUnconfirmed(): boolean {
    return (
      this.activeTab === 'impositions' &&
      this.impositionsVersion() === 'missing' &&
      this.getAccountWriteOffEligibility() !== 'unavailable'
    );
  }

  /** Loads the active tab after a fragment change, a resolved account change or a refresh. */
  protected override setupTabDataStream(): void {
    const accountTab$ = this.activatedRoute.data.pipe(
      filter(() => this.accountId !== this.routeAccountId),
      map(() => this.applyResolvedAccountChange()),
    );
    const routeTab$ = this.activatedRoute.fragment.pipe(
      map((fragment) => fragment || 'at-a-glance'),
      distinctUntilChanged(),
      // A reused route can emit its new fragment before emitting the resolved heading.
      filter(() => this.accountId === this.routeAccountId),
    );
    const navigationTab$ = merge(routeTab$, accountTab$).pipe(
      tap((tab) => {
        this.activeTab = tab;
      }),
    );

    const tab$ = merge(navigationTab$, this.refreshFragment$);
    tab$.pipe(takeUntil(this.destroy$)).subscribe((tab) => {
      this.opalFinesService.clearCache(
        FINES_ACC_DEFENDANT_ACCOUNT_TABS_CACHE_MAP[tab as keyof IFinesAccDefendantAccountTabsCacheMap],
      );
      const { defendant_account_party_id, parent_guardian_party_id } = this.accountData;
      const { account_id } = this.accountStore.getAccountState();
      const loadTabData = <T extends IOpalFinesVersion>(request: Observable<T>) => this.fetchTabDataTyped(request, tab);

      switch (tab) {
        case 'at-a-glance':
          this.tabAtAGlance$ = loadTabData(this.opalFinesService.getDefendantAccountAtAGlance(account_id));
          break;
        case 'defendant':
          this.tabDefendant$ = loadTabData(
            this.opalFinesService.getDefendantAccountParty(account_id, defendant_account_party_id),
          );
          break;
        case 'parent-or-guardian':
          this.tabParentOrGuardian$ = loadTabData(
            this.opalFinesService.getParentOrGuardianAccountParty(account_id, parent_guardian_party_id),
          );
          break;
        case 'fixed-penalty':
          this.tabFixedPenalty$ = loadTabData(this.opalFinesService.getDefendantAccountFixedPenalty(account_id));
          break;
        case 'payment-terms':
          this.tabPaymentTerms$ = loadTabData(
            this.opalFinesService.getDefendantAccountPaymentTermsLatest(account_id).pipe(
              switchMap(
                (data): Observable<IOpalFinesAccountDefendantDetailsPaymentTermsLatest> =>
                  (data.last_enforcement
                    ? this.opalFinesService.getResult(data.last_enforcement)
                    : of<IOpalFinesResultRefData | null>(null)
                  ).pipe(
                    tap((result: IOpalFinesResultRefData | null) => {
                      this.lastEnforcement = result;
                    }),
                    map((): IOpalFinesAccountDefendantDetailsPaymentTermsLatest => data),
                  ),
              ),
            ),
          );
          break;
        case 'enforcement':
          this.tabEnforcement$ = loadTabData(
            this.opalFinesService.getDefendantAccountEnforcementStatus(account_id).pipe(
              switchMap((data) => {
                const action = data.last_enforcement_action;
                this.enforcementParameterLabels = new Map();
                const showParameterPrompts =
                  (this.globalStore.featureFlags() as Record<string, unknown>)['release-1b-1-1'] === true;
                if (!showParameterPrompts || !action?.result_responses?.length) return of(data);

                return this.opalFinesService.getResult(action.enforcement_action.result_id).pipe(
                  tap((result) => {
                    this.enforcementParameterLabels = this.enforcementActionService.getResultParameterLabels(
                      result.result_parameters,
                    );
                  }),
                  map(() => data),
                  // Keep the status visible if its optional label configuration cannot be loaded.
                  catchError(() => of(data)),
                );
              }),
            ),
          );
          break;
        case 'impositions':
          this.tabImpositions$ = loadTabData(this.opalFinesService.getDefendantAccountImpositionsTabData(account_id));
          break;
        case 'history-and-notes':
          this.tabHistoryAndNotes$ = loadTabData(
            this.opalFinesService.getDefendantAccountHistoryAndNotesTabData(account_id),
          );
          break;
        case 'consolidated-accounts':
          this.tabConsolidatedAccounts$ = loadTabData(
            this.opalFinesService.getDefendantAccountConsolidatedAccounts(account_id),
          );
          break;
      }
    });
  }

  /**
   * Fetches the defendant account heading data and current tab fragment from the route.
   */
  protected override getHeaderDataFromRoute(): void {
    this.impositionsVersion.set('pending');
    this.accountId = this.routeAccountId;
    const headingData = this.activatedRoute.snapshot.data['defendantAccountHeadingData'];
    this.accountData = this.transformHeaderForView(headingData);
    this.transformHeaderForStore(this.accountId, this.accountData);
    this.versionConfirmation = { heading: this.accountData, source: 'initial', confirmed: false };
    this.activeTab = this.activatedRoute.snapshot.fragment || 'at-a-glance';
  }

  protected override getHeaderData(accountId: number): Observable<IOpalFinesAccountDefendantDetailsHeader> {
    return this.opalFinesService
      .getDefendantAccountHeadingData(accountId)
      .pipe(takeUntil(merge(this.accountChanged$, this.headingRefreshStarted$)));
  }

  protected override transformHeaderForStore(accountId: number, header: IOpalFinesAccountDefendantDetailsHeader): void {
    this.accountStore.setAccountState(this.payloadService.transformDefendantAccountHeaderForStore(accountId, header));
  }

  protected override transformHeaderForView(
    header: IOpalFinesAccountDefendantDetailsHeader,
  ): IOpalFinesAccountDefendantDetailsHeader {
    return this.payloadService.transformPayload(header, FINES_ACC_MAP_TRANSFORM_ITEMS_CONFIG);
  }

  protected override transformTabData<T extends IOpalFinesVersion>(data: T): T {
    return this.payloadService.transformPayload(data, FINES_ACC_MAP_TRANSFORM_ITEMS_CONFIG);
  }

  /**
   * Determines whether the account status supports payment terms actions.
   */
  private get accountStatusAllowsPaymentTermsActions(): boolean {
    const accountStatusCode = this.accountData.account_status_reference.account_status_code;

    return !FINES_ACC_RESTRICTED_ACCOUNT_STATUS_CODES.includes(accountStatusCode);
  }

  /**
   * Determines whether the account has an outstanding balance.
   */
  private get accountHasOutstandingBalance(): boolean {
    return this.accountData.payment_state_summary.account_balance < 0;
  }

  /**
   * Determines whether payment terms actions should be displayed for the account status and balance.
   */
  public get accountAllowsPaymentTermsActions(): boolean {
    return this.accountStatusAllowsPaymentTermsActions && this.accountHasOutstandingBalance;
  }

  /**
   * Checks if the current account has consolidated accounts.
   * @returns boolean value indicating whether this account contains consolidated accounts.
   */
  public hasConsolidatedAccounts(): boolean {
    return this.accountData.has_consolidated_accounts;
  }

  /**
   * Gets the Collection Order warning banner message for the current defendant account.
   */
  public get collectionOrderBannerMessage(): string | null {
    return getFinesAccCollectionOrderBannerMessage(this.accountData);
  }

  /**
   *
   * Calculates if the user can amend payment terms based on account status, balance, permissions, and enforcement.
   * @returns boolean indicating if the user can amend payment terms
   */
  public canAmendPaymentTerms(): boolean {
    return (
      !this.lastEnforcement?.extend_ttp_disallow &&
      this.accountAllowsPaymentTermsActions &&
      this.hasBusinessUnitPermissionKey('amend-payment-terms')
    );
  }

  /**
   *
   * Calculates if the user can request a payment card based on account status, balance, permissions, and enforcement.
   * @returns boolean indicating if the user can request a payment card
   */
  public canRequestPaymentCard(): boolean {
    return (
      !this.lastEnforcement?.prevent_payment_card &&
      this.accountAllowsPaymentTermsActions &&
      this.hasBusinessUnitPermissionKey('amend-payment-terms')
    );
  }
  /**
   * Determines whether the account was transferred in from another originator.
   *
   * @returns `true` when the normalized originator type is `TFO`; otherwise, `false`.
   */
  public get isTransferredIn(): boolean {
    return this.accountData.originator_type?.trim().toUpperCase() === 'TFO';
  }

  /**
   * Determines the type of denial for amending payment terms based on permission, account status and enforcement details.
   * @returns A string representing the denial type: 'enforcement', 'permission', 'balance' or 'account-status'
   */
  public getAmendPaymentTermsDeniedType(): string {
    if (this.lastEnforcement?.extend_ttp_disallow) {
      return 'enforcement';
    } else if (!this.hasBusinessUnitPermissionKey('amend-payment-terms')) {
      return 'permission';
    } else if (this.accountData.payment_state_summary.account_balance >= 0) {
      return 'balance';
    } else {
      return 'account-status';
    }
  }

  /**
   * Determines the type of denial for requesting a payment card based on permission and enforcement details.
   * @returns A string representing the denial type: 'enforcement' or 'permission'
   */
  public getRequestPaymentCardDeniedType(): string {
    if (this.lastEnforcement?.prevent_payment_card) {
      return 'enforcement';
    } else {
      return 'permission';
    }
  }

  /**
   * Checks if the user has the specified permission within the business unit related to the account.
   * @param permissionKey The key of the permission to check.
   * @returns True if the user has the permission, false otherwise.
   */
  public hasBusinessUnitPermissionKey(permissionKey: string): boolean {
    return super.hasBusinessUnitPermission(
      FINES_PERMISSIONS[permissionKey],
      Number(this.accountStore.business_unit_id()!),
    );
  }

  /**
   * Navigates to the add account note page.
   * If the user lacks the required permission in this BU, navigates to the access-denied page instead.
   */
  public navigateToAddAccountNotePage(): void {
    if (this.hasBusinessUnitPermissionKey('add-account-activity-notes')) {
      this['router'].navigate([`../${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.note}/add`], {
        relativeTo: this.activatedRoute,
      });
    } else {
      this['router'].navigate(['/access-denied'], {
        relativeTo: this.activatedRoute,
      });
    }
  }

  /** Refreshes the account heading and active tab when their versions need to be checked again. */
  public override refreshPage(): void {
    this.versionConfirmation = null;
    this.impositionsVersion.update((version) => (version === 'missing' ? 'missing' : 'pending'));
    this.headingRefreshStarted$.next();
    this.accountStore.clearSuccessMessage();
    this.changeDetector.markForCheck();

    super.refreshPage(this.accountId, (header) => {
      this.accountData = header;
      this.versionConfirmation = { heading: header, source: 'refresh', confirmed: false };
      this.changeDetector.markForCheck();
    });
  }

  public override ngOnDestroy(): void {
    this.accountStore.clearSuccessMessage();
    this.accountStore.setHasVersionMismatch(false);
    super.ngOnDestroy();
    this.accountChanged$.complete();
    this.headingRefreshStarted$.complete();
  }

  /**
   * Determines whether the Defendant tab should show the add parent/guardian link.
   *
   * The link is only available for youth-only accounts where the defendant is the
   * debtor, no parent or guardian party is currently attached to the account,
   * and the account status still supports the action.
   */
  public get canAddParentOrGuardianDetails(): boolean {
    return (
      this.accountData.is_youth &&
      this.accountData.debtor_type === this.debtorTypes.defendant &&
      !this.accountData.parent_guardian_party_id &&
      !FINES_ACC_RESTRICTED_ACCOUNT_STATUS_CODES.includes(this.accountData.account_status_reference.account_status_code)
    );
  }

  /**
   * Determines whether the Parent or guardian tab should be shown.
   */
  public get hasParentOrGuardianDetails(): boolean {
    return (
      this.accountData.debtor_type === this.debtorTypes.parentGuardian || !!this.accountData.parent_guardian_party_id
    );
  }
}

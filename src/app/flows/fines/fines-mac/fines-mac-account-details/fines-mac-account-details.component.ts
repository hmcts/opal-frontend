import { ChangeDetectionStrategy, Component, inject, OnDestroy, OnInit } from '@angular/core';
import { IFinesMacAccountDetailsAccountStatus } from './interfaces/fines-mac-account-details-account-status.interface';
import { FINES_MAC_ACCOUNT_DETAILS_ACCOUNT_STATUS } from './constants/fines-mac-account-details-account-status';
import { FINES_MAC_ACCOUNT_DETAILS_ACCOUNT_TYPES } from './constants/fines-mac-account-details-account-types';
import { FINES_MAC_ACCOUNT_DETAILS_DEFENDANT_TYPES } from './constants/fines-mac-account-details-defendant-types';
import { FINES_MAC_ROUTING_PATHS } from '../routing/constants/fines-mac-routing-paths.constant';
import { GovukBackLinkComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-back-link';
import {
  GovukSummaryListComponent,
  GovukSummaryListRowComponent,
} from '@hmcts/opal-frontend-common/components/govuk/govuk-summary-list';
import { GovukTagComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-tag';
import {
  GovukTaskListComponent,
  GovukTaskListItemComponent,
} from '@hmcts/opal-frontend-common/components/govuk/govuk-task-list';
import { GovukButtonComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-button';
import { CommonModule } from '@angular/common';
import { RouterModule, Event as NavigationEvent, NavigationStart } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { FINES_MAC_LANGUAGE_PREFERENCES_OPTIONS } from '../fines-mac-language-preferences/constants/fines-mac-language-preferences-options';
import { IFinesMacLanguagePreferencesOptions } from '../fines-mac-language-preferences/interfaces/fines-mac-language-preferences-options.interface';
import { FINES_MAC_STATUS } from '../constants/fines-mac-status';
import { IFinesMacDefendantTypes } from '../interfaces/fines-mac-defendant-types.interface';
import { FinesMacStore } from '../stores/fines-mac.store';
import { FINES_DRAFT_TAB_STATUSES } from '../../fines-draft/constants/fines-draft-tab-statuses.constant';
import { FINES_ROUTING_PATHS } from '@routing/fines/constants/fines-routing-paths.constant';
import { UtilsService } from '@hmcts/opal-frontend-common/services/utils-service';
import { DateService } from '@hmcts/opal-frontend-common/services/date-service';
import { IFetchMapFinesMacPayload } from '../routing/resolvers/fetch-map-fines-mac-payload-resolver/interfaces/fetch-map-fines-mac-payload.interface';
import { FinesDraftStore } from '../../fines-draft/stores/fines-draft.store';
import { FinesMacReviewAccountHistoryComponent } from '../fines-mac-review-account/fines-mac-review-account-history/fines-mac-review-account-history.component';
import { FINES_DRAFT_ROUTING_PATHS } from '../../fines-draft/routing/constants/fines-draft-routing-paths.constant';
import { FINES_DRAFT_CREATE_AND_MANAGE_ROUTING_PATHS } from '../../fines-draft/fines-draft-create-and-manage/routing/constants/fines-draft-create-and-manage-routing-paths.constant';
import { CanDeactivateTypes } from '@hmcts/opal-frontend-common/guards/can-deactivate/types';
import { IFinesMacAccountTimelineData } from '../services/fines-mac-payload/interfaces/fines-mac-payload-account-timeline-data.interface';
import { FINES_MAC_DEFENDANT_TYPES_KEYS } from '../constants/fines-mac-defendant-types-keys';
import { AbstractFormParentBaseComponent } from '@hmcts/opal-frontend-common/components/abstract/abstract-form-parent-base';
import { IFinesAccountTypes } from '../../interfaces/fines-account-types.interface';
import { FINES_ORIGINATOR_TYPES } from '../../constants/fines-originator-types.constant';
import { FINES_MAC_COURT_DETAILS_COPY_BY_ACCOUNT_TYPE } from '../constants/fines-mac-court-details-copy.constant';
import { IFinesMacCourtDetailsCopy } from '../interfaces/fines-mac-court-details-copy.interface';

import { PageBackLinkDirective } from '@app/layout/page-back-link/page-back-link.directive';

@Component({
  selector: 'app-fines-mac-account-details',
  imports: [
    PageBackLinkDirective,
    CommonModule,
    RouterModule,
    GovukTagComponent,
    GovukTaskListComponent,
    GovukTaskListItemComponent,
    GovukButtonComponent,
    GovukSummaryListComponent,
    GovukSummaryListRowComponent,
    GovukSummaryListComponent,
    GovukSummaryListRowComponent,
    GovukBackLinkComponent,
    FinesMacReviewAccountHistoryComponent,
  ],
  templateUrl: './fines-mac-account-details.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesMacAccountDetailsComponent extends AbstractFormParentBaseComponent implements OnInit, OnDestroy {
  private readonly ngUnsubscribe: Subject<void> = new Subject<void>();
  private readonly accountTypes = FINES_MAC_ACCOUNT_DETAILS_ACCOUNT_TYPES;
  private readonly originatorTypes = FINES_ORIGINATOR_TYPES;

  protected readonly finesMacStore = inject(FinesMacStore);
  protected readonly finesDraftStore = inject(FinesDraftStore);
  protected readonly utilsService = inject(UtilsService);
  protected readonly dateService = inject(DateService);
  protected readonly defendantTypes = FINES_MAC_ACCOUNT_DETAILS_DEFENDANT_TYPES;
  protected readonly languageOptions = FINES_MAC_LANGUAGE_PREFERENCES_OPTIONS;
  protected readonly finesRoutes = FINES_ROUTING_PATHS;
  protected readonly fineMacRoutes = FINES_MAC_ROUTING_PATHS;
  protected readonly finesDraftRoutes = FINES_DRAFT_ROUTING_PATHS;
  protected readonly finesDraftCreateAndManageRoutes = FINES_DRAFT_CREATE_AND_MANAGE_ROUTING_PATHS;

  public accountCreationStatus: IFinesMacAccountDetailsAccountStatus = FINES_MAC_ACCOUNT_DETAILS_ACCOUNT_STATUS;
  public defendantType!: string;
  public accountType!: string;
  public originatorType!: string;
  public showEntryType = true;
  public documentLanguage!: string;
  public courtHearingLanguage!: string;
  public paymentTermsBypassDefendantTypes = [this.defendantTypes.company, this.defendantTypes.pgToPay];
  public pageNavigation!: boolean;
  public mandatorySectionsCompleted!: boolean;
  public readonly finesMacStatus = FINES_MAC_STATUS;
  public timelineData!: IFinesMacAccountTimelineData[];
  public accountDetailsStatus!: string;
  public defendantTypesKeys = FINES_MAC_DEFENDANT_TYPES_KEYS;
  public courtDetailsCopy: IFinesMacCourtDetailsCopy = FINES_MAC_COURT_DETAILS_COPY_BY_ACCOUNT_TYPE.Fine;

  /**
   * Sets the account details status from the fines service state.
   *
   * @private
   * @returns {void}
   */
  private setAccountDetailsStatus(): void {
    const accountStatus = this.finesDraftStore.account_status();
    if (!accountStatus) return;

    this.accountDetailsStatus =
      FINES_DRAFT_TAB_STATUSES.find((status) => status.statuses.includes(accountStatus))?.prettyName ?? '';
  }

  /**
   * Fetches and maps account details payload from the activated route snapshot.
   *
   * This method retrieves the `accountDetailsFetchMap` from the route snapshot data,
   * and updates the `finesMacState` and `finesDraftState` in the `finesService` with the fetched data.
   * It also sets the account details status based on the fetched payload.
   *
   * @private
   * @returns {void}
   */
  private accountDetailsFetchedMappedPayload(): void {
    const snapshot = this['activatedRoute'].snapshot;
    if (!snapshot) return;

    const accountDetailsFetchMap = snapshot.data['accountDetailsFetchMap'] as IFetchMapFinesMacPayload;
    if (!accountDetailsFetchMap) return;

    // Get payload into Fines Mac State
    this.finesMacStore.setFinesMacStore(accountDetailsFetchMap.finesMacState);
    this.finesDraftStore.setFinesDraftState(accountDetailsFetchMap.finesMacDraft);

    // Grab the status from the payload
    this.setAccountDetailsStatus();
  }

  /**
   * Fetches the timeline data from the fines draft store, clones it to avoid mutating the original data,
   * reverses the order, and assigns it to the `timelineData` property.
   *
   * If no timeline data is available in the store, the method does nothing.
   *
   * @private
   */
  private fetchTimelineData(): void {
    if (this.finesDraftStore.timeline_data()) {
      this.timelineData = structuredClone(this.finesDraftStore.timeline_data()).reverse();
    }
  }

  /**
   * Sets the defendant type based on the value stored in the account details.
   * If the defendant type is found in the `defendantTypes` array, it is assigned to `this.defendantType`.
   */
  private setDefendantType(): void {
    // Moved to here as inline was adding extra spaces in HTML...
    const { fm_create_account_defendant_type: defendantType } = this.finesMacStore.accountDetails().formData;
    this.defendantType = this.defendantTypes[defendantType as keyof IFinesMacDefendantTypes] || '';
  }

  /**
   * Sets the account type based on the value in the `finesMacStore.accountDetails` object.
   * If the `AccountType` property is defined, it maps the value to the corresponding account type
   * from the `accountTypes` array and assigns it to the `accountType` property.
   */
  private setAccountType(): void {
    // Moved to here as inline was adding extra spaces in HTML...
    const { fm_create_account_account_type: accountType } = this.finesMacStore.accountDetails().formData;
    const accountTypeKey = accountType as keyof IFinesAccountTypes;
    this.accountType = this.accountTypes[accountTypeKey] || '';
    this.courtDetailsCopy =
      FINES_MAC_COURT_DETAILS_COPY_BY_ACCOUNT_TYPE[accountTypeKey] || FINES_MAC_COURT_DETAILS_COPY_BY_ACCOUNT_TYPE.Fine;
  }

  /**
   * Sets the originator type based on the value stored in the fines MAC store.
   * Retrieves the originator type from the store's form data and maps it to the corresponding
   * originator type label using the FINES_ORIGINATOR_TYPES mapping.
   *
   * @private
   * @returns {void}
   */
  private setOriginatorType(): void {
    const { fm_originator_type_originator_type: originatorTypeKey } = this.finesMacStore.originatorType().formData;
    const mappedOriginatorType = this.originatorTypes[originatorTypeKey as keyof typeof FINES_ORIGINATOR_TYPES];

    // Fixed penalty payloads set originator type to FP and should not render an "Entry type" row.
    this.showEntryType = originatorTypeKey !== 'FP' && !!mappedOriginatorType;
    this.originatorType = mappedOriginatorType || '';
  }

  /**
   * Sets the document language and court hearing language based on the language preferences
   * stored in the finesMacStore.
   */
  private setLanguage(): void {
    const {
      fm_language_preferences_document_language: documentLanguage,
      fm_language_preferences_hearing_language: hearingLanguage,
    } = this.finesMacStore.languagePreferences().formData;
    if (documentLanguage && hearingLanguage) {
      this.documentLanguage = this.languageOptions[documentLanguage as keyof IFinesMacLanguagePreferencesOptions] || '';
      this.courtHearingLanguage =
        this.languageOptions[hearingLanguage as keyof IFinesMacLanguagePreferencesOptions] || '';
    }
  }

  /**
   * Listens to router events and updates the `pageNavigation` property accordingly.
   */
  private routerListener(): void {
    this['router'].events.pipe(takeUntil(this.ngUnsubscribe)).subscribe((event: NavigationEvent) => {
      if (event instanceof NavigationStart) {
        this.pageNavigation = !event.url.includes(this.fineMacRoutes.children.createAccount);
      }
    });
  }

  /**
   * Checks if all mandatory sections are completed by calling the finesService.
   * Updates the `mandatorySectionsCompleted` property with the result.
   *
   * @private
   * @returns {void}
   */
  private checkMandatorySections(): void {
    this.mandatorySectionsCompleted = false;
    switch (this.finesMacStore.getDefendantType()) {
      case FINES_MAC_DEFENDANT_TYPES_KEYS.adultOrYouthOnly:
        this.mandatorySectionsCompleted = this.finesMacStore.adultOrYouthSectionsCompleted();
        break;
      case FINES_MAC_DEFENDANT_TYPES_KEYS.pgToPay:
        this.mandatorySectionsCompleted = this.finesMacStore.parentGuardianSectionsCompleted();
        break;
      case FINES_MAC_DEFENDANT_TYPES_KEYS.company:
        this.mandatorySectionsCompleted = this.finesMacStore.companySectionsCompleted();
        break;
      default:
        this.mandatorySectionsCompleted = false;
        break;
    }
  }

  /**
   * Performs the initial setup for the fines-mac-account-details component.
   * Sets the defendant type and account type.
   */
  private initialAccountDetailsSetup(): void {
    this.accountDetailsFetchedMappedPayload();
    this.fetchTimelineData();
    this.setAccountDetailsStatus();
    this.setDefendantType();
    this.setAccountType();
    this.setOriginatorType();
    this.setLanguage();
    this.checkMandatorySections();
    this.routerListener();
  }

  /**
   * Determines whether the user can access the payment terms.
   * The user can access the payment terms if either the personal details have been provided
   * or the defendant type is included in the payment terms bypass defendant types.
   *
   * @returns A boolean value indicating whether the user can access the payment terms.
   */
  protected canAccessPaymentTerms(): boolean {
    return (
      this.finesMacStore.personalDetailsStatus() === FINES_MAC_STATUS.PROVIDED ||
      this.paymentTermsBypassDefendantTypes.includes(this.defendantType)
    );
  }

  /**
   * Determines whether the component can be deactivated.
   * @returns A CanDeactivateTypes object representing the navigation status.
   */
  protected override canDeactivate(): CanDeactivateTypes {
    return this.pageNavigation;
  }

  /**
   * Navigates back to the previous page
   * Page navigation set to false to trigger the canDeactivate guard
   */
  public navigateBack(): void {
    if (this.finesDraftStore.amend()) {
      const fragment = this.finesDraftStore.fragment();
      this.routerNavigate(
        `${this.finesRoutes.root}/${this.finesDraftRoutes.root}/${this.finesDraftRoutes.children.createAndManage}/${this.finesDraftCreateAndManageRoutes.children.tabs}`,
        true,
        undefined,
        undefined,
        fragment,
      );
    } else {
      this.pageNavigation = false;
      this.routerNavigate(this.fineMacRoutes.children.createAccount);
    }
  }

  public ngOnInit(): void {
    this.initialAccountDetailsSetup();
  }

  public ngOnDestroy(): void {
    this.ngUnsubscribe.next();
    this.ngUnsubscribe.complete();
  }
}

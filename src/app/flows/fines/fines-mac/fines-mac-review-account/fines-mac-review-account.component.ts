import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, OnDestroy, OnInit } from '@angular/core';
import { FINES_MAC_ROUTING_PATHS } from '../routing/constants/fines-mac-routing-paths.constant';
import { FinesMacReviewAccountAccountDetailsComponent } from './fines-mac-review-account-account-details/fines-mac-review-account-account-details.component';
import { FinesMacReviewAccountCourtDetailsComponent } from './fines-mac-review-account-court-details/fines-mac-review-account-court-details.component';
import { IOpalFinesCourtRefData } from '@services/fines/opal-fines-service/interfaces/opal-fines-court-ref-data.interface';
import { catchError, of, Subject, takeUntil, tap } from 'rxjs';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { CommonModule } from '@angular/common';
import { FinesMacReviewAccountPersonalDetailsComponent } from './fines-mac-review-account-personal-details/fines-mac-review-account-personal-details.component';
import { FinesMacReviewAccountContactDetailsComponent } from './fines-mac-review-account-contact-details/fines-mac-review-account-contact-details.component';
import { FinesMacReviewAccountEmployerDetailsComponent } from './fines-mac-review-account-employer-details/fines-mac-review-account-employer-details.component';
import { FinesMacReviewAccountPaymentTermsComponent } from './fines-mac-review-account-payment-terms/fines-mac-review-account-payment-terms.component';
import { FinesMacReviewAccountAccountCommentsAndNotesComponent } from './fines-mac-review-account-account-comments-and-notes/fines-mac-review-account-account-comments-and-notes.component';
import { FinesMacReviewAccountOffenceDetailsComponent } from './fines-mac-review-account-offence-details/fines-mac-review-account-offence-details.component';
import { IOpalFinesLocalJusticeAreaRefData } from '@services/fines/opal-fines-service/interfaces/opal-fines-local-justice-area-ref-data.interface';
import { FinesMacReviewAccountParentGuardianDetailsComponent } from './fines-mac-review-account-parent-guardian-details/fines-mac-review-account-parent-guardian-details.component';
import { FinesMacReviewAccountCompanyDetailsComponent } from './fines-mac-review-account-company-details/fines-mac-review-account-company-details.component';
import { FinesMacReviewAccountFixedPenaltyOffenceDetailsComponent } from './fines-mac-review-account-fixed-penalty-offence-details/fines-mac-review-account-fixed-penalty-offence-details.component';
import { FinesMacPayloadService } from '../services/fines-mac-payload/fines-mac-payload.service';
import { FinesMacStore } from '../stores/fines-mac.store';
import { FINES_DRAFT_TAB_STATUSES } from '../../fines-draft/constants/fines-draft-tab-statuses.constant';
import { FINES_ROUTING_PATHS } from '@routing/fines/constants/fines-routing-paths.constant';
import { IFetchMapFinesMacPayload } from '../routing/resolvers/fetch-map-fines-mac-payload-resolver/interfaces/fetch-map-fines-mac-payload.interface';
import { FinesDraftStore } from '../../fines-draft/stores/fines-draft.store';
import { FinesMacReviewAccountHistoryComponent } from './fines-mac-review-account-history/fines-mac-review-account-history.component';
import { IFinesMacAddAccountPayload } from '../services/fines-mac-payload/interfaces/fines-mac-payload-add-account.interfaces';
import { IFinesMacAddAccountRequestPayload } from '../services/fines-mac-payload/interfaces/fines-mac-payload-add-account-request.interface';
import { IFinesMacReplaceAccountRequestPayload } from '../services/fines-mac-payload/interfaces/fines-mac-payload-replace-account-request.interface';
import { FINES_DRAFT_ROUTING_PATHS } from '../../fines-draft/routing/constants/fines-draft-routing-paths.constant';
import { FINES_DRAFT_CREATE_AND_MANAGE_ROUTING_PATHS } from '../../fines-draft/fines-draft-create-and-manage/routing/constants/fines-draft-create-and-manage-routing-paths.constant';
import { GovukButtonComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-button';
import { GovukBackLinkComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-back-link';
import { HeaderBackLinkService, HeaderBackLink } from '@hmcts/opal-frontend-common/services/header-back-link-service';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { UtilsService } from '@hmcts/opal-frontend-common/services/utils-service';
import { DateService } from '@hmcts/opal-frontend-common/services/date-service';
import { IOpalFinesResultsRefData } from '@services/fines/opal-fines-service/interfaces/opal-fines-results-ref-data.interface';
import { IOpalFinesMajorCreditorRefData } from '@services/fines/opal-fines-service/interfaces/opal-fines-major-creditor-ref-data.interface';
import { FinesMacReviewAccountDecisionComponent } from './fines-mac-review-account-decision/fines-mac-review-account-decision.component';
import { IAbstractFormBaseFormErrorSummaryMessage } from '@hmcts/opal-frontend-common/components/abstract/interfaces';
import { FINES_DRAFT_CHECK_AND_VALIDATE_ROUTING_PATHS } from '../../fines-draft/fines-draft-check-and-validate/routing/constants/fines-draft-check-and-validate-routing-paths.constant';
import { IFinesMacAccountTimelineData } from '../services/fines-mac-payload/interfaces/fines-mac-payload-account-timeline-data.interface';
import { FinesMacReviewAccountFailedBannerComponent } from './fines-mac-review-account-failed-banner/fines-mac-review-account-failed-banner.component';
import { FINES_MAC_DEFENDANT_TYPES_KEYS } from '../constants/fines-mac-defendant-types-keys';
import { IOpalFinesProsecutorRefData } from '@services/fines/opal-fines-service/interfaces/opal-fines-prosecutor-ref-data.interface';
import { AbstractFormParentBaseComponent } from '@hmcts/opal-frontend-common/components/abstract/abstract-form-parent-base';
import { FINES_ACCOUNT_TYPES } from '../../constants/fines-account-types.constant';
import {
  RELEASE_1A_1_1_FEATURE_FLAG,
  RELEASE_1A_1_2_FEATURE_FLAG,
  RELEASE_1A_1_3_FEATURE_FLAG,
} from '../../constants/release-feature-flags.constant';
import { getFeatureFlagReleaseState } from '../../utils/fines-section-permissions.utils';

@Component({
  selector: 'app-fines-mac-review-account',
  imports: [
    CommonModule,
    GovukBackLinkComponent,
    GovukButtonComponent,
    FinesMacReviewAccountAccountDetailsComponent,
    FinesMacReviewAccountCourtDetailsComponent,
    FinesMacReviewAccountPersonalDetailsComponent,
    FinesMacReviewAccountContactDetailsComponent,
    FinesMacReviewAccountEmployerDetailsComponent,
    FinesMacReviewAccountPaymentTermsComponent,
    FinesMacReviewAccountAccountCommentsAndNotesComponent,
    FinesMacReviewAccountOffenceDetailsComponent,
    FinesMacReviewAccountParentGuardianDetailsComponent,
    FinesMacReviewAccountCompanyDetailsComponent,
    FinesMacReviewAccountHistoryComponent,
    FinesMacReviewAccountDecisionComponent,
    FinesMacReviewAccountFailedBannerComponent,
    FinesMacReviewAccountFixedPenaltyOffenceDetailsComponent,
  ],
  templateUrl: './fines-mac-review-account.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesMacReviewAccountComponent extends AbstractFormParentBaseComponent implements OnInit, OnDestroy {
  private readonly headerBackLinks = inject(HeaderBackLinkService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly ngUnsubscribe = new Subject<void>();
  private readonly globalStore = inject(GlobalStore);
  private readonly opalFinesService = inject(OpalFines);
  private readonly finesMacPayloadService = inject(FinesMacPayloadService);

  protected readonly utilsService = inject(UtilsService);
  protected readonly dateService = inject(DateService);
  protected readonly finesMacStore = inject(FinesMacStore);
  protected readonly finesDraftStore = inject(FinesDraftStore);
  protected readonly finesRoutes = FINES_ROUTING_PATHS;
  protected readonly finesMacRoutes = FINES_MAC_ROUTING_PATHS;
  protected readonly finesDraftRoutes = FINES_DRAFT_ROUTING_PATHS;
  protected readonly finesDraftCreateAndManageRoutes = FINES_DRAFT_CREATE_AND_MANAGE_ROUTING_PATHS;
  protected readonly finesDraftCheckAndValidateRoutes = FINES_DRAFT_CHECK_AND_VALIDATE_ROUTING_PATHS;

  protected readonly createAndManageTabs = `${this.finesRoutes.root}/${this.finesDraftRoutes.root}/${this.finesDraftRoutes.children.createAndManage}/${this.finesDraftCreateAndManageRoutes.children.tabs}`;
  protected readonly viewAllAccountsTabs = `${this.finesRoutes.root}/${this.finesDraftRoutes.root}/${this.finesDraftRoutes.children.createAndManage}/${this.finesDraftCreateAndManageRoutes.children.viewAllRejected}`;
  protected readonly checkAndValidateTabs = `${this.finesRoutes.root}/${this.finesDraftRoutes.root}/${this.finesDraftRoutes.children.checkAndValidate}/${this.finesDraftCheckAndValidateRoutes.children.tabs}`;

  public isReadOnly = false;
  public reviewAccountStatus!: string;
  public localJusticeAreas!: IOpalFinesLocalJusticeAreaRefData;
  public courts!: IOpalFinesCourtRefData;
  public results!: IOpalFinesResultsRefData;
  public majorCreditors!: IOpalFinesMajorCreditorRefData;
  public prosecutors!: IOpalFinesProsecutorRefData;
  public accountId = Number(this['activatedRoute'].snapshot.paramMap.get('draftAccountId'));
  public timelineData!: IFinesMacAccountTimelineData[];
  public accountType = this.finesMacStore.getAccountType();
  public accountStatus!: string;
  public accountTypesKeys = FINES_ACCOUNT_TYPES;
  public defendantTypesKeys = FINES_MAC_DEFENDANT_TYPES_KEYS;
  public showTimeline = false;
  public readonly headerBackLinkEnabled = computed(
    () => getFeatureFlagReleaseState(this.globalStore.featureFlags())[RELEASE_1A_1_3_FEATURE_FLAG] === true,
  );
  public readonly release1a1_1Enabled = computed(
    () => getFeatureFlagReleaseState(this.globalStore.featureFlags())[RELEASE_1A_1_1_FEATURE_FLAG] === true,
  );
  public readonly release1a1_2Enabled = computed(
    () => getFeatureFlagReleaseState(this.globalStore.featureFlags())[RELEASE_1A_1_2_FEATURE_FLAG] === true,
  );

  public formErrorSummaryMessage: IAbstractFormBaseFormErrorSummaryMessage[] = [];

  /**
   * Retrieves the draft account status from the fines service and updates the component's status property.
   * It searches for a matching status in the FINES_DRAFT_TAB_STATUSES array based on the account status.
   * If a matching status is found, the component's status property is set to the pretty name of the matching status.
   * If no matching status is found, the component's status property is set to an empty string.
   *
   * @private
   * @returns {void}
   */
  private setReviewAccountStatus(): void {
    const accountStatus = this.finesDraftStore.getAccountStatus();
    const matchingStatus = FINES_DRAFT_TAB_STATUSES.find((status) => status.statuses.includes(accountStatus));

    this.reviewAccountStatus = matchingStatus?.prettyName ?? '';
  }

  /**
   * Fetches and maps the review account payload from the activated route snapshot.
   *
   * This method retrieves the `reviewAccountFetchMap` data from the route snapshot,
   * updates the `finesMacState` and `finesDraftState` in the `finesService`, and sets
   * the review account status. It also sets the component to read-only mode.
   *
   * @private
   * @returns {void}
   */
  private reviewAccountFetchedMappedPayload(): void {
    const snapshot = this['activatedRoute'].snapshot;
    if (!snapshot) return;

    const fetchMap = snapshot.data['reviewAccountFetchMap'] as IFetchMapFinesMacPayload;
    if (!fetchMap) return;

    // Get payload into Fines Mac State
    this.finesMacStore.setFinesMacStore(fetchMap.finesMacState);
    this.finesDraftStore.setFinesDraftState(fetchMap.finesMacDraft);
    this.finesDraftStore.resetBannerMessage();

    if (this.finesDraftStore.timeline_data()) {
      this.timelineData = structuredClone(this.finesDraftStore.timeline_data()).reverse();
    }

    // Get reference data into variables
    this.localJusticeAreas = fetchMap.localJusticeAreas;
    this.courts = fetchMap.courts;
    this.results = fetchMap.results;
    this.majorCreditors = fetchMap.majorCreditors;
    this.prosecutors = fetchMap.prosecutors;

    // Grab the status from the payload
    this.setReviewAccountStatus();

    // Get account type and status from the store
    this.accountType = this.finesMacStore.getAccountType();
    this.accountStatus = this.finesDraftStore.getAccountStatus();

    this.showTimeline = true;

    // Set to read-only mode if the account does not have the specific state and type
    if (
      !(
        !this.finesDraftStore.checker() &&
        this.accountType === this.accountTypesKeys['Fixed Penalty'] &&
        this.accountStatus === 'Rejected'
      )
    ) {
      this.isReadOnly = true;
    }
  }

  /**
   * Handles the request error by scrolling to the top of the page.
   *
   * @returns {null} Always returns null.
   */
  private handleRequestError(): null {
    this.utilsService.scrollToTop();
    return null;
  }

  /**
   * Handles the PUT request to add an account payload.
   *
   * @param payload - The payload containing the account information to be added.
   *
   * This method sends the payload to the `opalFinesService` to update the draft account information.
   * It processes the response using `processPutResponse` method and handles any errors by scrolling to the top of the page.
   * The request is automatically unsubscribed when the component is destroyed using `takeUntil` with `ngUnsubscribe`.
   */
  private handlePutRequest(payload: IFinesMacReplaceAccountRequestPayload): void {
    this.opalFinesService
      .putDraftAddAccountPayload(this.finesDraftStore.draft_account_id()!, payload, this.finesDraftStore.version()!)
      .pipe(
        tap((response) => this.processPutResponse(response)),
        catchError(() => {
          return of(this.handleRequestError());
        }),
        takeUntil(this.ngUnsubscribe),
      )
      .subscribe();
  }

  /**
   * Handles the post request to add an account payload.
   *
   * @param payload - The payload containing the account details to be added.
   *
   * This method sends the payload to the `opalFinesService` to post the draft add account payload.
   * It processes the response upon success and handles any errors by scrolling to the top of the page.
   * The request is automatically unsubscribed when the component is destroyed.
   */
  private handlePostRequest(payload: IFinesMacAddAccountRequestPayload): void {
    this.opalFinesService
      .postDraftAddAccountPayload(payload)
      .pipe(
        tap(() => this.processPostResponse()),
        catchError(() => {
          return of(this.handleRequestError());
        }),
        takeUntil(this.ngUnsubscribe),
      )
      .subscribe();
  }

  /**
   * Handles the response from a PUT request to add or update a fines MAC account.
   *
   * This method performs the following actions:
   * - Retrieves the defendant's name from the response payload.
   * - Sets a banner message indicating the submission, using the defendant's name.
   * - Resets any unsaved state changes in the fines MAC store.
   * - Navigates to the "Create and Manage" tabs route, preserving the current fragment.
   *
   * @param response - The payload returned from the PUT request, containing account and defendant information.
   */
  private processPutResponse(response: IFinesMacAddAccountPayload): void {
    const defendantName = this.finesMacPayloadService.getDefendantName(response);
    this.finesDraftStore.setBannerMessageByType('submitted', defendantName);
    this.finesMacStore.resetStateChangesUnsavedChanges();

    this.routerNavigate(this.createAndManageTabs, true, undefined, undefined, this.finesDraftStore.fragment());
  }

  /**
   * Processes the post response by handling the route to the submit confirmation page.
   * This method is called after a post request is successfully completed.
   * It navigates to the submit confirmation route defined in the finesMacRoutes.
   *
   * @private
   * @returns {void}
   */
  private processPostResponse(): void {
    this.routerNavigate(this.finesMacRoutes.children.submitConfirmation);
  }

  /**
   * Prepares the payload for a PUT request to replace an account.
   *
   * This method utilizes the `finesMacPayloadService` to build the payload
   * required for replacing an account from the current fines MAC state.
   *
   * @returns {IFinesMacReplaceAccountRequestPayload} The payload for the PUT request.
   */
  private preparePutPayload(): IFinesMacReplaceAccountRequestPayload {
    return this.finesMacPayloadService.buildReplaceAccountPayload(this.finesMacStore.getFinesMacStore());
  }

  /**
   * Prepares the payload for posting account data.
   *
   * This method constructs the payload required to add an account by utilizing
   * the `finesMacPayloadService` to build the payload based on the current state
   * of `finesMacState`.
   *
   * @returns {IFinesMacAddAccountRequestPayload} The payload for adding an account.
   */
  private preparePostPayload(): IFinesMacAddAccountRequestPayload {
    return this.finesMacPayloadService.buildAddAccountPayload(this.finesMacStore.getFinesMacStore());
  }

  /**
   * Submits the payload for a PUT request.
   * This method prepares the payload and then handles the PUT request.
   *
   * @private
   */
  private submitPutPayload(): void {
    const payload = this.preparePutPayload();
    this.handlePutRequest(payload);
  }

  /**
   * Submits the post payload by preparing the payload and handling the post request.
   *
   * @private
   * @returns {void}
   */
  private submitPostPayload(): void {
    const payload = this.preparePostPayload();
    this.handlePostRequest(payload);
  }

  /**
   * Gets the back navigation path based on the current state.
   *
   * @private
   * @returns {string} The back navigation path.
   */
  private getBackPath(): string {
    const isChecker = this.finesDraftStore.checker();
    const isViewAllAccounts = this.finesDraftStore.viewAllAccounts();

    if (isChecker) {
      return this.checkAndValidateTabs;
    }

    if (isViewAllAccounts) {
      return this.viewAllAccountsTabs;
    }

    return this.createAndManageTabs;
  }

  /**
   * Handles navigation for read-only accounts
   */
  private handleReadOnlyNavigation(): void {
    this.finesMacStore.setUnsavedChanges(false);
    this.finesMacStore.setStateChanges(false);
    const path = this.getBackPath();

    if (this.finesDraftStore.viewAllAccounts()) {
      this.routerNavigate(path, true);
      return;
    }

    this.routerNavigate(path, true, undefined, undefined, this.finesDraftStore.fragment() || undefined);
  }

  /**
   * Handles navigation for editable accounts based on account type and status
   */
  private handleEditableAccountNavigation(): void {
    const isFixedPenalty = this.accountType === this.accountTypesKeys['Fixed Penalty'];
    const isRejected = this.accountStatus === 'Rejected';

    if (isFixedPenalty && isRejected) {
      this.routerNavigate(
        this.getBackPath(),
        false,
        undefined,
        undefined,
        this.finesDraftStore.fragment() || undefined,
      );
      return;
    }

    if (isFixedPenalty) {
      this.routerNavigate(this.finesMacRoutes.children.fixedPenaltyDetails);
      return;
    }

    this.routerNavigate(this.finesMacRoutes.children.accountDetails);
  }

  /**
   * Submits the payload based on the draft amendment status.
   *
   * If the fines draft amendment is present, it submits the payload using a PUT request.
   * Otherwise, it submits the payload using a POST request.
   *
   * @returns {void}
   */
  public submitPayload(): void {
    if (this.finesDraftStore.amend()) {
      this.submitPutPayload();
    } else {
      this.submitPostPayload();
    }
  }

  /**
   * Navigates back to the previous page
   * Page navigation set to false to trigger the canDeactivate guard
   */
  public navigateBack(): void {
    if (this.isReadOnly) {
      this.handleReadOnlyNavigation();
      return;
    }

    this.handleEditableAccountNavigation();
  }

  /**
   * Redirects to the relevant page to change the account details.
   * For a fixed penalty account with release-1a-1-2 enabled, the supplied path is used as the shared page's section
   * fragment. When the release is disabled, navigation retains the legacy no-fragment behavior.
   * Otherwise, it navigates to the supplied path or the account details page.
   * @param path - Optional route path, or the section fragment for a fixed penalty account.
   */
  public change(path?: string): void {
    if (this.accountType === this.accountTypesKeys['Fixed Penalty']) {
      if (this.release1a1_2Enabled()) {
        this.routerNavigate(this.finesMacRoutes.children.fixedPenaltyDetails, false, undefined, undefined, path);
      } else {
        this.routerNavigate(this.finesMacRoutes.children.fixedPenaltyDetails);
      }
    } else if (path) {
      this.routerNavigate(path);
    } else {
      this.routerNavigate(this.finesMacRoutes.children.accountDetails);
    }
  }

  /**
   * Submits the current payload for review.
   * This method triggers the submission process by calling the `submitPayload` method.
   */
  public submitForReview(): void {
    this.submitPayload();
  }

  /** * Handles the deletion of an account.
   * It sets the delete flag in the finesMacStore
   * If the account ID is greater than 0, it navigates to the delete account confirmation route with the account ID.
   * If the account ID is not greater than 0, it navigates to the delete account confirmation route without an ID.
   * @param event - The event that triggered the deletion.
   * @param nonRelative - Optional flag to indicate whether the route is non-relative.
   * If true, the route will be treated as an absolute path.
   */
  public handleDeleteAccount(event: Event, nonRelative = false): void {
    event.preventDefault();
    this.finesMacStore.setDeleteFromCheckAccount(true);
    const route =
      this.accountId > 0
        ? `${this.finesMacRoutes.children.deleteAccountConfirmation}/${this.accountId}`
        : this.finesMacRoutes.children.deleteAccountConfirmation;

    this.routerNavigate(route, nonRelative, event);
  }

  public ngOnDestroy(): void {
    this.ngUnsubscribe.next();
    this.ngUnsubscribe.complete();

    this.globalStore.resetBannerError();
  }

  public ngOnInit(): void {
    this.localJusticeAreas = this['activatedRoute'].snapshot.data['localJusticeAreas'];
    this.courts = this['activatedRoute'].snapshot.data['courts'];
    this.results = this['activatedRoute'].snapshot.data['results'];
    this.majorCreditors = this['activatedRoute'].snapshot.data['majorCreditors'];
    this.prosecutors = this['activatedRoute'].snapshot.data['prosecutors'];

    this.reviewAccountFetchedMappedPayload();
    this.headerBackLinks.register(
      computed<HeaderBackLink | null>(() =>
        this.headerBackLinkEnabled() ? { kind: 'action', onClick: () => this.navigateBack() } : null,
      ),
      this.destroyRef,
    );
  }
}

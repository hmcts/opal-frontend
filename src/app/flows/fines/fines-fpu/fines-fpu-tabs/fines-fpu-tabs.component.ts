import { AsyncPipe, DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  inject,
  OnDestroy,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { NavigationStart, Router, RouterLink } from '@angular/router';
import { AbstractTabData } from '@hmcts/opal-frontend-common/components/abstract/abstract-tab-data';
import { IAbstractFormBaseFormErrorSummaryMessage } from '@hmcts/opal-frontend-common/components/abstract/interfaces';
import { GovukErrorSummaryComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-error-summary';
import {
  MojAlertComponent,
  MojAlertContentComponent,
  MojAlertIconComponent,
  MojAlertTextComponent,
} from '@hmcts/opal-frontend-common/components/moj/moj-alert';
import {
  MojSubNavigationComponent,
  MojSubNavigationItemComponent,
} from '@hmcts/opal-frontend-common/components/moj/moj-sub-navigation';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { IOpalFinesDraftAccountsResponse } from '@services/fines/opal-fines-service/interfaces/opal-fines-draft-account-data.interface';
import { IOpalFinesDraftAccountsBulkPatchRequestItem } from '@services/fines/opal-fines-service/interfaces/opal-fines-draft-accounts-bulk-patch-request-item.interface';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import {
  catchError,
  combineLatest,
  defer,
  distinctUntilChanged,
  EMPTY,
  filter,
  finalize,
  map,
  Observable,
  of,
  shareReplay,
  startWith,
  Subject,
  switchMap,
  takeUntil,
  tap,
} from 'rxjs';
import { FINES_DASHBOARD_ROUTING_PATHS } from '../../constants/fines-dashboard-routing-paths.constant';
import { FINES_ROUTING_PATHS } from '../../routing/constants/fines-routing-paths.constant';
import { FINES_FPU_TAB_FRAGMENTS } from '../constants/fines-fpu-tab-fragments.constant';
import { FINES_FPU_ROUTE_DATA_KEYS } from '../constants/fines-fpu-route-data-keys.constant';
import { FinesFpuToPublishComponent } from '../fines-fpu-to-publish/fines-fpu-to-publish.component';
import { FINES_FPU_RESOLVER_EMPTY_RESPONSE } from '../routing/resolvers/constants/fines-fpu-resolver-empty-response.constant';
import { FinesFpuPayloadService } from '../services/fines-fpu-payload.service';
import { FinesFpuStore } from '../stores/fines-fpu.store';

@Component({
  selector: 'app-fines-fpu-tabs',
  imports: [
    AsyncPipe,
    RouterLink,
    GovukErrorSummaryComponent,
    MojAlertComponent,
    MojAlertContentComponent,
    MojAlertIconComponent,
    MojAlertTextComponent,
    MojSubNavigationComponent,
    MojSubNavigationItemComponent,
    FinesFpuToPublishComponent,
  ],
  templateUrl: './fines-fpu-tabs.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesFpuTabsComponent extends AbstractTabData implements OnInit, OnDestroy {
  private readonly globalStore = inject(GlobalStore);
  private readonly bannerAtNavigationStart = toSignal(
    inject(Router).events.pipe(
      filter((event) => event instanceof NavigationStart),
      map(() => this.globalStore.bannerError()),
    ),
  );
  private readonly opalFines = inject(OpalFines);
  private readonly payloadService = inject(FinesFpuPayloadService);
  private readonly destroy$ = new Subject<void>();
  private readonly publicationAccepted$ = new Subject<void>();
  private readonly document = inject(DOCUMENT);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly pageHeading = viewChild<ElementRef<HTMLHeadingElement>>('pageHeading');
  private readonly toPublishTab = viewChild(FinesFpuToPublishComponent, { read: ElementRef<HTMLElement> });
  private readonly successBanner = viewChild(MojAlertComponent, { read: ElementRef<HTMLElement> });
  private readonly errorSummary = viewChild<GovukErrorSummaryComponent, ElementRef<HTMLElement>>('errorSummary', {
    read: ElementRef,
  });

  protected summaryErrors: IAbstractFormBaseFormErrorSummaryMessage[] = [];
  protected readonly finesFpuStore = inject(FinesFpuStore);
  protected readonly publicationRevision$ = toObservable(this.finesFpuStore.publicationRevision);
  protected readonly publishing = signal(false);
  protected readonly fragments = FINES_FPU_TAB_FRAGMENTS;
  protected readonly accountsDashboardRoute = [
    '/',
    FINES_ROUTING_PATHS.root,
    FINES_DASHBOARD_ROUTING_PATHS.root,
    FINES_DASHBOARD_ROUTING_PATHS.children.accounts,
  ];

  public tabData$!: Observable<IOpalFinesDraftAccountsResponse | null>;

  /**
   * Resolves empty or unsupported URL fragments to the default tab.
   *
   * @param fragment - The URL fragment requested by navigation.
   * @returns The supported tab fragment to display.
   */
  private normaliseFragment(fragment: string | null): string {
    return fragment === FINES_FPU_TAB_FRAGMENTS.published || fragment === FINES_FPU_TAB_FRAGMENTS.uploadErrors
      ? fragment
      : FINES_FPU_TAB_FRAGMENTS.toPublish;
  }

  /**
   * Reuses the initial resolver response and normalises fragments before deduplication to preserve browser navigation.
   *
   * @returns Draft accounts for the displayed business units, or null while another tab or a request is active.
   */
  private setupTabDataStream(): Observable<IOpalFinesDraftAccountsResponse | null> {
    let pendingResolvedDraftAccounts = this.activatedRoute.snapshot.data[FINES_FPU_ROUTE_DATA_KEYS.draftAccounts] as
      | IOpalFinesDraftAccountsResponse
      | undefined;
    const fragment$ = this.activatedRoute.fragment.pipe(
      map((fragment) => this.normaliseFragment(fragment)),
      distinctUntilChanged(),
    );

    return combineLatest([fragment$, this.publicationRevision$]).pipe(
      switchMap(([fragment]): Observable<IOpalFinesDraftAccountsResponse | null> => {
        const resolvedDraftAccounts = pendingResolvedDraftAccounts;
        pendingResolvedDraftAccounts = undefined;
        if (fragment !== this.finesFpuStore.fragment()) {
          this.globalStore.resetBannerError();
        }
        this.restoreHeadingFocus(fragment);
        this.summaryErrors = [];
        this.activeTab = fragment;
        this.finesFpuStore.setFragment(fragment);

        if (fragment !== FINES_FPU_TAB_FRAGMENTS.toPublish) {
          return of(null);
        }

        if (resolvedDraftAccounts) {
          return of(resolvedDraftAccounts);
        }

        return this.loadDraftAccounts().pipe(takeUntil(this.publicationAccepted$), startWith(null));
      }),
      tap((response) =>
        this.finesFpuStore.setTabData(
          response && this.payloadService.mapDraftAccountsToBusinessUnits(response, this.globalStore.userState()),
        ),
      ),
      takeUntil(this.destroy$),
      shareReplay({ bufferSize: 1, refCount: true }),
    );
  }

  /**
   * Fetches a fresh summary each time To publish is opened, without submitter or date restrictions.
   *
   * @returns Current draft accounts, leaving request errors to the shared HTTP error handler.
   */
  private loadDraftAccounts(): Observable<IOpalFinesDraftAccountsResponse> {
    return defer(() => {
      const userState = this.globalStore.userState();
      const params = this.payloadService.buildDraftAccountParams(userState);

      if (!params.businessUnitIds?.length) {
        return of(FINES_FPU_RESOLVER_EMPTY_RESPONSE);
      }

      this.opalFines.clearDraftAccountsCache();
      return this.opalFines.getDraftAccounts(params);
    }).pipe(catchError(() => EMPTY));
  }

  /** Moves focus before the focused panel, validation summary or confirmation is removed. */
  private restoreHeadingFocus(fragment: string): void {
    const focusedElement = this.document.activeElement;
    if (
      this.toPublishTab()?.nativeElement.contains(focusedElement) ||
      this.errorSummary()?.nativeElement.contains(focusedElement) ||
      (fragment !== this.fragments.toPublish && this.successBanner()?.nativeElement.contains(focusedElement))
    ) {
      this.pageHeading()?.nativeElement.focus();
    }
  }

  /** Submits the selected drafts once, even when the user switches tabs during publication. */
  protected registerAndPublish(payload: IOpalFinesDraftAccountsBulkPatchRequestItem[]): void {
    if (this.publishing() || !this.finesFpuStore.businessUnits().length) {
      return;
    }

    this.restoreHeadingFocus(this.fragments.toPublish);
    this.publishing.set(true);
    this.finesFpuStore.clearSuccessMessage();
    this.opalFines
      .patchDraftAccountsPayload(payload)
      .pipe(
        takeUntil(this.destroy$),
        catchError(() => EMPTY),
        finalize(() => this.publishing.set(false)),
      )
      .subscribe(({ successfully_processed }) => {
        const count = successfully_processed.length;
        if (count) {
          const subject = count === 1 ? 'ticket has' : 'tickets have';
          this.finesFpuStore.setSuccessMessage(`${count} Fixed Penalty ${subject} been submitted for publishing.`);
        }
        this.restoreHeadingFocus(this.finesFpuStore.fragment());
        // Cancel reads of the old rows before the store schedules the refresh.
        this.publicationAccepted$.next();
        this.finesFpuStore.recordPublication();
      });
  }

  /** Displays the form's validation errors below the page heading and focuses the summary on each invalid submit. */
  protected setSummaryErrors(errors: IAbstractFormBaseFormErrorSummaryMessage[]): void {
    this.summaryErrors = errors;
    if (errors.length) {
      this.changeDetector.detectChanges();
      this.errorSummary()?.nativeElement.querySelector<HTMLElement>('.govuk-error-summary')?.focus();
    }
  }

  protected focusField(fieldId: string): void {
    this.document.getElementById(fieldId)?.focus();
  }

  protected handleClearSuccessMessage(): void {
    this.finesFpuStore.clearSuccessMessage();
    this.pageHeading()?.nativeElement.focus();
  }

  /**
   * Requests navigation to a supported tab through the shared tab handler.
   *
   * @param fragment - The tab selected by the user.
   */
  public override handleTabSwitch(fragment: string): void {
    super.handleTabSwitch(this.normaliseFragment(fragment));
  }

  /** Restores the initial tab from the URL and prepares its data stream for the template. */
  public ngOnInit(): void {
    this.activeTab = this.normaliseFragment(this.activatedRoute.snapshot.fragment);
    this.finesFpuStore.setFragment(this.activeTab);
    this.tabData$ = this.setupTabDataStream();
  }

  /** Clears the outgoing uploads error if a destination resolver hasn't replaced it. */
  public ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    const outgoingBanner = this.bannerAtNavigationStart();
    if (outgoingBanner?.error && outgoingBanner === this.globalStore.bannerError()) {
      this.globalStore.resetBannerError();
    }
  }
}

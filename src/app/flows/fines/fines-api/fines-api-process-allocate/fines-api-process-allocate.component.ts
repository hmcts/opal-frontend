import { AbstractBackLinkBaseComponent } from '@hmcts/opal-frontend-common/components/abstract/abstract-back-link-base';
import {
  MojAlertComponent,
  MojAlertContentComponent,
  MojAlertIconComponent,
  MojAlertTextComponent,
} from '@hmcts/opal-frontend-common/components/moj/moj-alert';
import { FINES_REPORTS_ROUTING_PATHS } from '../../fines-reports/routing/constants/fines-reports-routing-paths.constant';
import { FINES_REPORTS_SUMMARY_LIST_ROUTING_PATHS } from '../../fines-reports/fines-reports-summary-list/routing/constants/fines-reports-summary-list-routing-paths.constant';
import { FinesApiIgnoredComponent } from './fines-api-ignored-tab/fines-api-ignored.component';
import { IFinesApiIgnoredData } from './fines-api-ignored-tab/interfaces/fines-api-ignored-data.interface';
import { getIgnoredDateBounds } from '../services/utils/fines-api-ignored-dates.utils';
import { IOpalFinesSourceMapping } from '../../services/opal-fines-service/interfaces/opal-fines-source-mapping.interface';
import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { GovukCancelLinkComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-cancel-link';
import { CanDeactivateTypes } from '@hmcts/opal-frontend-common/guards/can-deactivate/types';
import {
  MojSubNavigationComponent,
  MojSubNavigationItemComponent,
} from '@hmcts/opal-frontend-common/components/moj/moj-sub-navigation';
import {
  EMPTY,
  Observable,
  Subject,
  catchError,
  distinctUntilChanged,
  forkJoin,
  map,
  startWith,
  switchMap,
  takeUntil,
} from 'rxjs';
import { FINES_DASHBOARD_ROUTING_PATHS } from '../../constants/fines-dashboard-routing-paths.constant';
import { FINES_ROUTING_PATHS } from '../../routing/constants/fines-routing-paths.constant';
import { IOpalFinesInterfaceJobSummary } from '../../services/opal-fines-service/interfaces/opal-fines-interface-job-summary.interface';
import { IOpalFinesInterfaceJobsSummaryParams } from '../../services/opal-fines-service/interfaces/opal-fines-interface-jobs-summary-params.interface';
import { OpalFines } from '../../services/opal-fines-service/opal-fines.service';
import { FINES_API_ROUTING_PATHS } from '../routing/constants/fines-api-routing-paths.constant';
import { FinesApiPayloadService } from '../services/fines-api-payload.service';
import { FinesApiStore } from '../stores/fines-api.store';
import { FINES_API_PROCESS_ALLOCATE_CONTENT } from './constants/fines-api-process-allocate-content.constant';
import { FINES_API_PROCESS_ALLOCATE_TABS_KEYS } from './constants/fines-api-process-allocate-tabs-keys.constant';
import { FINES_API_PROCESS_ALLOCATE_TABS } from './constants/fines-api-process-allocate-tabs.constant';
import { FinesApiAllocateComponent } from './fines-api-allocate-tab/fines-api-allocate.component';
import { FINES_API_ALLOCATE_CONTENT } from './fines-api-allocate-tab/constants/fines-api-allocate-content.constant';
import { IFinesApiAllocateData } from './fines-api-allocate-tab/interfaces/fines-api-allocate-data.interface';
import { FinesApiProcessComponent } from './fines-api-process-tab/fines-api-process.component';
import { IFinesApiProcessData } from './fines-api-process-tab/interfaces/fines-api-process-data.interface';
import { IFinesApiProcessAllocateTabs } from './interfaces/fines-api-process-allocate-tabs.interface';
import { TFinesApiProcessAllocateTabKey } from './types/fines-api-process-allocate-tab-key.type';

@Component({
  selector: 'app-fines-api-process-allocate',
  imports: [
    AsyncPipe,
    RouterLink,
    MojAlertComponent,
    MojAlertContentComponent,
    MojAlertIconComponent,
    MojAlertTextComponent,
    FinesApiIgnoredComponent,
    FinesApiProcessComponent,
    FinesApiAllocateComponent,
    GovukCancelLinkComponent,
    MojSubNavigationComponent,
    MojSubNavigationItemComponent,
  ],
  templateUrl: './fines-api-process-allocate.component.html',
  styleUrl: './fines-api-process-allocate.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesApiProcessAllocateComponent extends AbstractBackLinkBaseComponent implements OnInit, OnDestroy {
  private readonly activatedRoute = inject(ActivatedRoute);
  private readonly sourceLabels: ReadonlyMap<string, string> = new Map(
    (this.activatedRoute.snapshot.data['sourceMappings'] as IOpalFinesSourceMapping[]).map(({ code, display_name }) => [
      code.trim().toUpperCase(),
      display_name,
    ]),
  );
  private readonly finesApiPayloadService = inject(FinesApiPayloadService);
  private readonly opalFinesService = inject(OpalFines);
  private readonly router = inject(Router);
  private readonly processDataRefresh = new Subject<void>();
  private readonly allocateDataRefresh = new Subject<void>();
  private readonly cancelAllocateRefresh = new Subject<void>();
  private readonly ignoredDataRefresh = new Subject<void>();

  protected readonly finesApiStore = inject(FinesApiStore);
  protected readonly cashListRoute = [
    '/',
    FINES_ROUTING_PATHS.root,
    FINES_REPORTS_ROUTING_PATHS.root,
    FINES_REPORTS_SUMMARY_LIST_ROUTING_PATHS.children.cashList,
    FINES_REPORTS_ROUTING_PATHS.children.summaryList,
  ];
  protected readonly submittedCount = signal(0);
  protected readonly content = FINES_API_PROCESS_ALLOCATE_CONTENT;
  protected readonly allocateContent = FINES_API_ALLOCATE_CONTENT;
  protected readonly tabs: IFinesApiProcessAllocateTabs = FINES_API_PROCESS_ALLOCATE_TABS;
  protected readonly tabKeys = FINES_API_PROCESS_ALLOCATE_TABS_KEYS;
  /** Fetches on every Process-tab subscription and explicit refresh without replaying a previous response. */
  protected readonly tabProcess$: Observable<IFinesApiProcessData> = this.processDataRefresh.pipe(
    startWith(undefined),
    switchMap(() => this.fetchProcessData()),
  );

  /** Each tab entry subscribes afresh; refresh replaces any in-flight pair of reads. */
  protected readonly tabAllocate$: Observable<IFinesApiAllocateData> = this.allocateDataRefresh.pipe(
    startWith(undefined),
    // Cancel only the current reads so subsequent explicit refreshes still work.
    switchMap(() => this.fetchAllocateData().pipe(takeUntil(this.cancelAllocateRefresh))),
  );

  /** One shell-level subscription keeps the counter and table in sync across tab switches. */
  protected readonly tabIgnored$: Observable<IFinesApiIgnoredData | null> = toObservable(
    this.finesApiStore.selectedBusinessUnitIds,
  ).pipe(
    // Start on subscription; suppress the same initial value subsequently emitted by toObservable.
    startWith(this.finesApiStore.selectedBusinessUnitIds()),
    distinctUntilChanged(),
    switchMap((businessUnitIds) =>
      this.ignoredDataRefresh.pipe(
        startWith(undefined),
        switchMap(() => this.fetchIgnoredData(businessUnitIds)),
        // Clear the previous selection's count/rows while loading a different BU selection.
        startWith(null),
      ),
    ),
  );

  /**
   * Loads ignored payment files completed within the past fourteen UK calendar days.
   *
   * @param businessUnitIds Selected business units used to scope the request.
   * @returns Mapped ignored-file data, or an empty stream when no units are selected or the read fails.
   * Failed refreshes leave the last successful display intact; the interceptor handles API errors.
   */
  private fetchIgnoredData(businessUnitIds: number[]): Observable<IFinesApiIgnoredData> {
    if (businessUnitIds.length === 0) {
      return EMPTY;
    }

    return this.opalFinesService
      .getInterfaceJobsSummary({
        business_unit_ids: businessUnitIds,
        statuses: ['IGNORED'],
        interface_name: 'payments_in',
        ...getIgnoredDateBounds(),
      })
      .pipe(
        map((response) => this.finesApiPayloadService.mapIgnoredData(response, this.sourceLabels)),
        // The interceptor owns API errors; an unsuccessful read is not a successful empty result.
        catchError(() => EMPTY),
      );
  }

  /** Publishes one consistent display only after both selected-BU reads complete. */
  private fetchAllocateData(): Observable<IFinesApiAllocateData> {
    const businessUnitIds = this.finesApiStore.selectedBusinessUnitIds();
    if (businessUnitIds.length === 0) {
      return EMPTY;
    }

    return forkJoin({
      jobs: this.opalFinesService.getInterfaceJobsSummary({
        business_unit_ids: businessUnitIds,
        statuses: ['PROCESSING'],
        interface_name: 'payments_in',
      }),
      tills: this.opalFinesService.getTills({
        business_unit_ids: businessUnitIds,
        statuses: ['Created', 'Failed'],
        auto_payments: true,
      }),
    }).pipe(
      map(({ jobs, tills }) => this.finesApiPayloadService.mapAllocateData(jobs, tills, this.sourceLabels)),
      // The interceptor owns API errors. Retain the last complete display and keep Refresh usable.
      catchError(() => EMPTY),
    );
  }

  /** Maps raw Process jobs into the Process tab view model. */
  private buildProcessData(processInterfaceJobs: IOpalFinesInterfaceJobSummary[]): IFinesApiProcessData {
    return {
      tableData: this.finesApiPayloadService.mapInterfaceJobs(processInterfaceJobs, this.sourceLabels),
    };
  }

  /** Builds the Process request from business units selected earlier in the flow. */
  private getProcessRequestParams(): IOpalFinesInterfaceJobsSummaryParams {
    return {
      business_unit_ids: this.finesApiStore.selectedBusinessUnitIds(),
      statuses: ['CREATED', 'FAILED'],
      interface_name: 'payments_in',
    };
  }

  /** Loads current Process rows and retains raw data only for confirmation and job-ID mapping. */
  private fetchProcessData(): Observable<IFinesApiProcessData> {
    return this.opalFinesService.getInterfaceJobsSummary(this.getProcessRequestParams()).pipe(
      map((response) => {
        const processInterfaceJobs = this.finesApiPayloadService.extractInterfaceJobs(response);
        this.finesApiStore.setProcessInterfaceJobs(processInterfaceJobs);

        return this.buildProcessData(processInterfaceJobs);
      }),
      // The standard HTTP interceptor presents the error banner. Completing without a new value
      // preserves the last rendered tab data and avoids presenting a failed request as an empty result.
      catchError(() => EMPTY),
    );
  }

  /** Builds the absolute Finance dashboard route used when cancelling the journey. */
  private get financeDashboardRoute(): string[] {
    return [
      '/',
      FINES_ROUTING_PATHS.root,
      FINES_DASHBOARD_ROUTING_PATHS.root,
      FINES_DASHBOARD_ROUTING_PATHS.children.finance,
    ];
  }

  /** Returns whether the active navigation is taking the user back to Select Business Units. */
  private isNavigatingToSelectBusinessUnits(): boolean {
    const nextUrl = this.router.currentNavigation()?.finalUrl?.toString();
    const nextUrlPath = nextUrl?.split(/[?#]/)[0];

    return (
      nextUrlPath ===
      `/${FINES_ROUTING_PATHS.root}/${FINES_API_ROUTING_PATHS.root}/${FINES_API_ROUTING_PATHS.children.selectBusinessUnits}`
    );
  }

  /** Keeps the URL fragment aligned with the active tab. */
  private syncTabFragment(tab: TFinesApiProcessAllocateTabKey): void {
    if (this.activatedRoute.snapshot.fragment === tab) {
      return;
    }

    void this.router.navigate([], {
      relativeTo: this.activatedRoute,
      fragment: tab,
      queryParamsHandling: 'preserve',
      replaceUrl: true,
    });
  }

  /** Returns whether a sub-navigation fragment is a supported Automatic Cash Input tab. */
  private isFinesApiTab(tab: string): tab is TFinesApiProcessAllocateTabKey {
    return Object.values(this.tabKeys).includes(tab as TFinesApiProcessAllocateTabKey);
  }

  /**
   * Requests fresh ignored-file rows and their matching tab count using the current business units.
   *
   * @returns Nothing; emits to the shared refresh stream regardless of the active tab.
   */
  protected refreshIgnoredData(): void {
    this.ignoredDataRefresh.next();
  }

  /** Loads the selected tab and clears Process-file selections when changing tabs. */
  protected handleTabSwitch(tab: string): void {
    if (!this.isFinesApiTab(tab)) {
      this.syncTabFragment(this.finesApiStore.activeTab());
      return;
    }

    if (tab !== this.finesApiStore.activeTab()) {
      this.submittedCount.set(0);
      this.finesApiStore.setSelectedFileIds([]);
      this.finesApiStore.setActiveTab(tab);
    }

    this.syncTabFragment(tab);
  }

  /** Reloads the Process tab data in response to its Refresh action. */
  protected refreshProcessData(): void {
    this.processDataRefresh.next();
  }

  /** Prevents reads started before allocation from restoring submitted tills. */
  protected handleAllocationStarted(): void {
    this.cancelAllocateRefresh.next();
  }

  /** Reloads both Allocate datasets; the child clears local selection before emitting. */
  protected refreshAllocateData(): void {
    this.submittedCount.set(0);
    this.allocateDataRefresh.next();
  }

  /** Navigates back to Select Business Units and clears flow state only after navigation succeeds. */
  protected navigateBack(): void {
    void this.router
      .navigate([FINES_API_ROUTING_PATHS.children.selectBusinessUnits], {
        relativeTo: this.activatedRoute.parent,
        state: { resetFinesApiState: true },
      })
      .then((navigated) => {
        if (navigated) {
          this.finesApiStore.resetFinesApiState();
        }
      });
  }

  /** Navigates to the Finance dashboard and clears flow state only after navigation succeeds. */
  protected cancel(): void {
    void this.router.navigate(this.financeDashboardRoute).then((navigated) => {
      if (navigated) {
        this.finesApiStore.resetFinesApiState();
      }
    });
  }

  public ngOnInit(): void {
    this.setBackLink({ onClick: () => this.navigateBack() });
    this.finesApiStore.setUnsavedChanges(this.finesApiStore.hasSelectedFiles());
  }

  public canDeactivate(): CanDeactivateTypes {
    // The parent journey guard owns external exits. This child guard fills the sibling-route
    // gap for Back while allowing Process -> Confirm to retain the selected file IDs.
    return !this.isNavigatingToSelectBusinessUnits() || !this.finesApiStore.hasSelectedFiles();
  }

  public override ngOnDestroy(): void {
    super.ngOnDestroy();
    this.ignoredDataRefresh.complete();
    this.processDataRefresh.complete();
    this.allocateDataRefresh.complete();
    this.cancelAllocateRefresh.complete();
  }
}

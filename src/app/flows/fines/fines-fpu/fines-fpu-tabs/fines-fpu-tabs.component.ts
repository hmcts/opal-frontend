import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, OnDestroy, OnInit, viewChild } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { AbstractTabData } from '@hmcts/opal-frontend-common/components/abstract/abstract-tab-data';
import {
  MojSubNavigationComponent,
  MojSubNavigationItemComponent,
} from '@hmcts/opal-frontend-common/components/moj/moj-sub-navigation';
import { MojNotificationBadgeComponent } from '@hmcts/opal-frontend-common/components/moj/moj-notification-badge';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { IOpalFinesDraftAccountsResponse } from '@services/fines/opal-fines-service/interfaces/opal-fines-draft-account-data.interface';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import {
  catchError,
  combineLatest,
  defer,
  distinctUntilChanged,
  EMPTY,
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
import { FinesFpuUploadErrorsComponent } from '../fines-fpu-upload-errors/fines-fpu-upload-errors.component';
import { IFinesFpuBusinessUnit } from '../interfaces/fines-fpu-business-unit.interface';
import { FinesFpuPayloadService } from '../services/fines-fpu-payload.service';
import { FinesFpuStore } from '../stores/fines-fpu.store';
import { IFinesFpuState } from '../stores/interfaces/fines-fpu-state.interface';

@Component({
  selector: 'app-fines-fpu-tabs',
  imports: [
    AsyncPipe,
    RouterLink,
    MojSubNavigationComponent,
    MojSubNavigationItemComponent,
    MojNotificationBadgeComponent,
    FinesFpuToPublishComponent,
    FinesFpuUploadErrorsComponent,
  ],
  templateUrl: './fines-fpu-tabs.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesFpuTabsComponent extends AbstractTabData implements OnInit, OnDestroy {
  private readonly globalStore = inject(GlobalStore);
  private readonly opalFines = inject(OpalFines);
  private readonly payloadService = inject(FinesFpuPayloadService);
  private readonly uploadErrors = viewChild(FinesFpuUploadErrorsComponent);
  private readonly destroy$ = new Subject<void>();
  private readonly fragment$ = this.activatedRoute.fragment.pipe(
    map((fragment) => this.normaliseFragment(fragment)),
    distinctUntilChanged(),
  );

  private readonly finesFpuStore = inject(FinesFpuStore);
  private readonly publicationRevision$ = toObservable(this.finesFpuStore.publicationRevision);
  private readonly tabState$ = this.setupTabStateStream();
  protected readonly fragments = FINES_FPU_TAB_FRAGMENTS;
  protected readonly accountsDashboardRoute = [
    '/',
    FINES_ROUTING_PATHS.root,
    FINES_DASHBOARD_ROUTING_PATHS.root,
    FINES_DASHBOARD_ROUTING_PATHS.children.accounts,
  ];

  protected readonly activeUploadErrorCount = computed(() => this.uploadErrors()?.count() ?? null);
  protected readonly uploadErrorCount$ = this.setupUploadErrorCountStream();

  public readonly tabData$ = this.tabState$.pipe(map(({ tabData }) => tabData));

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
   * @returns The current fragment and its business unit summaries, or null data until To publish loads successfully.
   */
  private setupTabStateStream(): Observable<Pick<IFinesFpuState, 'fragment' | 'tabData'>> {
    let pendingResolvedDraftAccounts = this.activatedRoute.snapshot.data[FINES_FPU_ROUTE_DATA_KEYS.draftAccounts] as
      | IOpalFinesDraftAccountsResponse
      | undefined;

    return this.fragment$.pipe(
      switchMap((fragment) => {
        const resolvedDraftAccounts = pendingResolvedDraftAccounts;
        pendingResolvedDraftAccounts = undefined;
        this.activeTab = fragment;
        this.finesFpuStore.setFragment(fragment);

        if (fragment !== FINES_FPU_TAB_FRAGMENTS.toPublish) {
          return of({ fragment, tabData: null });
        }

        const businessUnits$ = resolvedDraftAccounts
          ? of(this.payloadService.mapDraftAccountsToBusinessUnits(resolvedDraftAccounts, this.globalStore.userState()))
          : this.loadBusinessUnits().pipe(startWith(null));
        return businessUnits$.pipe(map((tabData) => ({ fragment, tabData })));
      }),
      tap(({ tabData }) => this.finesFpuStore.setTabData(tabData)),
      takeUntil(this.destroy$),
      shareReplay({ bufferSize: 1, refCount: true }),
    );
  }

  /**
   * Refreshes the badge count when the tab changes or a publication completes.
   * Waits for a successful To publish list so a badge response cannot clear its load error.
   * The active Upload errors tab supplies its own count from the displayed rows.
   *
   * @returns The count, zero if no business units are eligible, or null while loading or on Upload errors.
   */
  private setupUploadErrorCountStream(): Observable<number | null> {
    return combineLatest([this.tabState$, this.publicationRevision$]).pipe(
      switchMap(([{ fragment, tabData }]) => {
        if (fragment === this.fragments.uploadErrors || (fragment === this.fragments.toPublish && tabData === null)) {
          return of(null);
        }

        const params = this.payloadService.buildUploadErrorParams(this.globalStore.userState());
        if (!params.businessUnitIds?.length) {
          return of(0);
        }

        return this.opalFines.getDraftAccountCount(params).pipe(
          map(({ count }) => count),
          catchError(() => EMPTY),
          startWith(null),
        );
      }),
      takeUntil(this.destroy$),
    );
  }

  /**
   * Fetches a fresh summary each time To publish is opened, without submitter or date restrictions.
   *
   * @returns Eligible business unit summaries, leaving request errors to the shared HTTP error handler.
   */
  private loadBusinessUnits(): Observable<IFinesFpuBusinessUnit[]> {
    return defer(() => {
      const userState = this.globalStore.userState();
      const params = this.payloadService.buildDraftAccountParams(userState);

      if (!params.businessUnitIds?.length) {
        return of([]);
      }

      this.opalFines.clearDraftAccountsCache();
      return this.opalFines
        .getDraftAccounts(params)
        .pipe(map((response) => this.payloadService.mapDraftAccountsToBusinessUnits(response, userState)));
    }).pipe(catchError(() => EMPTY));
  }

  /**
   * Requests navigation to a supported tab through the shared tab handler.
   *
   * @param fragment - The tab selected by the user.
   */
  public override handleTabSwitch(fragment: string): void {
    super.handleTabSwitch(this.normaliseFragment(fragment));
  }

  /** Restores the initial tab from the URL. */
  public ngOnInit(): void {
    this.activeTab = this.normaliseFragment(this.activatedRoute.snapshot.fragment);
    this.finesFpuStore.setFragment(this.activeTab);
  }

  /** Stops fragment subscriptions and prevents responses from updating a destroyed page. */
  public ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}

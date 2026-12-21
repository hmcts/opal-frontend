import { AsyncPipe, isPlatformBrowser } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  NgZone,
  PLATFORM_ID,
  signal,
} from '@angular/core';
import { Title } from '@angular/platform-browser';
import { FINES_PERMISSIONS } from '@constants/fines-permissions.constant';
import { PermissionsService } from '@hmcts/opal-frontend-common/services/permissions-service';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { IGlobalErrorState } from '@hmcts/opal-frontend-common/stores/global/interfaces';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { DateTime } from 'luxon';
import { catchError, defaultIfEmpty, EMPTY, map, Observable, of, repeat, startWith, switchMap, tap } from 'rxjs';
import { RELEASE_1B_FEATURE_FLAG } from '../../constants/release-feature-flags.constant';
import { getFeatureFlagReleaseState } from '../../utils/fines-section-permissions.utils';
import { IFinesFpuPublishedAccount } from '../interfaces/fines-fpu-published-account.interface';
import { FINES_FPU_ROUTING_TITLES } from '../routing/constants/fines-fpu-routing-titles.constant';
import { FinesFpuPayloadService } from '../services/fines-fpu-payload.service';
import { FinesFpuPublishedTableWrapperComponent } from './fines-fpu-published-table-wrapper/fines-fpu-published-table-wrapper.component';

@Component({
  selector: 'app-fines-fpu-published',
  imports: [AsyncPipe, FinesFpuPublishedTableWrapperComponent],
  templateUrl: './fines-fpu-published.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesFpuPublishedComponent {
  private readonly globalStore = inject(GlobalStore);
  private readonly opalFines = inject(OpalFines);
  private readonly payloadService = inject(FinesFpuPayloadService);
  private readonly permissions = inject(PermissionsService);
  private readonly ngZone = inject(NgZone);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private publishedErrorBanner?: IGlobalErrorState;

  protected readonly canViewAccounts = computed(
    () =>
      getFeatureFlagReleaseState(this.globalStore.featureFlags())[RELEASE_1B_FEATURE_FLAG] === true &&
      this.permissions
        .getUniquePermissions(this.globalStore.userState())
        .includes(FINES_PERMISSIONS['search-and-view-accounts']),
  );

  protected readonly liveRegionReady = signal(false);
  protected readonly publishedAccountsState$ = this.publicationDayChanges().pipe(
    startWith(undefined),
    switchMap(() =>
      this.loadPublishedAccounts().pipe(
        map((accounts) => ({ status: 'loaded', accounts }) as const),
        // The shared interceptor completes a retriable 409 without emitting a response.
        defaultIfEmpty({ status: 'error', hasBanner: true } as const),
        catchError((error: unknown) =>
          of({
            status: 'error',
            hasBanner: error instanceof HttpErrorResponse && error.error?.retriable !== false,
          } as const),
        ),
        tap((state) => {
          if (state.status === 'error' && state.hasBanner) {
            this.publishedErrorBanner = this.globalStore.bannerError();
          }
        }),
        startWith({ status: 'loading' } as const),
      ),
    ),
  );

  constructor() {
    // Mount the empty live region before adding its first loading announcement.
    afterNextRender(() => this.liveRegionReady.set(true));
    const title = inject(Title);
    const baseTitle = `OPAL - ${FINES_FPU_ROUTING_TITLES.root}`;
    const publishedTitle = `${baseTitle} - Published`;
    title.setTitle(publishedTitle);
    inject(DestroyRef).onDestroy(() => {
      if (this.globalStore.bannerError() === this.publishedErrorBanner) {
        this.globalStore.resetBannerError();
      }
      // A destination resolver may already have set the next page's title.
      if (title.getTitle() === publishedTitle) {
        title.setTitle(baseTitle);
      }
    });
  }

  private loadPublishedAccounts(): Observable<IFinesFpuPublishedAccount[]> {
    // The API filters its stored publication timestamps by UTC calendar date.
    const publicationDay = DateTime.utc().toISODate()!;
    const filters = this.payloadService.buildPublishedDraftAccountParams(this.globalStore.userState(), publicationDay);

    if (!filters.businessUnitIds?.length) {
      return of([]);
    }

    this.opalFines.clearDraftAccountsCache();
    return this.opalFines
      .getDraftAccounts(filters)
      .pipe(map(({ summaries }) => this.payloadService.mapPublishedDraftAccounts(summaries)));
  }

  /** Reloads an open tab at midnight without delaying Angular stability or SSR hydration. */
  private publicationDayChanges(): Observable<void> {
    if (!this.isBrowser) {
      return EMPTY;
    }

    return new Observable<void>((subscriber) =>
      this.ngZone.runOutsideAngular(() => {
        const now = DateTime.utc();
        const midnight = now.plus({ days: 1 }).startOf('day');
        const timeout = setTimeout(() => {
          this.ngZone.run(() => subscriber.next());
          subscriber.complete();
        }, midnight.toMillis() - now.toMillis());

        return () => clearTimeout(timeout);
      }),
    ).pipe(repeat());
  }
}

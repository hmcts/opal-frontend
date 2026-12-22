import { HttpErrorResponse } from '@angular/common/http';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  DOCUMENT,
  inject,
  Injector,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AbstractFormParentBaseComponent } from '@hmcts/opal-frontend-common/components/abstract/abstract-form-parent-base';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import {
  catchError,
  defaultIfEmpty,
  distinctUntilChanged,
  EMPTY,
  finalize,
  map,
  of,
  skip,
  switchMap,
  takeUntil,
  tap,
} from 'rxjs';
import { IFinesFpuTicket } from '../interfaces/fines-fpu-ticket.interface';
import { FINES_FPU_ROUTE_DATA_KEYS } from '../constants/fines-fpu-route-data-keys.constant';
import { FINES_FPU_TAB_FRAGMENTS } from '../constants/fines-fpu-tab-fragments.constant';
import { FINES_FPU_UPLOADS_PATH } from '../routing/constants/fines-fpu-uploads-path.constant';
import { buildFinesFpuResolutionPayload } from '../services/utils/fines-fpu-build-resolution-payload.utils';
import { FinesFpuStore } from '../stores/fines-fpu.store';
import { FinesFpuResolutionFormComponent } from './fines-fpu-resolution-form/fines-fpu-resolution-form.component';
import { IFinesFpuResolution } from './interfaces/fines-fpu-resolution.interface';
import { FinesFpuTicketSummaryComponent } from './fines-fpu-ticket-summary/fines-fpu-ticket-summary.component';
import { getFinesFpuTicketDefendantName } from './utils/fines-fpu-ticket-defendant.utils';

@Component({
  selector: 'app-fines-fpu-ticket-history-details',
  imports: [RouterLink, FinesFpuResolutionFormComponent, FinesFpuTicketSummaryComponent],
  templateUrl: './fines-fpu-ticket-history-details.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesFpuTicketHistoryDetailsComponent extends AbstractFormParentBaseComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly appRouter = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly opalFines = inject(OpalFines);
  private readonly store = inject(FinesFpuStore);

  protected readonly uploadErrorsFragment = FINES_FPU_TAB_FRAGMENTS.uploadErrors;
  protected readonly uploadsPath = FINES_FPU_UPLOADS_PATH;
  protected readonly draft = toSignal(
    this.route.data.pipe(
      map((data) => data[FINES_FPU_ROUTE_DATA_KEYS.ticket] as IFinesFpuTicket | null),
      distinctUntilChanged(),
      tap(() => {
        // The router reuses this parent when a different ticket is selected, even if that ticket fails to load.
        this.stateUnsavedChanges = false;
      }),
    ),
    { requireSync: true },
  );
  protected readonly submitting = signal(false);

  /** Moves focus to the shared HTTP error banner once Angular has rendered it above the router outlet. */
  private focusSaveError(): void {
    afterNextRender(
      () => {
        const banner = this.document.querySelector<HTMLElement>('main .moj-alert--error');
        if (banner) {
          banner.tabIndex = -1;
          banner.focus();
        }
      },
      { injector: this.injector },
    );
  }

  /**
   * Submits one resolution at a time. An accepted PATCH returns the user to Upload errors.
   * A save error displayed in the banner leaves the form available for correction or retry.
   *
   * @param draft - The displayed ticket, including the ETag read when it was opened.
   * @param resolution - The outcome and supporting note validated by the form.
   */
  protected save(draft: IFinesFpuTicket, resolution: IFinesFpuResolution): void {
    if (this.submitting()) {
      return;
    }

    this.submitting.set(true);
    const payload = buildFinesFpuResolutionPayload(resolution.outcome, resolution.details);
    this.opalFines
      .patchDraftAccountPayload(draft.draft_account_id, payload, draft.version)
      .pipe(
        map(() => true),
        // The shared interceptor completes a retriable conflict without emitting a response.
        defaultIfEmpty(false),
        catchError((error: HttpErrorResponse) => {
          if (error.error?.retriable === false) {
            // Allow the shared interceptor's error-page redirect to pass the unsaved-changes guard.
            this.stateUnsavedChanges = false;
            return EMPTY;
          }
          return of(false);
        }),
        switchMap((saved) => {
          if (!saved) {
            this.focusSaveError();
            return EMPTY;
          }
          this.stateUnsavedChanges = false;
          if (resolution.outcome === 'resolved') {
            this.store.recordResolution(getFinesFpuTicketDefendantName(draft) ?? 'the defendant');
          }
          // Keep Continue disabled until navigation finishes.
          return this.appRouter.navigate([this.uploadsPath], { fragment: this.uploadErrorsFragment });
        }),
        takeUntil(this.route.data.pipe(skip(1))),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.submitting.set(false)),
      )
      .subscribe();
  }
}

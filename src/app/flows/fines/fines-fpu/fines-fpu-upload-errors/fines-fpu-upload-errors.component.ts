import { ChangeDetectionStrategy, Component, computed, inject, OnDestroy, OnInit } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import {
  MojAlertComponent,
  MojAlertContentComponent,
  MojAlertIconComponent,
  MojAlertTextComponent,
} from '@hmcts/opal-frontend-common/components/moj/moj-alert';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { catchError, defaultIfEmpty, EMPTY, map, of, startWith, switchMap } from 'rxjs';
import { FINES_FPU_ROUTING_TITLES } from '../routing/constants/fines-fpu-routing-titles.constant';
import { FinesFpuPayloadService } from '../services/fines-fpu-payload.service';
import { FinesFpuStore } from '../stores/fines-fpu.store';
import { FinesFpuUploadErrorsTableWrapperComponent } from './fines-fpu-upload-errors-table-wrapper/fines-fpu-upload-errors-table-wrapper.component';

@Component({
  selector: 'app-fines-fpu-upload-errors',
  imports: [
    MojAlertComponent,
    MojAlertContentComponent,
    MojAlertIconComponent,
    MojAlertTextComponent,
    FinesFpuUploadErrorsTableWrapperComponent,
  ],
  templateUrl: './fines-fpu-upload-errors.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesFpuUploadErrorsComponent implements OnInit, OnDestroy {
  private readonly title = inject(Title);
  private readonly globalStore = inject(GlobalStore);
  private readonly finesFpuStore = inject(FinesFpuStore);
  private readonly payloadService = inject(FinesFpuPayloadService);
  private readonly opalFines = inject(OpalFines);
  private readonly pageTitle = `OPAL - ${FINES_FPU_ROUTING_TITLES.uploadErrors}`;
  protected readonly rows = toSignal(
    toObservable(this.finesFpuStore.publicationRevision).pipe(
      switchMap(() =>
        this.loadUploadErrors().pipe(
          // The shared HTTP interceptor presents errors. Keep failures distinct from an empty result.
          catchError(() => EMPTY),
          defaultIfEmpty(undefined),
          startWith(null),
        ),
      ),
    ),
    { initialValue: null },
  );

  protected readonly resolvedDefendantName = this.finesFpuStore.consumeResolvedDefendantName();
  public readonly count = computed(() => this.rows()?.length ?? null);

  private loadUploadErrors() {
    const params = this.payloadService.buildUploadErrorParams(this.globalStore.userState());
    const businessUnitIds = params.businessUnitIds;
    if (!businessUnitIds?.length) {
      return of([]);
    }

    this.opalFines.clearDraftAccountsCache();
    return this.opalFines
      .getDraftAccounts(params)
      .pipe(map(({ summaries }) => this.payloadService.mapUploadErrors(summaries, businessUnitIds)));
  }

  public ngOnInit(): void {
    this.title.setTitle(this.pageTitle);
  }

  public ngOnDestroy(): void {
    if (this.title.getTitle() === this.pageTitle) {
      this.title.setTitle(`OPAL - ${FINES_FPU_ROUTING_TITLES.root}`);
    }
  }
}

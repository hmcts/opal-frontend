import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  input,
  Input,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { finalize, noop, Subject, takeUntil } from 'rxjs';
import { AbstractReportInstancesTableBaseComponent } from '@hmcts/opal-frontend-common/components/abstract/abstract-report-instances-table-base';
import {
  MojSortableTableComponent,
  MojSortableTableHeaderComponent,
  MojSortableTableRowComponent,
  MojSortableTableRowDataComponent,
  MojSortableTableStatusComponent,
} from '@hmcts/opal-frontend-common/components/moj/moj-sortable-table';
import { MojPaginationComponent } from '@hmcts/opal-frontend-common/components/moj/moj-pagination';
import { CustomHorizontalScrollPaneComponent } from '@hmcts/opal-frontend-common/components/custom/custom-horizontal-scroll-pane';
import { IFinesReportsSummaryListTableData } from '../interfaces/fines-reports-summary-list-table-data.interface';
import { IFinesReportsSummaryListTableWrapperTableSort } from './interfaces/fines-reports-summary-list-table-wrapper-table-sort.interface';
import { FINES_REPORTS_SUMMARY_LIST_TABLE_WRAPPER_TABLE_SORT_DEFAULT } from './constants/fines-reports-summary-list-table-wrapper-table-sort-default.constant';
import { FINES_REPORTS_ROUTING_PATHS } from '../../routing/constants/fines-reports-routing-paths.constant';
import { FileService } from '@hmcts/opal-frontend-common/services/file-service';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { IOpalFinesFileTypeMapping } from '@services/fines/opal-fines-service/interfaces/opal-fines-file-type-mapping.interface';

@Component({
  selector: 'app-fines-reports-summary-list-table-wrapper',
  imports: [
    CommonModule,
    MojSortableTableComponent,
    MojSortableTableHeaderComponent,
    MojPaginationComponent,
    MojSortableTableRowComponent,
    MojSortableTableRowDataComponent,
    MojSortableTableStatusComponent,
    CustomHorizontalScrollPaneComponent,
    RouterLink,
  ],
  templateUrl: './fines-reports-summary-list-table-wrapper.component.html',
  styleUrl: './fines-reports-summary-list-table-wrapper.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesReportsSummaryListTableWrapperComponent extends AbstractReportInstancesTableBaseComponent<IFinesReportsSummaryListTableData> {
  private readonly opalFinesService = inject(OpalFines);
  private readonly destroyRef = inject(DestroyRef);
  private readonly downloadInjector = inject(Injector);
  private readonly reportDownloadLink = viewChild.required<ElementRef<HTMLAnchorElement>>('reportDownloadLink');
  private readonly cancelPendingDownloads$ = new Subject<void>();

  public readonly fileTypes = input<IOpalFinesFileTypeMapping[]>([]);
  public readonly pdfFileType = computed(() => this.fileTypes().find((type) => type.code === 'PDF'));
  public readonly pendingPdfDownloads = signal<ReadonlySet<string>>(new Set());
  public readonly reportSummaryRoutingPath = `../${FINES_REPORTS_ROUTING_PATHS.children.reportSummary}`;
  public override abstractExistingSortState: IFinesReportsSummaryListTableWrapperTableSort | null =
    FINES_REPORTS_SUMMARY_LIST_TABLE_WRAPPER_TABLE_SORT_DEFAULT;
  public override itemsPerPageSignal = signal(25);

  @Input({ required: true }) set existingSortState(
    existingSortState: IFinesReportsSummaryListTableWrapperTableSort | null,
  ) {
    this.abstractExistingSortState = existingSortState;
  }

  /**
   * Returns to page one in newest-first order and clears the pagination announcement
   * when the parent refreshes results or changes report type.
   */
  public resetResults(): void {
    this.onSortChange({
      key: 'Date and time',
      sortType: FINES_REPORTS_SUMMARY_LIST_TABLE_WRAPPER_TABLE_SORT_DEFAULT['Date and time'],
    });
    this.pageChangeAnnouncement.set('');
  }

  /**
   * Cancels in-flight PDF downloads when the report type changes.
   * Each cancelled download clears its busy state so the reused table can start later downloads.
   */
  public cancelPendingDownloads(): void {
    this.cancelPendingDownloads$.next();
  }

  /** Downloads an available PDF using the mapped media type and shared binary-file handler. */
  public onDownloadPdf(instanceId: string): void {
    if (this.pendingPdfDownloads().has(instanceId)) {
      return;
    }

    const row = this.paginatedTableDataComputed().find((item) => item.instanceId === instanceId);
    const fileType = this.pdfFileType();
    if (!row?.isDownloadable || !fileType || !row.supportedFileTypes.includes(fileType.code)) {
      return;
    }

    this.pendingPdfDownloads.update((pending) => new Set([...pending, instanceId]));
    this.downloadInjector
      .get(FileService)
      .downloadFile(this.opalFinesService.getReportInstanceContent(instanceId, fileType), {
        link: this.reportDownloadLink().nativeElement,
        fallbackFilename: `report-${instanceId}.${fileType.code.toLowerCase()}`,
      })
      .pipe(
        takeUntil(this.cancelPendingDownloads$),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.pendingPdfDownloads.update((pending) => {
            const remaining = new Set(pending);
            remaining.delete(instanceId);
            return remaining;
          });
        }),
      )
      // Avoid an unhandled RxJS error when the shared interceptor rethrows a reported failure.
      .subscribe({ error: noop });
  }
}

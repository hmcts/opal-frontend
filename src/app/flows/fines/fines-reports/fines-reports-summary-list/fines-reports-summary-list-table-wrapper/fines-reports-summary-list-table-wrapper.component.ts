import { CommonModule, DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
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
import { OpalFines } from '../../../services/opal-fines-service/opal-fines.service';
import { OPAL_FINES_PATHS } from '../../../services/opal-fines-service/constants/opal-fines-paths.constant';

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
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesReportsSummaryListTableWrapperComponent extends AbstractReportInstancesTableBaseComponent<IFinesReportsSummaryListTableData> {
  private readonly opalFines = inject(OpalFines);
  private readonly document = inject(DOCUMENT);
  @Input() public reportTypeId = '';
  public readonly downloadError = signal(false);
  public readonly reportSummaryRoutingPath = `../${FINES_REPORTS_ROUTING_PATHS.children.reportSummary}`;
  public override abstractExistingSortState: IFinesReportsSummaryListTableWrapperTableSort | null =
    FINES_REPORTS_SUMMARY_LIST_TABLE_WRAPPER_TABLE_SORT_DEFAULT;
  public override itemsPerPageSignal = signal(25);

  @Input({ required: true }) set existingSortState(
    existingSortState: IFinesReportsSummaryListTableWrapperTableSort | null,
  ) {
    this.abstractExistingSortState = existingSortState;
  }

  public isCashReport(): boolean {
    return ['cash_list', 'cash_till'].includes(this.reportTypeId);
  }

  public getCsvHref(row: IFinesReportsSummaryListTableData): string {
    return `${OPAL_FINES_PATHS.reportInstances}/${encodeURIComponent(row.instanceId)}/content`;
  }

  public downloadCsv(event: Event, row: IFinesReportsSummaryListTableData): void {
    event.preventDefault();
    this.downloadError.set(false);
    this.opalFines.getReportInstanceCsv(row.instanceId).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const link = this.document.createElement('a');
        link.href = url;
        link.download = `${this.reportTypeId}-${row.instanceId}.csv`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      },
      error: () => this.downloadError.set(true),
    });
  }
}

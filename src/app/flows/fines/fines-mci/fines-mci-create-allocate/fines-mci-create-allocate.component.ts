import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, HostListener, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FINES_ROUTING_PATHS } from '@app/flows/fines/routing/constants/fines-routing-paths.constant';
import { FINES_DASHBOARD_ROUTING_PATHS } from '@app/flows/fines/constants/fines-dashboard-routing-paths.constant';
import { GovukButtonDirective } from '@hmcts/opal-frontend-common/directives/govuk-button';
import { CanDeactivateTypes } from '@hmcts/opal-frontend-common/guards/can-deactivate/types';
import { DateService } from '@hmcts/opal-frontend-common/services/date-service';
import { FINES_MCI_ROUTING_PATHS } from '../routing/constants/fines-mci-routing-paths.constant';
import { FinesMciCreateAllocateTableComponent } from './fines-mci-create-allocate-table/fines-mci-create-allocate-table.component';
import { FINES_MCI_CREATE_ALLOCATE_TABLE_SORT_DEFAULT } from './fines-mci-create-allocate-table/constants/fines-mci-create-allocate-table-sort-default.constant';
import { OpalFines } from '../../services/opal-fines-service/opal-fines.service';
import { IFinesMciCreateAllocateTableData } from './fines-mci-create-allocate-table/interfaces/fines-mci-create-allocate-table-data.interface';
import { Subject, catchError, map, of, startWith, switchMap, take } from 'rxjs';
import { FINES_REPORTS_ROUTING_PATHS } from '../../fines-reports/routing/constants/fines-reports-routing-paths.constant';
import {
  MojAlertComponent,
  MojAlertContentComponent,
  MojAlertIconComponent,
  MojAlertTextComponent,
} from '@hmcts/opal-frontend-common/components/moj/moj-alert';

type FinesMciTillsViewState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'success'; tills: IFinesMciCreateAllocateTableData[] };

@Component({
  selector: 'app-fines-mci-create-allocate',
  imports: [
    AsyncPipe,
    RouterLink,
    GovukButtonDirective,
    FinesMciCreateAllocateTableComponent,
    MojAlertComponent,
    MojAlertContentComponent,
    MojAlertIconComponent,
    MojAlertTextComponent,
  ],
  templateUrl: './fines-mci-create-allocate.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesMciCreateAllocateComponent {
  private readonly opalFinesService = inject(OpalFines);
  private readonly dateService = inject(DateService);
  private readonly table = viewChild(FinesMciCreateAllocateTableComponent);
  private readonly refreshTills$ = new Subject<void>();
  protected readonly allocationError = signal<string | null>(null);
  protected readonly allocatedCount = signal<number | null>(null);
  protected readonly allocating = signal(false);
  protected readonly cashListReportRoute = [
    '/',
    FINES_ROUTING_PATHS.root,
    FINES_REPORTS_ROUTING_PATHS.root,
    'cash_list',
    FINES_REPORTS_ROUTING_PATHS.children.summaryList,
  ];
  protected readonly createdIn = signal<string | null>(
    typeof history !== 'undefined' && typeof history.state?.tillCreatedIn === 'string'
      ? history.state.tillCreatedIn
      : null,
  );
  protected selectedTillsCount = 0;
  protected readonly financeDashboardRoute = [
    '/',
    FINES_ROUTING_PATHS.root,
    FINES_DASHBOARD_ROUTING_PATHS.root,
    FINES_DASHBOARD_ROUTING_PATHS.children.finance,
  ];
  protected readonly createTillSelectBusinessUnitRoute = [
    '/',
    FINES_ROUTING_PATHS.root,
    FINES_MCI_ROUTING_PATHS.root,
    FINES_MCI_ROUTING_PATHS.children.create,
    FINES_MCI_ROUTING_PATHS.children.till,
    FINES_MCI_ROUTING_PATHS.children.selectBusinessUnit,
  ];
  public readonly tillsState$ = this.refreshTills$.pipe(
    startWith(undefined),
    switchMap(() =>
      this.opalFinesService.getTills({ statuses: ['CREATED', 'FAILED'], auto_payments: false }).pipe(
        map(
          ({ tills }): FinesMciTillsViewState => ({
            status: 'success',
            tills: tills.map((till): IFinesMciCreateAllocateTableData => {
              const processedDate = till.date_processed ? this.dateService.getFromIso(till.date_processed) : null;
              const dateCreatedDisplay = processedDate?.isValid
                ? this.dateService.toFormat(processedDate.setLocale('en-gb'), "dd MMMM yyyy 'at' HH:mm")
                : '';

              return {
                tillId: String(till.till_id),
                businessUnitId: till.business_unit_id,
                'Till number': till.till_number,
                Payments: till.payments_count ?? null,
                Amount: Number(till.amount),
                'Business unit': till.business_unit_name,
                'Created by': till.processed_by,
                'Date created': processedDate?.isValid ? processedDate.toMillis() : null,
                dateCreatedDisplay: dateCreatedDisplay,
              };
            }),
          }),
        ),
        catchError(() => of({ status: 'error' } as const)),
        startWith({ status: 'loading' } as const),
      ),
    ),
  );
  public readonly tableSort = FINES_MCI_CREATE_ALLOCATE_TABLE_SORT_DEFAULT;

  /** Tracks selected rows so navigation can warn before losing the selection. */
  public handleSelectedTillsCountChange(selectedTillsCount: number): void {
    this.selectedTillsCount = selectedTillsCount;
    this.allocationError.set(null);
  }

  public allocateSelectedTills(): void {
    if (this.allocating()) return;

    const selected = this.table()?.getSelectedRows() ?? [];
    if (selected.length === 0) {
      this.allocationError.set('Select at least 1 till to allocate.');
      return;
    }

    this.allocationError.set(null);
    this.allocatedCount.set(null);
    this.allocating.set(true);
    this.opalFinesService
      .allocateTills({
        tills: selected.map((row) => ({ till_id: row.tillId, business_unit_id: row.businessUnitId })),
      })
      .pipe(take(1))
      .subscribe({
        next: () => {
          this.table()?.clearSelection();
          this.allocatedCount.set(selected.length);
          this.allocating.set(false);
          this.refreshTills$.next();
        },
        error: () => {
          this.allocationError.set('There was a problem allocating tills. Try again.');
          this.allocating.set(false);
        },
      });
  }

  /** Hides the confirmation and clears its history state so it stays dismissed after refresh. */
  public dismissCreatedBanner(): void {
    this.createdIn.set(null);
    if (typeof history !== 'undefined') {
      history.replaceState({ ...history.state, tillCreatedIn: null }, '');
    }
  }

  /** Prompts before leaving only when the user has selected tills. */
  public canDeactivate(): CanDeactivateTypes {
    return this.selectedTillsCount === 0;
  }

  /** Prompts before closing or refreshing when tills are selected. */
  @HostListener('window:beforeunload')
  public handleBeforeUnload(): boolean {
    return this.selectedTillsCount === 0;
  }
}

import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, input, Input, output, signal } from '@angular/core';
import { FormControl } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AbstractSortableTablePaginationComponent } from '@hmcts/opal-frontend-common/components/abstract/abstract-sortable-table-pagination';
import { CustomAccessibleMonetaryComponent } from '@hmcts/opal-frontend-common/components/custom/custom-accessible-monetary';
import { GovukCheckboxesItemComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-checkboxes';
import { MojPaginationComponent } from '@hmcts/opal-frontend-common/components/moj/moj-pagination';
import {
  MojSortableTableComponent,
  MojSortableTableHeaderComponent,
  MojSortableTableRowComponent,
  MojSortableTableRowDataComponent,
  MojSortableTableStatusComponent,
} from '@hmcts/opal-frontend-common/components/moj/moj-sortable-table';
import {
  MojMultiSelectBodyDirective,
  MojMultiSelectHeadDirective,
  MultiSelectRowIdentifier,
} from '@hmcts/opal-frontend-common/directives/moj-multi-select';
import { DateFormatPipe } from '@hmcts/opal-frontend-common/pipes/date-format';
import { IOpalFinesAccountDefendantDetailsImposition } from '@services/fines/opal-fines-service/interfaces/opal-fines-account-defendant-details-imposition.interface';
import { FinesNotProvidedComponent } from '../../../../components/fines-not-provided/fines-not-provided.component';
import { syncMultiSelectControls } from '../../../../utils/sync-multi-select-controls.utils';
import { getOutstandingImpositionBalance } from '../../utils/get-outstanding-imposition-balance.util';
import { mapImpositionCreditor } from '../../../fines-acc-defendant-details/utils/fines-acc-imposition-creditor.utils';

@Component({
  selector: 'app-fines-acc-write-off-impositions-table',
  imports: [
    CustomAccessibleMonetaryComponent,
    DateFormatPipe,
    FinesNotProvidedComponent,
    GovukCheckboxesItemComponent,
    MojMultiSelectBodyDirective,
    MojMultiSelectHeadDirective,
    MojPaginationComponent,
    MojSortableTableComponent,
    MojSortableTableHeaderComponent,
    MojSortableTableRowComponent,
    MojSortableTableRowDataComponent,
    MojSortableTableStatusComponent,
    NgTemplateOutlet,
    RouterLink,
  ],
  templateUrl: './fines-acc-write-off-impositions-table.component.html',
  styleUrl: './fines-acc-write-off-impositions-table.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesAccWriteOffImpositionsTableComponent extends AbstractSortableTablePaginationComponent {
  private readonly eligibleRows = signal<IOpalFinesAccountDefendantDetailsImposition[]>([]);
  private readonly selectedIdSet = computed(() => new Set(this.selectedIds()));

  protected readonly columns = [
    'Imposition ID',
    'Imposition',
    'Creditor',
    'Imposed',
    'Paid/Written off',
    'Balance',
    'Date imposed',
    'Offence',
  ] as const;
  protected readonly rowControls = new Map<number, FormControl<boolean>>();
  protected readonly selectAllControl = new FormControl(false, { nonNullable: true });
  protected readonly totalRows = computed(() => this.eligibleRows().length);
  protected readonly pageRows = computed(() => this.paginatedTableDataComputed() as ReturnType<typeof mapTableRows>);
  public override itemsPerPageSignal = signal(25);
  public readonly selectedIds = input.required<readonly number[]>();
  public readonly toggleAll = output<boolean>();
  public readonly rowSelectionChange = output<{ rowId: MultiSelectRowIdentifier; checked: boolean }>();

  @Input({ required: true }) public set rows(rows: readonly IOpalFinesAccountDefendantDetailsImposition[]) {
    this.eligibleRows.set([...rows]);
    this.setTableData(mapTableRows(rows));
    this.onApplyFilters();
  }

  constructor() {
    super();
    effect(() => {
      const rows = this.eligibleRows();
      const ids = this.selectedIdSet();
      syncMultiSelectControls(
        rows,
        this.rowControls,
        ids,
        getImpositionId,
        this.selectAllControl,
        () => rows.length > 0 && rows.every(({ imposition_id }) => ids.has(imposition_id)),
      );
    });
  }

  protected checkboxId(id: number): string {
    return `write-off-imposition-${id}`;
  }

  public firstVisibleCheckboxId(): string | undefined {
    const row = this.pageRows()[0];
    return row && this.checkboxId(row['Imposition ID']);
  }
}

function getImpositionId({ imposition_id }: IOpalFinesAccountDefendantDetailsImposition): number {
  return imposition_id;
}

function mapTableRow(row: IOpalFinesAccountDefendantDetailsImposition) {
  const creditor = mapImpositionCreditor(row);
  return {
    'Imposition ID': row.imposition_id,
    impositionCode: row.imposition.result_id ?? '',
    creditorDisplay: creditor.display,
    Imposed: Math.abs(row.imposed_amount),
    'Paid/Written off': row.paid_amount,
    Balance: getOutstandingImpositionBalance(row),
    'Date imposed': row.date_imposed,
    offenceTitle: row.offence.offence_title,
    creditorLink: creditor.routerLink,
    creditorKind: creditor.kind,
  };
}

/** Sort text in display order using numeric ranks supported by the shared sortable table. */
function mapTableRows(impositions: readonly IOpalFinesAccountDefendantDetailsImposition[]) {
  const rows = impositions.map(mapTableRow);
  const codeOrder = rankSortValues(
    rows.map(({ impositionCode }) => impositionCode),
    true,
  );
  const creditorOrder = rankSortValues(rows.map(({ creditorDisplay }) => creditorDisplay));
  const offenceOrder = rankSortValues(rows.map(({ offenceTitle }) => offenceTitle));

  return rows.map((row) => ({
    ...row,
    Imposition: codeOrder.get(row.impositionCode) ?? null,
    Creditor: creditorOrder.get(row.creditorDisplay) ?? null,
    Offence: offenceOrder.get(row.offenceTitle) ?? null,
  }));
}

function rankSortValues(values: string[], numeric = false): ReadonlyMap<string, number> {
  const collator = new Intl.Collator('en-GB', { numeric, sensitivity: 'base' });
  const distinctValues = [...new Set(values.filter(Boolean))];
  return new Map(distinctValues.sort(collator.compare).map((value, index) => [value, index]));
}

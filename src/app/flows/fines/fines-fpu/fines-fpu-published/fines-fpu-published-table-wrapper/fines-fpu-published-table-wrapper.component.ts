import { ChangeDetectionStrategy, Component, computed, input, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AbstractSortableTableComponent } from '@hmcts/opal-frontend-common/components/abstract/abstract-sortable-table';
import { CustomAccessibleMonetaryComponent } from '@hmcts/opal-frontend-common/components/custom/custom-accessible-monetary';
import { CustomHorizontalScrollPaneComponent } from '@hmcts/opal-frontend-common/components/custom/custom-horizontal-scroll-pane';
import {
  MojSortableTableComponent,
  MojSortableTableHeaderComponent,
  MojSortableTableRowComponent,
  MojSortableTableRowDataComponent,
  MojSortableTableStatusComponent,
} from '@hmcts/opal-frontend-common/components/moj/moj-sortable-table';
import { DateFormatPipe } from '@hmcts/opal-frontend-common/pipes/date-format';
import { FINES_DEFAULT_VALUES } from '../../../constants/fines-default-values.constant';
import { IFinesFpuPublishedAccount } from '../../interfaces/fines-fpu-published-account.interface';

@Component({
  selector: 'app-fines-fpu-published-table-wrapper',
  imports: [
    CustomAccessibleMonetaryComponent,
    CustomHorizontalScrollPaneComponent,
    DateFormatPipe,
    MojSortableTableComponent,
    MojSortableTableHeaderComponent,
    MojSortableTableRowComponent,
    MojSortableTableRowDataComponent,
    MojSortableTableStatusComponent,
    RouterLink,
  ],
  templateUrl: './fines-fpu-published-table-wrapper.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesFpuPublishedTableWrapperComponent extends AbstractSortableTableComponent {
  protected readonly defaultValues = FINES_DEFAULT_VALUES;
  protected readonly columns = [
    { title: 'Account', id: 'account-number' },
    { title: 'Name', id: 'name' },
    { title: 'Ticket number', id: 'ticket-number' },
    { title: 'Defendant', id: 'defendant' },
    { title: 'Date of birth', id: 'date-of-birth' },
    { title: 'Address line 1', id: 'address-line-1' },
    { title: 'Business unit', id: 'business-unit' },
    { title: 'Imposed', id: 'imposed' },
  ] as const;
  protected readonly sortedRows = computed(() => this.sortedTableDataSignal() as IFinesFpuPublishedAccount[]);
  public readonly canViewAccounts = input.required<boolean>();

  @Input({ required: true }) public set publishedAccounts(accounts: IFinesFpuPublishedAccount[]) {
    this.setTableData(accounts);
    this.onApplyFilters();
  }
}

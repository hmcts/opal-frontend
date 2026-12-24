import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  Input,
  input,
  output,
  Renderer2,
  signal,
  ViewChild,
} from '@angular/core';
import { ActivatedRoute, Router, RouterLink, UrlTree } from '@angular/router';
import { AbstractSortableTablePaginationComponent } from '@hmcts/opal-frontend-common/components/abstract/abstract-sortable-table-pagination';
import { CustomHorizontalScrollPaneComponent } from '@hmcts/opal-frontend-common/components/custom/custom-horizontal-scroll-pane';
import { GovukButtonDirective } from '@hmcts/opal-frontend-common/directives/govuk-button';
import { MojButtonMenuComponent } from '@hmcts/opal-frontend-common/components/moj/moj-button-menu';
import { MojPaginationComponent } from '@hmcts/opal-frontend-common/components/moj/moj-pagination';
import {
  MojSortableTableComponent,
  MojSortableTableHeaderComponent,
  MojSortableTableRowComponent,
  MojSortableTableRowDataComponent,
  MojSortableTableStatusComponent,
} from '@hmcts/opal-frontend-common/components/moj/moj-sortable-table';
import { DateFormatPipe } from '@hmcts/opal-frontend-common/pipes/date-format';
import { IOpalFinesAccountDefendantDetailsImposition } from '@services/fines/opal-fines-service/interfaces/opal-fines-account-defendant-details-imposition.interface';
import { IOpalFinesAccountDefendantDetailsImpositionsTabRefData } from '@services/fines/opal-fines-service/interfaces/opal-fines-account-defendant-details-impositions-tab-ref-data.interface';
import { CustomAccessibleMonetaryComponent } from '@hmcts/opal-frontend-common/components/custom/custom-accessible-monetary';
import { FINES_ACC_SUMMARY_TABS_CONTENT_STYLES } from '../../constants/fines-acc-summary-tabs-content-styles.constant';
import { FinesNotProvidedComponent } from '../../../components/fines-not-provided/fines-not-provided.component';
import { FINES_ACC_WRITE_OFF_ROUTING_PATHS } from '../../routing/constants/fines-acc-write-off-routing-paths.constant';
import { FinesAccountStore } from '../../stores/fines-acc.store';
import { TFinesAccWriteOffEntryDecision } from '../../fines-acc-write-off/types/fines-acc-write-off-entry-decision.type';
import { IFinesAccSummaryTabsContentStyles } from '../interfaces/fines-acc-summary-tabs-content-styles.interface';
import { IAccountEnquiryImpositionTabTableRow } from '../interfaces/account-enquiry-imposition-tab-table-row.interface';
import { mapImpositionCreditor } from '../utils/fines-acc-imposition-creditor.utils';

@Component({
  selector: 'app-fines-acc-defendant-details-impositions-tab',
  imports: [
    CustomHorizontalScrollPaneComponent,
    DateFormatPipe,
    FinesNotProvidedComponent,
    GovukButtonDirective,
    MojButtonMenuComponent,
    MojPaginationComponent,
    MojSortableTableComponent,
    MojSortableTableHeaderComponent,
    MojSortableTableRowComponent,
    MojSortableTableRowDataComponent,
    MojSortableTableStatusComponent,
    NgTemplateOutlet,
    RouterLink,
    CustomAccessibleMonetaryComponent,
  ],
  templateUrl: './fines-acc-defendant-details-impositions-tab.component.html',
  // Align the wider dropdown with the end of the Actions button so it opens into the page.
  styles: [':host ::ng-deep #impositions-actions-menu { inset-inline-end: 0; }'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesAccDefendantDetailsImpositionsTabComponent extends AbstractSortableTablePaginationComponent {
  private readonly renderer = inject(Renderer2);
  private readonly router = inject(Router);
  private readonly activatedRoute = inject(ActivatedRoute);
  private readonly accountStore = inject(FinesAccountStore);
  private readonly writeOffAction = {
    key: 'write-off',
    label: 'Write off',
    select: () => this.openWriteOff(),
  };

  protected readonly DATE_INPUT_FORMAT = 'yyyy-MM-dd';
  protected readonly DATE_OUTPUT_FORMAT = 'dd MMM yyyy';
  protected readonly zeroBalanceRowClass = 'govuk-light-grey-background-colour';
  protected readonly availableActions = computed(() => {
    const otherActions = this.actions().map(({ label, destination }) => ({
      key: destination.toString(),
      label,
      select: () => this.actionSelected.emit(destination),
    }));
    return this.writeOffDecision()() === 'unavailable' ? otherActions : [this.writeOffAction, ...otherActions];
  });

  @ViewChild('actionsMenu', { read: ElementRef })
  protected set actionsMenuHost(menuHost: ElementRef<HTMLElement> | undefined) {
    const toggle = menuHost?.nativeElement.querySelector('button[aria-controls]');
    if (toggle) {
      // The shared toggle advertises an ARIA menu. This disclosure uses native buttons and Tab.
      this.renderer.removeAttribute(toggle, 'aria-haspopup');
    }
  }

  @Input({ required: true }) public set tabData(tabData: IOpalFinesAccountDefendantDetailsImpositionsTabRefData) {
    this.setTableData(tabData.impositions.map((imposition) => this.mapImpositionToTableRow(imposition)));
    this.onApplyFilters();
  }

  @Input() style: IFinesAccSummaryTabsContentStyles = FINES_ACC_SUMMARY_TABS_CONTENT_STYLES;

  public readonly writeOffDecision = input<() => TFinesAccWriteOffEntryDecision>(() => 'unavailable');
  public readonly actions = input<ReadonlyArray<{ label: string; destination: UrlTree }>>([]);
  public readonly actionSelected = output<UrlTree>();

  public override paginatedTableDataComputed = computed(() => {
    const data = this.sortedTableDataSignal() as IAccountEnquiryImpositionTabTableRow[];
    return data.slice(this.startIndexComputed() - 1, this.endIndexComputed());
  });
  public override itemsPerPageSignal = signal(25);

  /**
   * Maps an imposition from the API response into the table row shape used by the sortable table.
   *
   * @param apiImposition - The API imposition data to display in the table.
   * @returns The imposition formatted as an account enquiry imposition table row.
   */
  private mapImpositionToTableRow(
    apiImposition: IOpalFinesAccountDefendantDetailsImposition,
  ): IAccountEnquiryImpositionTabTableRow {
    const roundedBalance = Number(apiImposition.balance.toFixed(2));
    const hasZeroBalance = roundedBalance === 0;
    const creditor = mapImpositionCreditor(apiImposition);

    return {
      'Date added': apiImposition.date_added,
      Imposition: apiImposition.imposition.result_id,
      Creditor: creditor.display,
      Imposed: apiImposition.imposed_amount,
      'Paid/Written off': apiImposition.paid_amount,
      Balance: roundedBalance,
      'Date imposed': apiImposition.date_imposed,
      Offence: apiImposition.offence.offence_title,
      'Imposed by': apiImposition.imposed_by?.court_name ?? null,
      'Imposition ID': apiImposition.imposition_id,
      'Creditor account id': apiImposition.creditor.creditor_account_id,
      creditorDetailsRouterLink: creditor.routerLink,
      hasZeroBalance,
      rowClasses: hasZeroBalance ? this.zeroBalanceRowClass : '',
    };
  }

  /**
   * Rechecks the decision at activation because availability can change after the action renders.
   * Opens the form or Access denied when the action is still available.
   */
  private openWriteOff(): void {
    const decision = this.writeOffDecision()();
    if (decision === 'unavailable') return;

    const { root, selectType, denied } = FINES_ACC_WRITE_OFF_ROUTING_PATHS;
    if (decision === 'allowed') {
      this.accountStore.clearWriteOff();
    }
    const destination = decision === 'allowed' ? selectType : denied;
    void this.router.navigate([`../${root}/${destination}`], { relativeTo: this.activatedRoute });
  }

  protected closeActionsMenuOnFocusOut(
    nextFocusedElement: EventTarget | null,
    menu: MojButtonMenuComponent,
    actionGroup: HTMLElement,
  ): void {
    // A pointer click can blur the toggle without moving focus before the menu item receives the click.
    if (menu.isExpanded && nextFocusedElement instanceof Node && !actionGroup.contains(nextFocusedElement)) {
      menu.toggleButtonMenu();
    }
  }
}

import { OPAL_FINES_CREDITOR_ACCOUNT_TYPES } from '@services/fines/opal-fines-service/constants/opal-fines-creditor-account-types.constant';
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
import { FINES_ROUTING_PATHS } from '@routing/fines/constants/fines-routing-paths.constant';
import { CustomAccessibleMonetaryComponent } from '@hmcts/opal-frontend-common/components/custom/custom-accessible-monetary';
import { FINES_ACC_SUMMARY_TABS_CONTENT_STYLES } from '../../constants/fines-acc-summary-tabs-content-styles.constant';
import { FinesNotProvidedComponent } from '../../../components/fines-not-provided/fines-not-provided.component';
import { FINES_ACC_ROUTING_PATHS } from '../../routing/constants/fines-acc-routing-paths.constant';
import { FINES_ACC_WRITE_OFF_ROUTING_PATHS } from '../../routing/constants/fines-acc-write-off-routing-paths.constant';
import { FinesAccountStore } from '../../stores/fines-acc.store';
import { TFinesAccWriteOffEntryDecision } from '../../fines-acc-write-off/types/fines-acc-write-off-entry-decision.type';
import { FINES_ACC_MINOR_CREDITOR_ROUTING_PATHS } from '../../routing/constants/fines-acc-minor-creditor-routing-paths.constant';
import { FINES_ACC_MAJOR_CREDITOR_ROUTING_PATHS } from '../../routing/constants/fines-acc-major-creditor-routing-paths.constant';
import { IFinesAccSummaryTabsContentStyles } from '../interfaces/fines-acc-summary-tabs-content-styles.interface';
import { IAccountEnquiryImpositionTabTableRow } from '../interfaces/account-enquiry-imposition-tab-table-row.interface';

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
   * Gets the static route prefix for minor creditor details links.
   */
  private get minorCreditorDetailsRouterLinkPrefix(): string {
    return `/${FINES_ROUTING_PATHS.root}/${FINES_ACC_ROUTING_PATHS.root}/${FINES_ACC_MINOR_CREDITOR_ROUTING_PATHS.root}`;
  }

  /**
   * Gets the minor creditor details route segment.
   */
  private get minorCreditorDetailsRouterLinkSuffix(): string {
    return FINES_ACC_MINOR_CREDITOR_ROUTING_PATHS.children.details;
  }

  /**
   * Gets the static route prefix for major creditor details links.
   */
  private get majorCreditorDetailsRouterLinkPrefix(): string {
    return `/${FINES_ROUTING_PATHS.root}/${FINES_ACC_ROUTING_PATHS.root}/${FINES_ACC_MAJOR_CREDITOR_ROUTING_PATHS.root}`;
  }

  /**
   * Gets the major creditor details route segment.
   */
  private get majorCreditorDetailsRouterLinkSuffix(): string {
    return FINES_ACC_MAJOR_CREDITOR_ROUTING_PATHS.children.details;
  }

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
    const creditorAccountId = apiImposition.creditor.creditor_account_id;
    const creditor = apiImposition.creditor;
    const accountType = creditor.creditor_account_type_reference.creditor_account_type;
    // Major creditors supply their name directly; Central Fund supplies a company name.
    let creditorName = creditor.major_creditor_name ?? creditor.company_name?.organisation_name;

    if (creditor.minor_creditor_organisation_flag === true) {
      // Minor creditor organisations use the company name.
      creditorName = creditor.company_name?.organisation_name;
    } else if (creditor.minor_creditor_organisation_flag === false) {
      // Minor creditor individuals use their forenames, when supplied, and surname.
      const individual = creditor.individual_name;
      creditorName = individual ? [individual.forenames, individual.surname].filter(Boolean).join(' ') : undefined;
    }

    // Treat blank names as missing, then fall back to the account-type display name and creditor account ID.
    const creditorDisplay =
      creditorName?.trim() ||
      creditor.creditor_account_type_reference.creditor_account_display_name ||
      creditorAccountId.toString();
    let creditorDetailsRouterLink: string | null = null;

    if (accountType === OPAL_FINES_CREDITOR_ACCOUNT_TYPES.minor) {
      creditorDetailsRouterLink = `${this.minorCreditorDetailsRouterLinkPrefix}/${creditorAccountId}/${this.minorCreditorDetailsRouterLinkSuffix}`;
    } else if (accountType === OPAL_FINES_CREDITOR_ACCOUNT_TYPES.major) {
      creditorDetailsRouterLink = `${this.majorCreditorDetailsRouterLinkPrefix}/${creditorAccountId}/${this.majorCreditorDetailsRouterLinkSuffix}`;
    }

    return {
      'Date added': apiImposition.date_added,
      Imposition: apiImposition.imposition.result_id,
      Creditor: creditorDisplay,
      Imposed: apiImposition.imposed_amount,
      'Paid/Written off': apiImposition.paid_amount,
      Balance: roundedBalance,
      'Date imposed': apiImposition.date_imposed,
      Offence: apiImposition.offence.offence_title,
      'Imposed by': apiImposition.imposed_by?.court_name ?? null,
      'Imposition ID': apiImposition.imposition_id,
      'Creditor account id': creditorAccountId,
      creditorDetailsRouterLink,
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
      this.accountStore.setWriteOffType(null);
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

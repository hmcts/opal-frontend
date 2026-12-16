import { FINES_SUSPENSE_ITEM_ACTIONS } from '../../constants/fines-suspense-item-actions.constant';
import { TFinesSuspenseItemAction } from '../../types/fines-suspense-item-action.type';
import { CustomPageHeaderComponent } from '@hmcts/opal-frontend-common/components/custom/custom-page-header';
import { GovukButtonComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-button';
import { MojButtonMenuComponent } from '@hmcts/opal-frontend-common/components/moj/moj-button-menu';
import { FinesAccountHistoryTableComponent } from '../../../fines-acc/fines-account-history-table/fines-account-history-table.component';
import { IFinesAccountHistoryTableRow } from '../../../fines-acc/fines-account-history-table/interfaces/fines-account-history-table-row.interface';
import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { GovukHeadingWithCaptionComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-heading-with-caption';
import { CustomAccountInformationComponent } from '@hmcts/opal-frontend-common/components/custom/custom-account-information';
import { CustomAccountInformationItemComponent } from '@hmcts/opal-frontend-common/components/custom/custom-account-information/custom-account-information-item';
import { CustomAccountInformationItemLabelComponent } from '@hmcts/opal-frontend-common/components/custom/custom-account-information/custom-account-information-item/custom-account-information-item-label';
import { CustomAccountInformationItemValueComponent } from '@hmcts/opal-frontend-common/components/custom/custom-account-information/custom-account-information-item/custom-account-information-item-value';
import { CustomSummaryMetricBarComponent } from '@hmcts/opal-frontend-common/components/custom/custom-summary-metric-bar';
import { CustomSummaryMetricBarItemComponent } from '@hmcts/opal-frontend-common/components/custom/custom-summary-metric-bar/custom-summary-metric-bar-item';
import { CustomSummaryMetricBarItemLabelComponent } from '@hmcts/opal-frontend-common/components/custom/custom-summary-metric-bar/custom-summary-metric-bar-item/custom-summary-metric-bar-item-label';
import { CustomSummaryMetricBarItemValueComponent } from '@hmcts/opal-frontend-common/components/custom/custom-summary-metric-bar/custom-summary-metric-bar-item/custom-summary-metric-bar-item-value';
import { CustomAccessibleMonetaryComponent } from '@hmcts/opal-frontend-common/components/custom/custom-accessible-monetary';
import { IOpalFinesSuspenseItemSummary } from '@services/fines/opal-fines-service/interfaces/opal-fines-suspense-item-summary.interface';
import { FinesNotProvidedComponent } from '../../../components/fines-not-provided/fines-not-provided.component';

@Component({
  selector: 'app-fines-suspense-item-results-found',
  imports: [
    CustomPageHeaderComponent,
    GovukButtonComponent,
    MojButtonMenuComponent,
    DatePipe,
    FinesAccountHistoryTableComponent,
    GovukHeadingWithCaptionComponent,
    CustomAccountInformationComponent,
    CustomAccountInformationItemComponent,
    CustomAccountInformationItemLabelComponent,
    CustomAccountInformationItemValueComponent,
    CustomSummaryMetricBarComponent,
    CustomSummaryMetricBarItemComponent,
    CustomSummaryMetricBarItemLabelComponent,
    CustomSummaryMetricBarItemValueComponent,
    CustomAccessibleMonetaryComponent,
    FinesNotProvidedComponent,
  ],
  templateUrl: './fines-suspense-item-results-found.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesSuspenseItemResultsFoundComponent {
  public readonly canManage = input(false);
  public readonly actionSelected = output<TFinesSuspenseItemAction>();
  public readonly actions = FINES_SUSPENSE_ITEM_ACTIONS;
  public readonly summary = input.required<IOpalFinesSuspenseItemSummary>();
  // History integration supplies the oldest transaction's already formatted description.
  public readonly creatingTransactionDetails = input<string | null>(null);
  public readonly historyRows = input<IFinesAccountHistoryTableRow[]>([]);

  public readonly businessUnitName = computed(() => this.summary().business_unit_details.business_unit_name);
  public readonly itemReference = computed(() => this.summary().suspense_item_number);
  public readonly createdDate = computed(() => this.summary().created_date);
  public readonly itemType = computed(() => {
    const type = this.summary().suspense_item_type;
    return `${type.item_type_display_name} (${type.item_type})`;
  });
  public readonly balance = computed(() => this.summary().balance);
}

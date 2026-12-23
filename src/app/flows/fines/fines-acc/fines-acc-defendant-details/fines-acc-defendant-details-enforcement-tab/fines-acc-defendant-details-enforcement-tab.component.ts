import {
  getWelshResponseBaseName,
  isWelshEnforcementParameter,
  labelWelshEnforcementParameter,
} from '../../fines-acc-enf-action-add/utils/fines-acc-enf-action-welsh-parameter.utils';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { ChangeDetectionStrategy, Component, computed, inject, Input } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { IFinesAccSummaryTabsContentStyles } from '../interfaces/fines-acc-summary-tabs-content-styles.interface';
import { FINES_ACC_SUMMARY_TABS_CONTENT_STYLES } from '../../constants/fines-acc-summary-tabs-content-styles.constant';
import { GovukSummaryCardListComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-summary-card-list';
import { IOpalFinesAccountDefendantDetailsEnforcementTabRefData } from '@services/fines/opal-fines-service/interfaces/opal-fines-account-defendant-details-enforcement-tab-ref-data.interface';
import {
  GovukSummaryListComponent,
  GovukSummaryListRowComponent,
} from '@hmcts/opal-frontend-common/components/govuk/govuk-summary-list';
import { MojBadgeComponent } from '@hmcts/opal-frontend-common/components/moj/moj-badge';
import { FinesNotProvidedComponent } from '../../../components/fines-not-provided/fines-not-provided.component';
import { DatePipe, TitleCasePipe } from '@angular/common';
import { GovukTagComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-tag';
import { GovukDetailsComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-details';
import { FINES_ACC_ENF_ACTION_DENIED_TYPES } from '../../fines-acc-enf-action-denied/constants/fines-acc-enf-action-denied-types.constant';
import { TFinesAccEnfActionDeniedType } from '../../fines-acc-enf-action-denied/types/fines-acc-enf-action-denied-type.type';
import { FINES_ACC_DEFENDANT_ROUTING_PATHS } from '../../routing/constants/fines-acc-defendant-routing-paths.constant';
import { FINES_ACC_ENF_ACTION_ROUTING_PATHS } from '../../fines-acc-enf-action-select/constants/fines-acc-enf-action-select-routing-paths.constant';
import { FINES_ACC_ENF_OVERRIDE_ADD_CHANGE_ROUTING_PATHS } from '../../fines-acc-enf-override-add-change/constants/fines-acc-enf-override-add-change-routing-paths.constant';
import { FINES_ACC_ENF_COURT_CHANGE_ROUTING_PATHS } from '../../fines-acc-enf-court-change/constants/fines-acc-enf-court-change-routing-paths.constant';
import { getNextPermittedActionIds } from '../../fines-acc-enf-action-select/utils/fines-acc-enf-action-next-permitted-actions.utils';
import { FINES_ACC_RESTRICTED_ACCOUNT_STATUS_CODES } from '../../constants/fines-acc-restricted-account-status-codes.constant';

const FINES_ACC_HMRC_CHECK_RESTRICTED_ACCOUNT_STATUS_CODES = new Set(
  FINES_ACC_RESTRICTED_ACCOUNT_STATUS_CODES.filter((accountStatusCode) => accountStatusCode !== 'TS'),
);

@Component({
  selector: 'app-fines-acc-defendant-details-enforcement-tab',
  imports: [
    RouterLink,
    GovukSummaryCardListComponent,
    GovukSummaryListComponent,
    GovukSummaryListRowComponent,
    MojBadgeComponent,
    FinesNotProvidedComponent,
    DatePipe,
    GovukTagComponent,
    GovukDetailsComponent,
  ],
  templateUrl: './fines-acc-defendant-details-enforcement-tab.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesAccDefendantDetailsEnforcementTab {
  private readonly globalStore = inject(GlobalStore);
  private readonly router = inject(Router);
  private readonly titleCase = new TitleCasePipe();
  private readonly activatedRoute = inject(ActivatedRoute);

  protected readonly showParameterPrompts = computed(
    () => (this.globalStore.featureFlags() as Record<string, unknown>)['release-1b-1-1'] === true,
  );

  @Input({ required: true }) tabData!: IOpalFinesAccountDefendantDetailsEnforcementTabRefData;
  @Input() parameterLabels: ReadonlyMap<string, string> = new Map();
  @Input() style: IFinesAccSummaryTabsContentStyles = FINES_ACC_SUMMARY_TABS_CONTENT_STYLES;
  @Input() isCompanyAccount: boolean = false;
  @Input() hasAccountMaintenancePermission: boolean = false;
  @Input() hasEnterEnforcementPermission: boolean = false;
  @Input({ required: true }) accountStatusCode!: string;
  @Input({ required: true }) accountBalance!: number;

  /**
   * Checks whether the account status restricts enforcement actions.
   */
  public get hasRestrictedAccountStatus(): boolean {
    return FINES_ACC_RESTRICTED_ACCOUNT_STATUS_CODES.includes(this.accountStatusCode);
  }

  /**
   * Checks whether the account status restricts HMRC check requests.
   */
  public get hasHmrcCheckRestrictedAccountStatus(): boolean {
    return FINES_ACC_HMRC_CHECK_RESTRICTED_ACCOUNT_STATUS_CODES.has(this.accountStatusCode);
  }

  /**
   * Checks whether the account balance is zero.
   */
  public get hasZeroAccountBalance(): boolean {
    return this.accountBalance === 0;
  }

  /**
   * Determines whether the add enforcement action link can be displayed.
   */
  public get canDisplayAddEnforcementAction(): boolean {
    return this.hasEnterEnforcementPermission && !this.hasRestrictedAccountStatus && !this.hasZeroAccountBalance;
  }

  /**
   * Determines whether the add enforcement override link can be displayed.
   */
  public get canDisplayAddEnforcementOverride(): boolean {
    return (
      this.hasAccountMaintenancePermission &&
      !this.hasRestrictedAccountStatus &&
      !this.tabData.enforcement_override?.enforcement_override_result?.enforcement_override_result_id
    );
  }

  /**
   * Determines whether the request HMRC check link can be displayed.
   */
  public get canDisplayRequestHmrcCheck(): boolean {
    return (
      (this.hasAccountMaintenancePermission || this.hasEnterEnforcementPermission) &&
      !this.hasHmrcCheckRestrictedAccountStatus &&
      !this.hasZeroAccountBalance
    );
  }

  /**
   * Determines whether the actions column can be displayed.
   */
  public get canDisplayActionsColumn(): boolean {
    return (
      this.canDisplayAddEnforcementAction || this.canDisplayAddEnforcementOverride || this.canDisplayRequestHmrcCheck
    );
  }

  /**
   * Determines whether account maintenance actions can be displayed.
   */
  public get canDisplayAccountMaintenanceAction(): boolean {
    return this.hasAccountMaintenancePermission && !this.hasRestrictedAccountStatus;
  }

  /**
   * Determines whether the remove enforcement hold action can be displayed.
   */
  public get canDisplayRemoveEnforcementHold(): boolean {
    return (
      this.tabData.last_enforcement_action?.enforcement_action.result_id === 'NOENF' &&
      this.hasEnterEnforcementPermission &&
      !this.hasRestrictedAccountStatus
    );
  }

  /**
   * Computes the denied reason for adding an enforcement action.
   */
  private getAddEnforcementActionDeniedType(): TFinesAccEnfActionDeniedType | null {
    const lastEnforcementActionId = this.tabData.last_enforcement_action?.enforcement_action.result_id ?? null;
    const nextPermittedActions = getNextPermittedActionIds(this.tabData.next_enforcement_action_data) as string[];

    if (!this.hasEnterEnforcementPermission) {
      return FINES_ACC_ENF_ACTION_DENIED_TYPES.permission;
    }

    if (lastEnforcementActionId === 'NOENF') {
      return FINES_ACC_ENF_ACTION_DENIED_TYPES.enforcementHold;
    }

    if (this.tabData.last_enforcement_action && nextPermittedActions.length === 0) {
      return FINES_ACC_ENF_ACTION_DENIED_TYPES.noNextActions;
    }

    return null;
  }

  /**
   * Gets the add enforcement action route for the current account state.
   */
  public get addEnforcementActionRoute(): string {
    const deniedType = this.getAddEnforcementActionDeniedType();
    const actionRoot = `${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.enforcement}/${FINES_ACC_ENF_ACTION_ROUTING_PATHS.root}`;

    return deniedType === null
      ? `../${actionRoot}/${FINES_ACC_ENF_ACTION_ROUTING_PATHS.children.select}`
      : `../${actionRoot}/${FINES_ACC_ENF_ACTION_ROUTING_PATHS.children.denied}/${deniedType}`;
  }

  /** Displays backend prompts for Welsh responses and recognises historic Welsh suffixes. */
  public getParameterLabel(name: string): string {
    const baseName = getWelshResponseBaseName(name);
    if (baseName) {
      const welshPrompt = this.parameterLabels.get(name);
      if (welshPrompt && isWelshEnforcementParameter(name)) return welshPrompt;

      const prompt =
        this.parameterLabels.get(baseName) ??
        this.titleCase.transform(baseName.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replaceAll('_', ' '));
      return labelWelshEnforcementParameter(prompt);
    }

    const englishPrompt = this.showParameterPrompts() ? this.parameterLabels.get(name) : undefined;
    return englishPrompt ?? this.titleCase.transform(name);
  }

  /**
   * Gets the route for adding an enforcement override.
   */
  public addEnforcementOverrideLink(): string {
    return `../${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.enforcement}/${FINES_ACC_ENF_OVERRIDE_ADD_CHANGE_ROUTING_PATHS.root}/${FINES_ACC_ENF_OVERRIDE_ADD_CHANGE_ROUTING_PATHS.children.add}`;
  }

  /**
   * Gets the route for changing an enforcement override.
   */
  public changeEnforcementOverrideLink(): string {
    return `../${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.enforcement}/${FINES_ACC_ENF_OVERRIDE_ADD_CHANGE_ROUTING_PATHS.root}/${FINES_ACC_ENF_OVERRIDE_ADD_CHANGE_ROUTING_PATHS.children.change}`;
  }

  /**
   * Gets the route for removing an enforcement override.
   */
  public removeEnforcementOverrideLink(): string {
    return `../${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.enforcement}/${FINES_ACC_ENF_OVERRIDE_ADD_CHANGE_ROUTING_PATHS.root}/${FINES_ACC_ENF_OVERRIDE_ADD_CHANGE_ROUTING_PATHS.children.remove}`;
  }

  /**
   * Gets the route for changing the enforcement court.
   */
  public changeEnforcementCourtLink(): string {
    return `../${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.enforcement}/${FINES_ACC_ENF_COURT_CHANGE_ROUTING_PATHS.root}/${FINES_ACC_ENF_COURT_CHANGE_ROUTING_PATHS.children.change}`;
  }

  /**
   * Gets the route for changing the collection order.
   */
  public changeCollectionOrderLink(): string {
    return `../${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.enforcement}/collection-order/change`;
  }

  /**
   * Gets the route for removing an enforcement hold.
   */
  public removeEnforcementHoldLink(): string {
    return `../${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.enforcement}/${FINES_ACC_ENF_ACTION_ROUTING_PATHS.root}/${FINES_ACC_ENF_ACTION_ROUTING_PATHS.children.remove}`;
  }

  /**
   * Navigates to the change enforcement override page.
   */
  public handleChangeEnforcementOverride(): void {
    this.router.navigate([this.changeEnforcementOverrideLink()], {
      relativeTo: this.activatedRoute,
    });
  }

  /**
   * Navigates to the change enforcement court page.
   */
  public handleChangeEnforcementCourt(): void {
    this.router.navigate([this.changeEnforcementCourtLink()], {
      relativeTo: this.activatedRoute,
    });
  }

  /**
   * Navigates to the remove enforcement hold page.
   */
  public handleRemoveEnforcementHold(): void {
    this.router.navigate([this.removeEnforcementHoldLink()], {
      relativeTo: this.activatedRoute,
    });
  }

  /**
   * Navigates to the change collection order page.
   */
  public handleChangeCollectionOrder(): void {
    this.router.navigate([this.changeCollectionOrderLink()], {
      relativeTo: this.activatedRoute,
      state: {
        currentCollectionOrderFlag: this.tabData.enforcement_overview.collection_order?.collection_order_flag ?? false,
      },
    });
  }
}

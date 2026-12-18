import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AbstractFormParentBaseComponent } from '@hmcts/opal-frontend-common/components/abstract/abstract-form-parent-base';
import { GovukCancelLinkComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-cancel-link';
import { GovukHeadingWithCaptionComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-heading-with-caption';
import { FINES_ACC_WRITE_OFF_ROUTING_PATHS } from '../../routing/constants/fines-acc-write-off-routing-paths.constant';
import { FinesAccountStore } from '../../stores/fines-acc.store';
import { getDefendantAccountRoute, getWriteOffImpositionsUrl } from '../fines-acc-write-off-navigation';
import { IFinesAccWriteOffImpositionsData } from '../interfaces/fines-acc-write-off-impositions-data.interface';
import { FinesAccWriteOffImpositionsFormComponent } from './fines-acc-write-off-impositions-form/fines-acc-write-off-impositions-form.component';

@Component({
  selector: 'app-fines-acc-write-off-impositions',
  imports: [
    RouterLink,
    GovukCancelLinkComponent,
    GovukHeadingWithCaptionComponent,
    FinesAccWriteOffImpositionsFormComponent,
  ],
  templateUrl: './fines-acc-write-off-impositions.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesAccWriteOffImpositionsComponent extends AbstractFormParentBaseComponent {
  private readonly accountStore = inject(FinesAccountStore);
  private readonly writeOffRouter = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly accountId = Number(this.route.snapshot.paramMap.get('accountId'));
  private readonly continueNavigation = { writeOffImpositionsSubmitted: true };
  private continuing = false;

  protected readonly impositions = this.route.snapshot.data['writeOffImpositions'] as IFinesAccWriteOffImpositionsData;
  protected readonly caption = computed(
    () => `${this.accountStore.account_number()} - ${this.accountStore.party_name()}`,
  );
  protected readonly backUrl = [
    ...getDefendantAccountRoute(this.accountId),
    FINES_ACC_WRITE_OFF_ROUTING_PATHS.root,
    ...FINES_ACC_WRITE_OFF_ROUTING_PATHS.selectType.split('/'),
  ];
  protected readonly initialIds = this.accountStore.writeOffSelection()?.impositionIds ?? [];

  /** Allows submission through the same guard used by the preceding type step. */
  protected override canDeactivate(): boolean {
    return (
      this.writeOffRouter.currentNavigation()?.extras.info === this.continueNavigation || super.canDeactivate() === true
    );
  }

  protected async cancel(): Promise<void> {
    if (this.continuing) return;

    if (await this.writeOffRouter.navigateByUrl(getWriteOffImpositionsUrl(this.writeOffRouter, this.accountId))) {
      if (this.accountStore.account_id() === this.accountId) {
        this.accountStore.clearWriteOff();
      }
    }
  }

  /** Stages the selected rows for amount entry while the router resolves its destination. */
  protected async handleContinue(impositionIds: readonly number[]): Promise<void> {
    if (this.continuing || this.accountId !== this.accountStore.account_id()) return;

    const selected = new Set(impositionIds);
    const rows = this.impositions.rows.filter(({ imposition_id }) => selected.has(imposition_id));
    if (!rows.length) return;

    const previousSelection = this.accountStore.writeOffSelection();
    const { root, amount } = FINES_ACC_WRITE_OFF_ROUTING_PATHS;
    this.continuing = true;
    this.accountStore.setWriteOffSelection({
      impositionIds: rows.map(({ imposition_id }) => imposition_id),
      rows,
      version: this.impositions.version,
    });

    let navigated = false;
    try {
      navigated = await this.writeOffRouter.navigate(
        [...getDefendantAccountRoute(this.accountId), root, ...amount.replace(':type', 'partial').split('/')],
        { info: this.continueNavigation },
      );
    } finally {
      this.continuing = false;
      if (!navigated && this.accountStore.account_id() === this.accountId) {
        this.accountStore.setWriteOffSelection(previousSelection);
      }
    }
  }
}

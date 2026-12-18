import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AbstractFormParentBaseComponent } from '@hmcts/opal-frontend-common/components/abstract/abstract-form-parent-base';
import { FINES_ACC_WRITE_OFF_ROUTING_PATHS } from '../../routing/constants/fines-acc-write-off-routing-paths.constant';
import { FinesAccountStore } from '../../stores/fines-acc.store';
import { getDefendantAccountRoute, getWriteOffImpositionsUrl } from '../fines-acc-write-off-navigation';
import { TFinesAccWriteOffType } from '../types/fines-acc-write-off-type.type';
import { FinesAccWriteOffSelectTypeFormComponent } from './fines-acc-write-off-select-type-form/fines-acc-write-off-select-type-form.component';

@Component({
  selector: 'app-fines-acc-write-off-select-type',
  imports: [FinesAccWriteOffSelectTypeFormComponent],
  templateUrl: './fines-acc-write-off-select-type.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesAccWriteOffSelectTypeComponent extends AbstractFormParentBaseComponent {
  private readonly accountStore = inject(FinesAccountStore);
  private readonly currentRoute = inject(ActivatedRoute);
  private readonly writeOffRouter = inject(Router);
  private readonly continueNavigation = { writeOffTypeSubmitted: true };
  private continuing = false;

  protected readonly caption = computed(
    () => `${this.accountStore.account_number()} - ${this.accountStore.party_name()}`,
  );
  protected readonly initialType = this.accountStore.writeOffType();

  /**
   * Lets Continue leave without a prompt because it has saved the choice.
   * Other navigation uses the shared unsaved-changes check.
   */
  protected override canDeactivate(): boolean {
    return (
      this.writeOffRouter.currentNavigation()?.extras.info === this.continueNavigation || super.canDeactivate() === true
    );
  }

  /** Returns to the current account's Impositions tab and clears the saved choice once navigation succeeds. */
  protected async cancel(): Promise<void> {
    if (this.continuing) return;

    const accountId = Number(this.currentRoute.snapshot.paramMap.get('accountId'));
    if (await this.writeOffRouter.navigateByUrl(getWriteOffImpositionsUrl(this.writeOffRouter, accountId))) {
      this.accountStore.clearWriteOff();
    }
  }

  /**
   * Saves the choice for the active account so the next step's Back link can restore it.
   * Restores the previous choice if navigation is cancelled or fails.
   * @param type - The selected write-off type, or null when no option is selected.
   */
  protected async handleContinue(type: TFinesAccWriteOffType | null): Promise<void> {
    const accountId = Number(this.currentRoute.snapshot.paramMap.get('accountId'));
    if (!type || accountId !== this.accountStore.account_id() || this.continuing) {
      return;
    }

    const { root, amount, selectImpositions } = FINES_ACC_WRITE_OFF_ROUTING_PATHS;
    const destination = type === 'full' ? amount.replace(':type', type) : selectImpositions;
    const previousType = this.accountStore.writeOffType();
    this.continuing = true;
    this.accountStore.setWriteOffType(type);

    let navigated = false;
    try {
      navigated = await this.writeOffRouter.navigate(
        [...getDefendantAccountRoute(accountId), root, ...destination.split('/')],
        { info: this.continueNavigation },
      );
    } finally {
      this.continuing = false;
      if (this.accountStore.account_id() === accountId) {
        if (!navigated) {
          this.accountStore.setWriteOffType(previousType);
        } else if (type === 'full') {
          this.accountStore.setWriteOffSelection(null);
        }
      }
    }
  }
}

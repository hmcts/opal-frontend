import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GovukHeadingWithCaptionComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-heading-with-caption';
import { FINES_ACC_DEFENDANT_DETAILS_TABS_KEYS } from '../fines-acc-defendant-details/constants/fines-acc-defendant-details-tabs-keys.constant';
import { FINES_ACC_DEFENDANT_ROUTING_PATHS } from '../routing/constants/fines-acc-defendant-routing-paths.constant';
import { FinesAccountStore } from '../stores/fines-acc.store';

@Component({
  selector: 'app-fines-acc-write-off-denied',
  imports: [GovukHeadingWithCaptionComponent, RouterLink],
  templateUrl: './fines-acc-write-off-denied.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesAccWriteOffDeniedComponent {
  private readonly accountStore = inject(FinesAccountStore);

  protected readonly caption = computed(
    () => `${this.accountStore.account_number()} - ${this.accountStore.party_name()}`,
  );

  protected readonly accountDetailsLink = `../../${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.details}`;
  protected readonly impositionsFragment = FINES_ACC_DEFENDANT_DETAILS_TABS_KEYS.impositions;
}

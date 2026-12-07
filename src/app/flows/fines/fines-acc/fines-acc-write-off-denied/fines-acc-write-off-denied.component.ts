import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { GovukCancelLinkComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-cancel-link';
import { GovukHeadingWithCaptionComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-heading-with-caption';
import { FINES_ROUTING_PATHS } from '@routing/fines/constants/fines-routing-paths.constant';
import { FINES_ACC_DEFENDANT_DETAILS_TABS_KEYS } from '../fines-acc-defendant-details/constants/fines-acc-defendant-details-tabs-keys.constant';
import { FINES_ACC_DEFENDANT_ROUTING_PATHS } from '../routing/constants/fines-acc-defendant-routing-paths.constant';
import { FINES_ACC_ROUTING_PATHS } from '../routing/constants/fines-acc-routing-paths.constant';
import { FinesAccountStore } from '../stores/fines-acc.store';

@Component({
  selector: 'app-fines-acc-write-off-denied',
  imports: [GovukHeadingWithCaptionComponent, GovukCancelLinkComponent],
  templateUrl: './fines-acc-write-off-denied.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesAccWriteOffDeniedComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly accountStore = inject(FinesAccountStore);

  protected readonly caption = computed(
    () => `${this.accountStore.account_number()} - ${this.accountStore.party_name()}`,
  );

  public navigateBack(): void {
    void this.router.navigate(
      [
        `/${FINES_ROUTING_PATHS.root}`,
        FINES_ACC_ROUTING_PATHS.root,
        FINES_ACC_DEFENDANT_ROUTING_PATHS.root,
        this.route.snapshot.paramMap.get('accountId'),
        FINES_ACC_DEFENDANT_ROUTING_PATHS.children.details,
      ],
      { fragment: FINES_ACC_DEFENDANT_DETAILS_TABS_KEYS.impositions },
    );
  }
}

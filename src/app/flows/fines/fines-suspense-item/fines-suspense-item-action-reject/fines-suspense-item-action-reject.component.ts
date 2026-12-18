import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { GovukHeadingWithCaptionComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-heading-with-caption';
import { GovukCancelLinkComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-cancel-link';
import { FINES_ROUTING_PATHS } from '@app/flows/fines/routing/constants/fines-routing-paths.constant';
import { FINES_SUSPENSE_ITEM_ROUTING_PATHS } from '../routing/constants/fines-suspense-item-routing-paths.constant';
import { FinesSuspenseItemStore } from '../stores/fines-suspense-item.store';
import { FINES_SUSPENSE_ITEM_ACTION_REJECT_MESSAGES } from './constants/fines-suspense-item-action-reject-messages.constant';

@Component({
  selector: 'app-fines-suspense-item-action-reject',
  imports: [GovukHeadingWithCaptionComponent, GovukCancelLinkComponent],
  templateUrl: './fines-suspense-item-action-reject.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesSuspenseItemActionRejectComponent {
  private readonly router = inject(Router);

  private readonly suspenseItemStore = inject(FinesSuspenseItemStore);

  public readonly searchCriteria = this.suspenseItemStore.searchCriteria;
  public readonly message = computed(() => {
    const action = this.suspenseItemStore.selectedAction();
    return action === null ? null : FINES_SUSPENSE_ITEM_ACTION_REJECT_MESSAGES[action];
  });

  /**
   * Starts navigation back to the submitted item's results, retaining the journey's business unit.
   * @param reference - The submitted suspense reference displayed on the rejection page.
   */
  public navigateBackToResults(reference: string): void {
    void this.router.navigate([
      '/',
      FINES_ROUTING_PATHS.root,
      FINES_SUSPENSE_ITEM_ROUTING_PATHS.root,
      ...FINES_SUSPENSE_ITEM_ROUTING_PATHS.children.results.replace(':suspenseItemId', reference).split('/'),
    ]);
  }
}

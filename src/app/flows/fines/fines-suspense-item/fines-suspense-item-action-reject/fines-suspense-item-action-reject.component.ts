import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { GovukHeadingWithCaptionComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-heading-with-caption';
import { GovukCancelLinkComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-cancel-link';
import { FINES_ROUTING_PATHS } from '@app/flows/fines/routing/constants/fines-routing-paths.constant';
import { FINES_SUSPENSE_ITEM_ROUTING_PATHS } from '../routing/constants/fines-suspense-item-routing-paths.constant';
import { FinesSuspenseItemStore } from '../stores/fines-suspense-item.store';
import { FINES_SUSPENSE_ITEM_ACTION_REJECT_MESSAGES } from './constants/fines-suspense-item-action-reject-messages.constant';
import { FINES_SUSPENSE_ITEM_ACTIONS } from '../constants/fines-suspense-item-actions.constant';
import { TFinesSuspenseItemAction } from '../types/fines-suspense-item-action.type';

@Component({
  selector: 'app-fines-suspense-item-action-reject',
  imports: [GovukHeadingWithCaptionComponent, GovukCancelLinkComponent],
  templateUrl: './fines-suspense-item-action-reject.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesSuspenseItemActionRejectComponent {
  private readonly router = inject(Router);

  public readonly searchCriteria = inject(FinesSuspenseItemStore).searchCriteria;

  public readonly action = signal<TFinesSuspenseItemAction>(FINES_SUSPENSE_ITEM_ACTIONS.transferToDefendant);
  public readonly message = computed(() => FINES_SUSPENSE_ITEM_ACTION_REJECT_MESSAGES[this.action()]);

  public navigateBackToResults(reference: string): void {
    void this.router.navigate([
      '/',
      FINES_ROUTING_PATHS.root,
      FINES_SUSPENSE_ITEM_ROUTING_PATHS.root,
      ...FINES_SUSPENSE_ITEM_ROUTING_PATHS.children.results.replace(':suspenseItemId', reference).split('/'),
    ]);
  }
}

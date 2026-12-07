import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { FINES_SUSPENSE_ITEM_ACTIONS } from '../../constants/fines-suspense-item-actions.constant';
import { TFinesSuspenseItemAction } from '../../types/fines-suspense-item-action.type';
import { RouterLink } from '@angular/router';
import { FINES_ROUTING_PATHS } from '@app/flows/fines/routing/constants/fines-routing-paths.constant';
import { FINES_SUSPENSE_ITEM_ROUTING_PATHS } from '../../routing/constants/fines-suspense-item-routing-paths.constant';

@Component({
  selector: 'app-fines-suspense-item-results-found',
  imports: [RouterLink],
  templateUrl: './fines-suspense-item-results-found.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesSuspenseItemResultsFoundComponent {
  public readonly reference = input.required<string>();
  public readonly actionSelected = output<TFinesSuspenseItemAction>();
  public readonly actions = FINES_SUSPENSE_ITEM_ACTIONS;

  public readonly rejectionLink = computed(() => this.buildRejectionLink(this.reference()));

  /**
   * Builds the temporary entry URL from the displayed item's reference, never an unsubmitted search edit.
   * @param reference - The suspense reference held in the route's suspenseItemId parameter, not the database item ID.
   * @returns Angular navigation commands that keep navigation within the suspense journey and retain its store.
   */
  private buildRejectionLink(reference: string): string[] {
    return [
      '/',
      FINES_ROUTING_PATHS.root,
      FINES_SUSPENSE_ITEM_ROUTING_PATHS.root,
      ...FINES_SUSPENSE_ITEM_ROUTING_PATHS.children.actionReject.replace(':suspenseItemId', reference).split('/'),
    ];
  }
}

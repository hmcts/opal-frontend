import { FinesSuspenseItemResultsFoundComponent } from './fines-suspense-item-results-found/fines-suspense-item-results-found.component';
import { IOpalFinesSuspenseItemSummary } from '@services/fines/opal-fines-service/interfaces/opal-fines-suspense-item-summary.interface';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, OnDestroy, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { AbstractFormParentBaseComponent } from '@hmcts/opal-frontend-common/components/abstract/abstract-form-parent-base';
import { FinesSuspenseItemStore } from '../stores/fines-suspense-item.store';
import { FinesSuspenseItemResultsSearchFormComponent } from './fines-suspense-item-results-search-form/fines-suspense-item-results-search-form.component';
import { GovukBackLinkComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-back-link';
import { FINES_ROUTING_PATHS } from '@app/flows/fines/routing/constants/fines-routing-paths.constant';
import { FINES_SUSPENSE_ITEM_ROUTING_PATHS } from '../routing/constants/fines-suspense-item-routing-paths.constant';
import { IAbstractFormBaseForm } from '@hmcts/opal-frontend-common/components/abstract/abstract-form-base/interfaces';
import { IFinesSuspenseItemResultsSearchFormState } from './fines-suspense-item-results-search-form/interfaces/fines-suspense-item-results-search-form-state.interface';

import { TFinesSuspenseItemAction } from '../types/fines-suspense-item-action.type';
import { navigateToSuspenseItemResults } from '../utils/fines-suspense-item-navigate-to-results.utils';

@Component({
  selector: 'app-fines-suspense-item-results',
  imports: [
    GovukBackLinkComponent,
    FinesSuspenseItemResultsSearchFormComponent,
    FinesSuspenseItemResultsFoundComponent,
  ],
  templateUrl: './fines-suspense-item-results.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesSuspenseItemResultsComponent extends AbstractFormParentBaseComponent implements OnDestroy {
  private readonly destroyRef = inject(DestroyRef);
  private readonly navigationRouter = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly suspenseItemStore = inject(FinesSuspenseItemStore);
  private readonly routeParameters = toSignal(this.route.paramMap, { initialValue: this.route.snapshot.paramMap });

  private readonly routeData = toSignal(this.route.data, { initialValue: this.route.snapshot.data });

  public readonly isSearching = signal(false);
  public readonly summary = computed(() => this.routeData()['summary'] as IOpalFinesSuspenseItemSummary | null);
  public readonly businessUnitName = computed(() => this.suspenseItemStore.selectedBusinessUnitName() ?? '');
  public readonly initialReference = computed(() => this.routeParameters().get('suspenseItemId') ?? '');
  public override stateUnsavedChanges = false;

  /**
   * Retains the attempted action so the rejection page can choose its heading and reason.
   * @param action - The management action selected for the displayed suspense item.
   */
  public selectAction(action: TFinesSuspenseItemAction): void {
    this.suspenseItemStore.setSelectedAction(action);
  }

  /**
   * Searches within the stored business unit. If navigation fails or is cancelled, restores the previous
   * criteria and leave warning. Results navigation runs asynchronously.
   * @param form - Validated values emitted by the results search form.
   */
  public handleFormSubmit(form: IAbstractFormBaseForm<IFinesSuspenseItemResultsSearchFormState>): void {
    // Ignore repeat submissions while the current search is pending, so they cannot
    // cancel it and trigger an unnecessary unsaved-change warning.
    if (this.isSearching()) {
      return;
    }

    // If the new request fails or navigation is cancelled, the current item stays on screen.
    // Keep its criteria so its action links and the rejection guard still use the same reference.
    const previousCriteria = this.suspenseItemStore.searchCriteria()!;
    const reference = form.formData.fsir_suspense_reference_number;
    this.suspenseItemStore.setSearchCriteria({ ...previousCriteria, reference });
    this.isSearching.set(true);
    void navigateToSuspenseItemResults(this.navigationRouter, reference, () => {
      if (!this.destroyRef.destroyed) {
        this.suspenseItemStore.setSearchCriteria(previousCriteria);
        this.handleUnsavedChanges(true);
      }
    }).finally(() => {
      this.isSearching.set(false);
    });
  }

  /**
   * Keeps the route-leaving and browser-refresh warning state in sync.
   * @param unsavedChanges - Whether the results form reports unsaved edits.
   */
  public handleUnsavedChanges(unsavedChanges: boolean): void {
    this.stateUnsavedChanges = unsavedChanges;
    this.suspenseItemStore.setUnsavedChanges(unsavedChanges);
  }

  /**
   * Clears this page's edit warning after leaving, while retaining the journey's search context.
   */
  public ngOnDestroy(): void {
    this.suspenseItemStore.setUnsavedChanges(false);
  }

  /**
   * Opens the initial search with the business unit retained and a blank reference.
   * Navigation runs asynchronously.
   */
  public navigateBackToSearch(): void {
    void this.navigationRouter.navigate([
      '/',
      FINES_ROUTING_PATHS.root,
      FINES_SUSPENSE_ITEM_ROUTING_PATHS.root,
      FINES_SUSPENSE_ITEM_ROUTING_PATHS.children.search,
    ]);
  }
}

import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { TFinesSuspenseItemAction } from '../types/fines-suspense-item-action.type';
import { IFinesSuspenseItemSearchCriteria } from '../interfaces/fines-suspense-item-search-criteria.interface';

export const FinesSuspenseItemStore = signalStore(
  { providedIn: 'root' },
  withState(() => ({
    selectedBusinessUnitId: null as number | null,
    selectedBusinessUnitName: null as string | null,
    searchCriteria: null as IFinesSuspenseItemSearchCriteria | null,
    selectedAction: null as TFinesSuspenseItemAction | null,
    unsavedChanges: false,
  })),
  withMethods((store) => ({
    /**
     * Supplies the submitted business unit to the shared permission guard, independently of draft edits.
     * @returns The submitted business-unit ID, or null when no search has been submitted.
     */
    resolveBusinessUnitId(): number | null {
      return store.searchCriteria()?.businessUnitId ?? null;
    },
    setSelectedBusinessUnit(selectedBusinessUnitId: number | null, selectedBusinessUnitName: string | null): void {
      patchState(store, { selectedBusinessUnitId, selectedBusinessUnitName });
    },
    /**
     * Replaces the submitted search and clears the previous action, independently of the live BU selection.
     * @param searchCriteria - The submitted business-unit ID, name and reference.
     */
    setSearchCriteria(searchCriteria: IFinesSuspenseItemSearchCriteria): void {
      patchState(store, { searchCriteria, selectedAction: null });
    },
    /**
     * Records the attempted management action for the rejection page's content selection.
     * @param selectedAction - The action selected for the current suspense item.
     */
    setSelectedAction(selectedAction: TFinesSuspenseItemAction): void {
      patchState(store, { selectedAction });
    },
    setUnsavedChanges(unsavedChanges: boolean): void {
      patchState(store, { unsavedChanges });
    },
    /**
     * Clears the retained business unit, submitted search, action and edit warning when the journey is left.
     */
    resetStore(): void {
      patchState(store, {
        selectedBusinessUnitId: null,
        selectedBusinessUnitName: null,
        searchCriteria: null,
        selectedAction: null,
        unsavedChanges: false,
      });
    },
  })),
);

import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { IFinesSuspenseItemSearchCriteria } from '../interfaces/fines-suspense-item-search-criteria.interface';

export const FinesSuspenseItemStore = signalStore(
  { providedIn: 'root' },
  withState(() => ({
    selectedBusinessUnitId: null as number | null,
    selectedBusinessUnitName: null as string | null,
    searchCriteria: null as IFinesSuspenseItemSearchCriteria | null,
    unsavedChanges: false,
  })),
  withMethods((store) => ({
    setSelectedBusinessUnit(selectedBusinessUnitId: number | null, selectedBusinessUnitName: string | null): void {
      patchState(store, { selectedBusinessUnitId, selectedBusinessUnitName });
    },
    /**
     * Replaces the latest submitted search independently of the live business-unit selection.
     * @param searchCriteria - The submitted business-unit ID, name and reference.
     * @returns Nothing.
     */
    setSearchCriteria(searchCriteria: IFinesSuspenseItemSearchCriteria): void {
      patchState(store, { searchCriteria });
    },
    setUnsavedChanges(unsavedChanges: boolean): void {
      patchState(store, { unsavedChanges });
    },
    resetStore(): void {
      patchState(store, {
        selectedBusinessUnitId: null,
        selectedBusinessUnitName: null,
        searchCriteria: null,
        unsavedChanges: false,
      });
    },
  })),
);

import {
  getHistoryMappingItemsEntry,
  HistoryTransformationService,
} from '@hmcts/opal-frontend-common/services/history-transformation-service';
import { UtilsService } from '@hmcts/opal-frontend-common/services/utils-service';
import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { forkJoin, map, of, switchMap, tap } from 'rxjs';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { IFinesSuspenseItemResults } from '../../interfaces/fines-suspense-item-results.interface';
import { FinesSuspenseItemStore } from '../../stores/fines-suspense-item.store';
import { mapSuspenseHistory } from '../../utils/fines-suspense-item-history.utils';
import { getCreatingTransactionDetails } from '../../utils/fines-suspense-item-creating-transaction.utils';

/**
 * Loads the data needed by the suspense item results page before it opens.
 *
 * Uses the submitted search criteria held in the store. The route guard
 * ensures those criteria match the reference in the URL.
 *
 * Clears the Summary cache so each search retrieves a fresh summary.
 * If Summary reports no matching item, emits null without loading History.
 *
 * For a matching item, loads History and payment-source mappings in parallel.
 * Maps transactions and notes into table rows, then reuses the oldest
 * financial transaction's formatted Details for the summary.
 *
 * Restores the submitted business unit after successful loading, including
 * a not-found result. Failed requests leave the user's draft selection intact.
 *
 * HTTP failures follow the existing error-handling path; they are not
 * converted into not-found results.
 *
 * @returns An observable emitting the summary, history rows and creating
 * transaction Details, or null when Summary reports no matching item.
 */
export const finesSuspenseItemResultsResolver: ResolveFn<IFinesSuspenseItemResults | null> = () => {
  const transformationService = inject(HistoryTransformationService);
  const utilsService = inject(UtilsService);
  const opalFines = inject(OpalFines);
  const store = inject(FinesSuspenseItemStore);
  // The guard ensures the URL matches this complete search; never mix URL and draft form values.
  const { businessUnitId, businessUnitName, reference } = store.searchCriteria()!;
  opalFines.clearCache('suspenseItemSummaryCache$');

  return opalFines.getSuspenseItemSummary(businessUnitId, reference).pipe(
    switchMap((summary) => {
      if (summary.suspense_item_id === null) return of(null);
      return forkJoin({
        history: opalFines.getSuspenseItemHistory(businessUnitId, summary.suspense_item_id),
        sources: opalFines.getSourceMappings(),
      }).pipe(
        map(({ history, sources }) => {
          const historyRows = mapSuspenseHistory(history, sources, transformationService, utilsService);
          return {
            summary,
            historyRows,
            creatingTransactionDetails: getCreatingTransactionDetails(
              historyRows,
              getHistoryMappingItemsEntry(history, ['suspense_transactions'])?.items.length ?? 0,
            ),
          };
        }),
      );
    }),
    // Restore the submitted BU only after all requests succeed; failures retain a newer draft selection.
    tap(() => store.setSelectedBusinessUnit(businessUnitId, businessUnitName)),
  );
};

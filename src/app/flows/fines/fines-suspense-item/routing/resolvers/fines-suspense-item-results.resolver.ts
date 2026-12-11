import { FinesSuspenseItemHistoryDetailsService } from '../../services/fines-suspense-item-history-details.service';
import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { forkJoin, map, of, switchMap, tap } from 'rxjs';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { IFinesSuspenseItemResults } from '../../interfaces/fines-suspense-item-results.interface';
import { FinesSuspenseItemStore } from '../../stores/fines-suspense-item.store';
import { mapSuspenseHistory } from '../../utils/fines-suspense-item-history.utils';
import { getCreatingTransactionDetails } from '../../utils/fines-suspense-item-creating-transaction.utils';

/** Resolves Summary before History; only an empty successful Summary represents no match. */
export const finesSuspenseItemResultsResolver: ResolveFn<IFinesSuspenseItemResults | null> = () => {
  const detailsFormatter = inject(FinesSuspenseItemHistoryDetailsService);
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
          const historyRows = mapSuspenseHistory(history, sources, detailsFormatter);
          return {
            summary,
            historyRows,
            creatingTransactionDetails: getCreatingTransactionDetails(
              historyRows,
              history.suspense_transactions.length,
            ),
          };
        }),
      );
    }),
    // Restore the submitted BU only after all requests succeed; failures retain a newer draft selection.
    tap(() => store.setSelectedBusinessUnit(businessUnitId, businessUnitName)),
  );
};

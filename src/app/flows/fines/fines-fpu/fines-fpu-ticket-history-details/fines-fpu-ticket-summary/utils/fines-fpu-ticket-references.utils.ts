import { catchError, combineLatest, map, Observable, of, startWith } from 'rxjs';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { IFinesFpuTicket } from '../../../interfaces/fines-fpu-ticket.interface';
import { IFinesFpuTicketReferences } from '../interfaces/fines-fpu-ticket-references.interface';

/** Emits an empty label while a lookup is pending or when the shared HTTP interceptor handles its failure. */
function referenceLabel(request: Observable<string | null>) {
  return request.pipe(
    catchError(() => of(null)),
    startWith(null),
  );
}

/** Resolves a court ID within its business unit. Older tickets can already contain the court name. */
function getCourtLabel(draft: IFinesFpuTicket, opalFines: OpalFines): Observable<string | null> {
  const unitId = draft.business_unit_id;
  const courtId = draft.account.enforcement_court_id;
  const numericCourtId = Number(courtId);
  if (!courtId || !unitId || !Number.isFinite(numericCourtId)) {
    return of(courtId == null ? null : String(courtId));
  }

  return referenceLabel(
    opalFines.getCourts(unitId).pipe(
      map(({ refData }) => {
        const court = refData.find((entry) => entry.court_id === numericCourtId);
        return court ? opalFines.getCourtPrettyName(court) : null;
      }),
    ),
  );
}

/**
 * Emits the labels available for a ticket and updates them as its reference requests settle.
 * The stream completes after the final lookup, including failed or empty lookups.
 *
 * @param draft - Ticket containing the stored business unit name and the court and offence references.
 * @param opalFines - Fines service used to retrieve missing labels.
 * @returns The business unit, court and offence labels for the ticket summary.
 */
export function loadFinesFpuTicketReferences(
  draft: IFinesFpuTicket,
  opalFines: OpalFines,
): Observable<IFinesFpuTicketReferences> {
  const unitName = draft.account_snapshot?.business_unit_name;
  const unitId = draft.business_unit_id;
  const offenceId = draft.account.offences?.[0]?.offence_id;
  return combineLatest({
    businessUnit:
      !unitName && unitId
        ? referenceLabel(opalFines.getBusinessUnitById(unitId).pipe(map((unit) => unit.businessUnitName)))
        : of(unitName ?? null),
    court: getCourtLabel(draft, opalFines),
    offence: offenceId
      ? referenceLabel(
          opalFines.getOffenceById(offenceId).pipe(map((item) => `${item.offenceTitle} (${item.cjsCode})`)),
        )
      : of(null),
  });
}

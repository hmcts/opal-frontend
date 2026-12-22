import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { map, switchMap, tap } from 'rxjs';
import { GovukSummaryCardListComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-summary-card-list';
import {
  GovukSummaryListComponent,
  GovukSummaryListRowComponent,
} from '@hmcts/opal-frontend-common/components/govuk/govuk-summary-list';
import { MojTimelineComponent } from '@hmcts/opal-frontend-common/components/moj/moj-timeline';
import { CustomAccessibleMonetaryComponent } from '@hmcts/opal-frontend-common/components/custom/custom-accessible-monetary';
import { DateService } from '@hmcts/opal-frontend-common/services/date-service';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { IFinesFpuTicket } from '../../interfaces/fines-fpu-ticket.interface';
import { loadFinesFpuTicketReferences } from './utils/fines-fpu-ticket-references.utils';
import { FinesNotProvidedComponent } from '../../../components/fines-not-provided/fines-not-provided.component';
import { getFinesFpuTicketDefendantName } from '../utils/fines-fpu-ticket-defendant.utils';
import { buildFinesFpuTicketSections } from './utils/fines-fpu-ticket-summary-sections.utils';
import { buildFinesFpuTicketHistory } from './utils/fines-fpu-ticket-history.utils';

@Component({
  selector: 'app-fines-fpu-ticket-summary',
  imports: [
    MojTimelineComponent,
    GovukSummaryCardListComponent,
    GovukSummaryListComponent,
    GovukSummaryListRowComponent,
    CustomAccessibleMonetaryComponent,
    FinesNotProvidedComponent,
  ],
  templateUrl: './fines-fpu-ticket-summary.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesFpuTicketSummaryComponent {
  private readonly dates = inject(DateService);
  private readonly opalFines = inject(OpalFines);
  private readonly draftWithSettledReferences = signal<IFinesFpuTicket | undefined>(undefined);
  /** Identifies the ticket whose reference lookups have all finished, including failed or empty lookups. */
  public readonly settledDraft = this.draftWithSettledReferences.asReadonly();
  public readonly draft = input.required<IFinesFpuTicket>();

  public readonly heading = computed(() => getFinesFpuTicketDefendantName(this.draft()) ?? 'Ticket history details');
  public readonly history = computed(() => buildFinesFpuTicketHistory(this.draft(), this.dates));

  public readonly sections = toSignal(
    toObservable(this.draft).pipe(
      switchMap((draft) => {
        this.draftWithSettledReferences.set(undefined);
        return loadFinesFpuTicketReferences(draft, this.opalFines).pipe(
          map((references) => buildFinesFpuTicketSections(draft, references, this.dates)),
          // A lookup cancelled by a change of ticket must never enable the new ticket's Continue button.
          tap({ complete: () => this.draftWithSettledReferences.set(draft) }),
        );
      }),
    ),
  );
}

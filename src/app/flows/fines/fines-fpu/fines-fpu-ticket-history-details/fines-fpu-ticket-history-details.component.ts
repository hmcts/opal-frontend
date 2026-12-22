import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FINES_FPU_TAB_FRAGMENTS } from '../constants/fines-fpu-tab-fragments.constant';

@Component({
  selector: 'app-fines-fpu-ticket-history-details',
  imports: [RouterLink],
  template: `
    <div class="govuk-grid-column-full">
      <a class="govuk-back-link" routerLink=".." [fragment]="uploadErrorsFragment">Back</a>
      <h1 class="govuk-heading-l">Ticket history details</h1>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesFpuTicketHistoryDetailsComponent {
  protected readonly uploadErrorsFragment = FINES_FPU_TAB_FRAGMENTS.uploadErrors;
}

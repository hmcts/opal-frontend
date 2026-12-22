import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  GovukTableBodyRowComponent,
  GovukTableBodyRowDataComponent,
  GovukTableComponent,
  GovukTableHeadingComponent,
} from '@hmcts/opal-frontend-common/components/govuk/govuk-table';
import { FinesNotProvidedComponent } from '../../../components/fines-not-provided/fines-not-provided.component';
import { IFinesFpuUploadErrorRow } from '../../interfaces/fines-fpu-upload-error-row.interface';
import { FINES_FPU_ROUTING_PATHS } from '../../routing/constants/fines-fpu-routing-paths.constant';
import { FINES_FPU_UPLOADS_PATH } from '../../routing/constants/fines-fpu-uploads-path.constant';

@Component({
  selector: 'app-fines-fpu-upload-errors-table-wrapper',
  imports: [
    RouterLink,
    GovukTableBodyRowComponent,
    GovukTableBodyRowDataComponent,
    GovukTableComponent,
    GovukTableHeadingComponent,
    FinesNotProvidedComponent,
  ],
  templateUrl: './fines-fpu-upload-errors-table-wrapper.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesFpuUploadErrorsTableWrapperComponent {
  protected readonly detailsRoute = `${FINES_FPU_UPLOADS_PATH}/${FINES_FPU_ROUTING_PATHS.children['ticketHistoryDetails']}`;
  protected readonly linkRows = computed(() =>
    this.rows().map((row) => ({
      ...row,
      ticketNumber: row.ticketNumber?.trim() ? row.ticketNumber : null,
      queryParams: { draftAccountId: row.draftAccountId },
    })),
  );
  public readonly rows = input.required<IFinesFpuUploadErrorRow[]>();
}

import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CustomHorizontalScrollPaneComponent } from '@hmcts/opal-frontend-common/components/custom/custom-horizontal-scroll-pane';
import {
  GovukTableBodyRowComponent,
  GovukTableBodyRowDataComponent,
  GovukTableComponent,
  GovukTableHeadingComponent,
} from '@hmcts/opal-frontend-common/components/govuk/govuk-table';
import { FinesNotProvidedComponent } from '../../../components/fines-not-provided/fines-not-provided.component';
import { FINES_ROUTING_PATHS } from '../../../routing/constants/fines-routing-paths.constant';
import { IFinesFpuUploadErrorRow } from '../../interfaces/fines-fpu-upload-error-row.interface';
import { FINES_FPU_ROUTING_PATHS } from '../../routing/constants/fines-fpu-routing-paths.constant';

@Component({
  selector: 'app-fines-fpu-upload-errors-table-wrapper',
  imports: [
    RouterLink,
    CustomHorizontalScrollPaneComponent,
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
  protected readonly detailsRoute = `/${FINES_ROUTING_PATHS.root}/${FINES_FPU_ROUTING_PATHS.root}/${FINES_FPU_ROUTING_PATHS.children['ticketHistoryDetails']}`;
  protected readonly linkRows = computed(() =>
    this.rows().map((row) => ({ ...row, queryParams: { draftAccountId: row.draftAccountId } })),
  );
  public readonly rows = input.required<IFinesFpuUploadErrorRow[]>();
}

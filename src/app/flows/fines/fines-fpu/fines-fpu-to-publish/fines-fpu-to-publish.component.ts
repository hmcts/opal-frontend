import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { AbstractFormParentBaseComponent } from '@hmcts/opal-frontend-common/components/abstract/abstract-form-parent-base';
import { IAbstractFormBaseFormErrorSummaryMessage } from '@hmcts/opal-frontend-common/components/abstract/interfaces';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { IOpalFinesDraftAccountsResponse } from '@services/fines/opal-fines-service/interfaces/opal-fines-draft-account-data.interface';
import { IOpalFinesDraftAccountsBulkPatchRequestItem } from '@services/fines/opal-fines-service/interfaces/opal-fines-draft-accounts-bulk-patch-request-item.interface';
import { FinesFpuPayloadService } from '../services/fines-fpu-payload.service';
import { FinesFpuStore } from '../stores/fines-fpu.store';
import { FinesFpuToPublishFormComponent } from './fines-fpu-to-publish-form/fines-fpu-to-publish-form.component';

@Component({
  selector: 'app-fines-fpu-to-publish',
  imports: [FinesFpuToPublishFormComponent],
  templateUrl: './fines-fpu-to-publish.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesFpuToPublishComponent extends AbstractFormParentBaseComponent {
  private readonly globalStore = inject(GlobalStore);
  private readonly payloadService = inject(FinesFpuPayloadService);
  protected readonly finesFpuStore = inject(FinesFpuStore);

  public readonly tabData = input.required<IOpalFinesDraftAccountsResponse>();
  public readonly publishing = input.required<boolean>();
  public readonly publishPayload = output<IOpalFinesDraftAccountsBulkPatchRequestItem[]>();
  public readonly summaryErrorsChange = output<IAbstractFormBaseFormErrorSummaryMessage[]>();
  public override stateUnsavedChanges = false;

  /** Passes the eligible drafts in the selected business units to the tabs page for submission. */
  protected onSubmit(): void {
    const payload = this.payloadService.buildPublishPayload(
      this.tabData().summaries,
      this.globalStore.userState(),
      this.finesFpuStore.selectedBusinessUnitIds(),
    );
    if (payload.length) {
      this.publishPayload.emit(payload);
    }
  }

  /**
   * Stores the business units selected for publication.
   *
   * @param selectedBusinessUnitIds - Business units selected in the child form.
   */
  public handleSelectionChanged(selectedBusinessUnitIds: number[]): void {
    this.finesFpuStore.setSelectedBusinessUnitIds(selectedBusinessUnitIds);
  }
}

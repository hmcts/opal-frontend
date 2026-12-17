import { IOpalUserState } from '@hmcts/opal-frontend-common/services/opal-user-service/interfaces';
import { IOpalFinesDraftAccountParams } from '@services/fines/opal-fines-service/interfaces/opal-fines-draft-account-params.interface';
import { buildFinesFpuDraftAccountParams } from './fines-fpu-payload-build-draft-account-params.utils';

/** Applies both inclusive calendar-date bounds supported by the draft-accounts API. */
export function buildFinesFpuPublishedDraftAccountParams(
  userState: IOpalUserState,
  publicationDay: string,
): IOpalFinesDraftAccountParams {
  return {
    ...buildFinesFpuDraftAccountParams(userState),
    statuses: ['PUBLISHED'],
    accountStatusDateFrom: [publicationDay],
    accountStatusDateTo: [publicationDay],
  };
}

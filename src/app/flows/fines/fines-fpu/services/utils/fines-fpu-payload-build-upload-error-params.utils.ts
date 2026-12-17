import { IOpalUserState } from '@hmcts/opal-frontend-common/services/opal-user-service/interfaces';
import { IOpalFinesDraftAccountParams } from '@services/fines/opal-fines-service/interfaces/opal-fines-draft-account-params.interface';
import { buildFinesFpuDraftAccountParams } from './fines-fpu-payload-build-draft-account-params.utils';

export function buildFinesFpuUploadErrorParams(userState: IOpalUserState): IOpalFinesDraftAccountParams {
  return { ...buildFinesFpuDraftAccountParams(userState), statuses: ['PUBLISHING_FAILED'] };
}

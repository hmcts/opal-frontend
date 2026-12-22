import { IOpalUserState } from '@hmcts/opal-frontend-common/services/opal-user-service/interfaces';
import { IOpalFinesDraftAccountParams } from '@services/fines/opal-fines-service/interfaces/opal-fines-draft-account-params.interface';
import { buildFinesFpuDraftAccountParams } from './fines-fpu-payload-build-draft-account-params.utils';

/**
 * Builds the Upload errors query across all uploaders and upload dates.
 *
 * @param userState - Business unit memberships used to check Publish Fixed Penalty permission.
 * @returns Filters for VPFPO drafts that failed to publish in the eligible units.
 */
export function buildFinesFpuUploadErrorParams(userState: IOpalUserState): IOpalFinesDraftAccountParams {
  return { ...buildFinesFpuDraftAccountParams(userState), statuses: ['PUBLISHING_FAILED'] };
}

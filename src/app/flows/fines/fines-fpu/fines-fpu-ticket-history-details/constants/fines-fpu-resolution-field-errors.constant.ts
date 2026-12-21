import { IAbstractFormBaseFieldErrors } from '@hmcts/opal-frontend-common/components/abstract/abstract-form-base/interfaces';
import { FINES_FPU_RESOLUTION_DETAILS_MAX_LENGTH } from './fines-fpu-resolution-details-max-length.constant';

export const FINES_FPU_RESOLUTION_FIELD_ERRORS: IAbstractFormBaseFieldErrors = {
  fpu_resolution_status: { required: { message: 'Select a status', priority: 1 } },
  fpu_resolution_details: {
    required: { message: 'Enter details of the further action required', priority: 1 },
    pattern: { message: 'Enter details of the further action required', priority: 1 },
    maxlength: {
      message: `Details must be ${FINES_FPU_RESOLUTION_DETAILS_MAX_LENGTH} characters or fewer`,
      priority: 2,
    },
  },
};

import { describe, expect, it } from 'vitest';
import { FINES_FPU_PAYLOAD_USER_STATE_MOCK } from '../mocks/fines-fpu-payload.mock';
import { buildFinesFpuUploadErrorParams } from './fines-fpu-payload-build-upload-error-params.utils';

describe('buildFinesFpuUploadErrorParams', () => {
  it('requests failed VPFPO drafts only in business units with publish permission', () => {
    expect(buildFinesFpuUploadErrorParams(FINES_FPU_PAYLOAD_USER_STATE_MOCK)).toEqual({
      source: 'VPFPO',
      businessUnitIds: [78, 12, 90],
      statuses: ['PUBLISHING_FAILED'],
    });
  });

  it('preserves the failure filters with an empty business unit scope when the user cannot publish', () => {
    const userState = { ...FINES_FPU_PAYLOAD_USER_STATE_MOCK, business_unit_users: [] };

    expect(buildFinesFpuUploadErrorParams(userState)).toEqual({
      source: 'VPFPO',
      businessUnitIds: [],
      statuses: ['PUBLISHING_FAILED'],
    });
  });
});

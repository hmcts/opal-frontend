import { describe, expect, it } from 'vitest';
import { FINES_FPU_PAYLOAD_USER_STATE_MOCK } from '../mocks/fines-fpu-payload.mock';
import { buildFinesFpuPublishedDraftAccountParams } from './fines-fpu-payload-build-published-draft-account-params.utils';

describe('buildFinesFpuPublishedDraftAccountParams', () => {
  it('requests only permitted Published VPFPO drafts for the specified day', () => {
    const params = buildFinesFpuPublishedDraftAccountParams(FINES_FPU_PAYLOAD_USER_STATE_MOCK, '2028-02-29');

    expect(params).toEqual({
      source: 'VPFPO',
      businessUnitIds: [78, 12, 90],
      statuses: ['PUBLISHED'],
      accountStatusDateFrom: ['2028-02-29'],
      accountStatusDateTo: ['2028-02-29'],
    });
  });

  it('returns an empty business unit scope for a user without publish permission', () => {
    const userState = {
      ...FINES_FPU_PAYLOAD_USER_STATE_MOCK,
      business_unit_users: FINES_FPU_PAYLOAD_USER_STATE_MOCK.business_unit_users.filter(
        (membership) => membership.business_unit_id === 34,
      ),
    };

    expect(buildFinesFpuPublishedDraftAccountParams(userState, '2028-03-01')).toEqual({
      source: 'VPFPO',
      businessUnitIds: [],
      statuses: ['PUBLISHED'],
      accountStatusDateFrom: ['2028-03-01'],
      accountStatusDateTo: ['2028-03-01'],
    });
  });

  it('requests a unit once when a later membership grants publish permission', () => {
    const [publisher, , creator] = FINES_FPU_PAYLOAD_USER_STATE_MOCK.business_unit_users;
    const permitted = { ...publisher, permissions: [...creator.permissions, ...publisher.permissions] };
    const userState = {
      ...FINES_FPU_PAYLOAD_USER_STATE_MOCK,
      business_unit_users: [
        { ...publisher, permissions: [] },
        permitted,
        { ...permitted, business_unit_user_id: 'another-membership' },
      ],
    };

    expect(buildFinesFpuPublishedDraftAccountParams(userState, '2028-03-01').businessUnitIds).toEqual([78]);
  });
});

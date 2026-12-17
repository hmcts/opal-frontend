import { describe, expect, it } from 'vitest';
import { FINES_FPU_PAYLOAD_USER_STATE_MOCK } from '../mocks/fines-fpu-payload.mock';
import { getFinesFpuPublishBusinessUnitIds } from './fines-fpu-publish-business-unit-ids.utils';

describe('getFinesFpuPublishBusinessUnitIds', () => {
  const [publisher, , creator] = FINES_FPU_PAYLOAD_USER_STATE_MOCK.business_unit_users;

  it('includes a unit once when a later membership grants publish alongside other permissions', () => {
    const mixedMembership = { ...publisher, permissions: [...creator.permissions, ...publisher.permissions] };
    const userState = {
      ...FINES_FPU_PAYLOAD_USER_STATE_MOCK,
      business_unit_users: [
        { ...publisher, permissions: [] },
        { ...mixedMembership, business_unit_user_id: 'second-membership' },
        { ...mixedMembership, business_unit_user_id: 'third-membership' },
      ],
    };

    expect(getFinesFpuPublishBusinessUnitIds(userState)).toEqual([78]);
  });

  it('excludes memberships with unrelated or empty permissions', () => {
    const userState = {
      ...FINES_FPU_PAYLOAD_USER_STATE_MOCK,
      business_unit_users: [creator, { ...publisher, permissions: [] }],
    };

    expect(getFinesFpuPublishBusinessUnitIds(userState)).toEqual([]);
  });

  it('returns no IDs when the user has no business units', () => {
    const userState = { ...FINES_FPU_PAYLOAD_USER_STATE_MOCK, business_unit_users: [] };

    expect(getFinesFpuPublishBusinessUnitIds(userState)).toEqual([]);
  });
});

import { describe, expect, it } from 'vitest';
import { OPAL_FINES_DRAFT_ACCOUNT_STATUSES } from '@services/fines/opal-fines-service/constants/opal-fines-draft-account-statues.constant';
import {
  FINES_FPU_PAYLOAD_DRAFT_ACCOUNT_SUMMARY_MOCK,
  FINES_FPU_PAYLOAD_USER_STATE_MOCK,
} from '../mocks/fines-fpu-payload.mock';
import { buildFinesFpuPublishPayload } from './fines-fpu-payload-build-publish.utils';

describe('buildFinesFpuPublishPayload', () => {
  const draft = FINES_FPU_PAYLOAD_DRAFT_ACCOUNT_SUMMARY_MOCK;
  const userState = FINES_FPU_PAYLOAD_USER_STATE_MOCK;

  it('maps every draft in selected units once and omits unselected units', () => {
    const drafts = [
      draft,
      { ...draft, draft_account_id: 102 },
      { ...draft, draft_account_id: 103, business_unit_id: 12 },
      { ...draft, draft_account_id: 104, business_unit_id: 90 },
      { ...draft },
    ];
    const originalDrafts = structuredClone(drafts);

    expect(buildFinesFpuPublishPayload(drafts, userState, [78, 12, 78])).toEqual([
      { draftAccountId: 101, accountStatus: 'Publishing Pending', reasonText: null, timelineData: null },
      { draftAccountId: 102, accountStatus: 'Publishing Pending', reasonText: null, timelineData: null },
      { draftAccountId: 103, accountStatus: 'Publishing Pending', reasonText: null, timelineData: null },
    ]);
    expect(drafts).toEqual(originalDrafts);
  });

  it('omits drafts that are no longer eligible even when their units were selected', () => {
    const drafts = [
      { ...draft, business_unit_id: 34 },
      { ...draft, draft_account_id: 102, account_status: OPAL_FINES_DRAFT_ACCOUNT_STATUSES.published },
    ];

    expect(buildFinesFpuPublishPayload(drafts, userState, [34, 78])).toEqual([]);
  });

  it('returns an empty payload when no business units are selected', () => {
    expect(buildFinesFpuPublishPayload([draft], userState, [])).toEqual([]);
  });
});

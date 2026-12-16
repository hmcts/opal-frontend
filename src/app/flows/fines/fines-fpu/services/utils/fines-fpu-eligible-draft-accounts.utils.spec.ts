import { describe, expect, it } from 'vitest';
import { OPAL_FINES_DRAFT_ACCOUNT_STATUSES } from '@services/fines/opal-fines-service/constants/opal-fines-draft-account-statues.constant';
import {
  FINES_FPU_PAYLOAD_DRAFT_ACCOUNT_SUMMARY_MOCK,
  FINES_FPU_PAYLOAD_USER_STATE_MOCK,
} from '../mocks/fines-fpu-payload.mock';
import { getFinesFpuEligibleDraftAccounts } from './fines-fpu-eligible-draft-accounts.utils';

describe('getFinesFpuEligibleDraftAccounts', () => {
  const draft = FINES_FPU_PAYLOAD_DRAFT_ACCOUNT_SUMMARY_MOCK;
  const userState = FINES_FPU_PAYLOAD_USER_STATE_MOCK;

  it('keeps submitted drafts from permitted business units in the order received', () => {
    const anotherUnit = { ...draft, draft_account_id: 102, business_unit_id: 12 };
    const summaries = [
      anotherUnit,
      { ...draft, draft_account_id: 103, business_unit_id: 34 },
      { ...draft, draft_account_id: 104, account_status: OPAL_FINES_DRAFT_ACCOUNT_STATUSES.publishPending },
      draft,
    ];

    expect(getFinesFpuEligibleDraftAccounts(summaries, userState)).toEqual([anotherUnit, draft]);
  });

  it('keeps the first eligible summary for each draft ID', () => {
    const summaries = [
      { ...draft, account_status: OPAL_FINES_DRAFT_ACCOUNT_STATUSES.rejected },
      draft,
      { ...draft, submitted_by: 'another-uploader' },
    ];

    expect(getFinesFpuEligibleDraftAccounts(summaries, userState)).toEqual([draft]);
  });

  it('returns no drafts for an empty response', () => {
    expect(getFinesFpuEligibleDraftAccounts([], userState)).toEqual([]);
  });
});

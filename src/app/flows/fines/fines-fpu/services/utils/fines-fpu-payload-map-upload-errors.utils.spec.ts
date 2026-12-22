import { describe, expect, it } from 'vitest';
import { FINES_FPU_PAYLOAD_DRAFT_ACCOUNT_SUMMARY_MOCK } from '../mocks/fines-fpu-payload.mock';
import { mapFinesFpuUploadErrors } from './fines-fpu-payload-map-upload-errors.utils';

describe('mapFinesFpuUploadErrors', () => {
  const draft = {
    ...FINES_FPU_PAYLOAD_DRAFT_ACCOUNT_SUMMARY_MOCK,
    account_status: 'Publishing Failed',
    status_message: 'Example validation failure',
  };

  it('keeps the server order and maps five columns from each failed draft', () => {
    const namedDraft = {
      ...draft,
      draft_account_id: 21,
      business_unit_id: 12,
      account_snapshot: {
        ...draft.account_snapshot,
        defendant_name: 'Example defendant',
        ticket_number: 'TEST-21',
        issuing_authority: 'Example authority',
        business_unit_name: 'Example unit',
      },
    };

    expect(mapFinesFpuUploadErrors([namedDraft, draft], [78, 12])).toEqual([
      {
        draftAccountId: 21,
        name: 'Example defendant',
        error: 'Example validation failure',
        ticketNumber: 'TEST-21',
        issuingAuthority: 'Example authority',
        businessUnitName: 'Example unit',
      },
      {
        draftAccountId: 101,
        name: null,
        error: 'Example validation failure',
        ticketNumber: null,
        issuingAuthority: null,
        businessUnitName: 'Zedford',
      },
    ]);
  });

  it('preserves the draft ID and normalizes unprovided values to null', () => {
    const missingDetails = {
      ...draft,
      status_message: '',
      account_snapshot: {
        ...draft.account_snapshot,
        ticket_number: null,
        issuing_authority: '',
        business_unit_name: '',
      },
    };

    expect(mapFinesFpuUploadErrors([missingDetails], [78])).toEqual([
      {
        draftAccountId: 101,
        name: null,
        error: null,
        ticketNumber: null,
        issuingAuthority: null,
        businessUnitName: null,
      },
    ]);
    expect(mapFinesFpuUploadErrors([], [78])).toEqual([]);
  });

  it('returns only failed fixed penalties in eligible units, including those requiring further action', () => {
    const resolved = { ...draft, draft_account_id: 102, account_status: 'Publishing Failure Resolved' };
    const otherUnit = { ...draft, draft_account_id: 103, business_unit_id: 34 };
    const fine = { ...draft, draft_account_id: 104, account_type: 'Fine' };
    const needsAction = { ...draft, account_status: 'PUBLISHING_FAILED', status_message: 'Further action required' };

    expect(mapFinesFpuUploadErrors([resolved, otherUnit, fine, needsAction], [78])).toEqual([
      expect.objectContaining({ draftAccountId: 101, error: 'Further action required' }),
    ]);
  });
});

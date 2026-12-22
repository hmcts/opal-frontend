import { describe, expect, it } from 'vitest';
import { buildFinesFpuResolutionPayload } from './fines-fpu-build-resolution-payload.utils';

describe('buildFinesFpuResolutionPayload', () => {
  it('keeps the failure status and supplies the new history reason for further action', () => {
    expect(buildFinesFpuResolutionPayload('furtherAction', '  Awaiting a reply from the issuing authority.  ')).toEqual(
      {
        account_status: 'Publishing Failed',
        reason_text: 'Awaiting a reply from the issuing authority.',
      },
    );
  });

  it('records the supplied resolution note in the history entry', () => {
    expect(buildFinesFpuResolutionPayload('resolved', '  Ticket corrected  ')).toEqual({
      account_status: 'Publishing Failure Resolved',
      reason_text: 'Ticket corrected',
    });
  });

  it('resolves the failure when the optional note is empty', () => {
    expect(buildFinesFpuResolutionPayload('resolved', '   ')).toEqual({
      account_status: 'Publishing Failure Resolved',
      reason_text: null,
    });
  });
});

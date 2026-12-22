import { TestBed } from '@angular/core/testing';
import { DateService } from '@hmcts/opal-frontend-common/services/date-service';
import { beforeEach, describe, expect, it } from 'vitest';
import { IFinesFpuTicket } from '../../../interfaces/fines-fpu-ticket.interface';
import { FINES_FPU_TICKET_MOCK } from '../../../mocks/fines-fpu-ticket.mock';
import { buildFinesFpuTicketHistory } from './fines-fpu-ticket-history.utils';

describe('buildFinesFpuTicketHistory', () => {
  let draft: IFinesFpuTicket;
  let dates: DateService;

  beforeEach(() => {
    draft = structuredClone(FINES_FPU_TICKET_MOCK);
    dates = TestBed.inject(DateService);
  });

  it('keeps reasons with their recorded status and skips null entries when identifying a follow-up', () => {
    const original = FINES_FPU_TICKET_MOCK.timeline_data[0];
    draft.timeline_data = [
      original,
      null,
      { ...original, status: 'PUBLISHING_FAILED', reason_text: 'Awaiting reply' },
      { ...original, status: 'PUBLISHING_FAILURE_RESOLVED', reason_text: 'Closed' },
    ];

    const { currentFailure, entries } = buildFinesFpuTicketHistory(draft, dates);

    expect(currentFailure).toBeNull();
    expect(entries.map(({ title, reason, error }) => ({ title, reason, error }))).toEqual([
      { title: 'Resolved – no further action required', reason: 'Closed', error: null },
      { title: 'Further action required', reason: 'Awaiting reply', error: null },
      { title: 'Ticket not processed', reason: 'Duplicate ticket', error: null },
    ]);
  });

  it('uses the full timestamp and additional system error for the current date-only failure', () => {
    draft.account_status_date = '2026-05-05T13:15:00';
    draft.status_message = 'Processing stopped';

    const { entries } = buildFinesFpuTicketHistory(draft, dates);

    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      title: 'Ticket not processed',
      reason: 'Duplicate ticket',
      error: 'Processing stopped',
      timestamp: draft.account_status_date,
      date: '05 May 2026 at 13:15',
    });
  });

  it('shows a current processing failure separately when the timeline has no matching event', () => {
    draft.timeline_data = null;
    draft.account_status_date = null;

    expect(buildFinesFpuTicketHistory(draft, dates)).toEqual({
      currentFailure: { title: 'Ticket not processed', message: 'Duplicate ticket', timestamp: null, date: null },
      entries: [],
    });
  });

  it('keeps the original failure separate when the first caseworker note repeats the error on a later day', () => {
    const original = FINES_FPU_TICKET_MOCK.timeline_data[0];
    draft.timeline_data = [
      { ...original, status: 'Created', reason_text: null },
      null,
      {
        status: 'PUBLISHING_FAILED',
        status_date: '2026-05-06',
        username: 'Caseworker',
        reason_text: 'Duplicate ticket',
      },
    ];

    const { entries, currentFailure } = buildFinesFpuTicketHistory(draft, dates);

    expect(entries[0]).toMatchObject({
      title: 'Further action required',
      user: 'Caseworker',
      timestamp: '2026-05-06',
      reason: 'Duplicate ticket',
      error: null,
    });
    expect(currentFailure).toMatchObject({
      title: 'Ticket not processed',
      message: 'Duplicate ticket',
      timestamp: draft.account_status_date,
    });
  });

  it('keeps a note quoting the service error code with the caseworker, even on the day of the failure', () => {
    draft.account_status_date = '2026-05-05';
    const note = 'Duplicate ticket Error code: [TEST-123] – requested a correction';
    draft.timeline_data = [
      { status: 'Publishing Failed', status_date: '2026-05-05T12:00:00', username: 'Caseworker', reason_text: note },
    ];

    const { entries, currentFailure } = buildFinesFpuTicketHistory(draft, dates);

    expect(entries[0]).toMatchObject({ title: 'Further action required', reason: note, error: null });
    expect(currentFailure).toMatchObject({ message: 'Duplicate ticket', timestamp: null, date: null });
  });

  it('preserves the caseworker note when the service omits its processing message', () => {
    delete draft.status_message;
    draft.timeline_data = [
      { status: 'Publishing Failed', status_date: '2026-05-05', username: 'Caseworker', reason_text: 'Awaiting reply' },
    ];

    const { entries, currentFailure } = buildFinesFpuTicketHistory(draft, dates);

    expect(entries[0]).toMatchObject({ title: 'Further action required', reason: 'Awaiting reply', error: null });
    expect(currentFailure).toMatchObject({ title: 'Ticket not processed', message: null, timestamp: null });
  });

  it.each(['Duplicate ticket', 'Duplicate ticket Error code: [TEST-123]'])(
    'recognises a processing error recorded under the publishing user (%s)',
    (reason) => {
      draft.timeline_data = [{ ...FINES_FPU_TICKET_MOCK.timeline_data[0], username: 'Publisher', reason_text: reason }];

      const { entries, currentFailure } = buildFinesFpuTicketHistory(draft, dates);

      expect(currentFailure).toBeNull();
      expect(entries[0]).toMatchObject({ title: 'Ticket not processed', reason, error: null });
    },
  );

  it('preserves an unrecognised recorded status without adding a failure', () => {
    draft.account_status = 'Submitted';
    draft.timeline_data = [{ ...FINES_FPU_TICKET_MOCK.timeline_data[0], status: 'Submitted', reason_text: null }];

    const { currentFailure, entries } = buildFinesFpuTicketHistory(draft, dates);

    expect(currentFailure).toBeNull();
    expect(entries[0]).toMatchObject({ title: 'Submitted', reason: null, error: null });
  });
});

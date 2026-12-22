import { DateService } from '@hmcts/opal-frontend-common/services/date-service';
import { OPAL_FINES_DRAFT_ACCOUNT_STATUSES } from '@services/fines/opal-fines-service/constants/opal-fines-draft-account-statues.constant';
import { IFinesMacAccountTimelineData } from '../../../../fines-mac/services/fines-mac-payload/interfaces/fines-mac-payload-account-timeline-data.interface';
import { IFinesFpuTicket } from '../../../interfaces/fines-fpu-ticket.interface';
import { isFinesFpuPublishingFailure } from '../../../utils/fines-fpu-publishing-failure.utils';
import { formatTicketDate } from './fines-fpu-ticket-date.utils';

const failureTitle = 'Ticket not processed';
const furtherActionTitle = 'Further action required';

/** The publishing service records its message verbatim or appends an operation's error code to it. */
function matchesProcessingMessage(reason: string | null, message: string | null): boolean {
  return (
    !!message && (reason === message || reason?.replace(/ Error code: (?:\[[^\]\r\n]+\]|[\w-]+)$/u, '') === message)
  );
}

/** Compares API dates at their supplied precision without treating a date-only status as an exact midnight. */
function statusPredatesEntry(dates: DateService, statusDate: string | null, entryDate: string): boolean {
  if (!statusDate) return false;
  const status = dates.getFromIso(statusDate);
  const latestStatusTime = statusDate.includes('T') ? status : status.endOf('day');
  return latestStatusTime < dates.getFromIso(entryDate);
}

/**
 * Distinguishes the original publishing failure from a follow-up that keeps the draft in the same failed status.
 *
 * @param entry - Recorded status, actor and reason. A caseworker follow-up always has a note.
 * @param previousStatus - Status of the immediately preceding entry in the API's chronological order.
 * @param draft - Supplies the processing error and current status date separately from the timeline.
 * @param dates - Opal date service for comparing recorded timestamps.
 * @returns The resolution or processing title, falling back to the status supplied by the API.
 */
function historyTitle(
  entry: IFinesMacAccountTimelineData,
  previousStatus: string | undefined,
  draft: IFinesFpuTicket,
  dates: DateService,
) {
  const { status, username, reason_text } = entry;
  if (isFinesFpuPublishingFailure(status)) {
    if (isFinesFpuPublishingFailure(previousStatus)) return furtherActionTitle;
    if (!reason_text) return failureTitle;
    if (statusPredatesEntry(dates, draft.account_status_date, entry.status_date)) return furtherActionTitle;
    const processingFailure =
      username === 'System' || matchesProcessingMessage(reason_text, draft.status_message ?? null);
    return processingFailure ? failureTitle : furtherActionTitle;
  }
  if (status === OPAL_FINES_DRAFT_ACCOUNT_STATUSES.publishFailureResolved || status === 'PUBLISHING_FAILURE_RESOLVED') {
    return 'Resolved – no further action required';
  }
  return status;
}

/**
 * Presents recorded events newest first, ignoring null slots when identifying successive failures.
 * A current processing failure without a matching event is displayed separately from the history.
 *
 * @param draft - Selected draft and its timeline in the order recorded by the service.
 * @param dates - Opal date service for displaying the precision supplied by each entry.
 * @returns The recorded entries and any current failure held outside the timeline.
 */
export function buildFinesFpuTicketHistory(draft: IFinesFpuTicket, dates: DateService) {
  const timeline = draft.timeline_data?.filter((entry) => entry !== null) ?? [];
  const message = draft.status_message || null;
  const chronological = timeline.map((entry, index) => ({
    id: index,
    title: historyTitle(entry, timeline[index - 1]?.status, draft, dates),
    timestamp: entry.status_date,
    user: entry.username,
    reason: entry.reason_text,
    error: null as string | null,
  }));
  const firstNote = chronological.find((entry) => entry.title === furtherActionTitle);
  const entries = chronological.reverse();
  const failure = entries.find((entry) => entry.title === failureTitle);
  if (failure) {
    failure.error = matchesProcessingMessage(failure.reason, message) ? null : message;
    // A date-only entry can use the more precise timestamp of the same current failure.
    if (failure === entries[0] && draft.account_status_date?.startsWith(failure.timestamp + 'T')) {
      failure.timestamp = draft.account_status_date;
    }
  }
  let currentFailure = null;
  if (!failure && isFinesFpuPublishingFailure(draft.account_status)) {
    // Saving a note can advance the draft's status date. Keep that timestamp off the original failure.
    const timestamp =
      !firstNote || statusPredatesEntry(dates, draft.account_status_date, firstNote.timestamp)
        ? draft.account_status_date
        : null;
    currentFailure = { title: failureTitle, message, timestamp, date: formatTicketDate(dates, timestamp) };
  }
  return {
    currentFailure,
    entries: entries.map((entry) => ({ ...entry, date: formatTicketDate(dates, entry.timestamp) })),
  };
}

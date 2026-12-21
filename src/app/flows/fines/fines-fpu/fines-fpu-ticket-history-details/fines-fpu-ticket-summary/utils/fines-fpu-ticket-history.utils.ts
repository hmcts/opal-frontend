import { DateService } from '@hmcts/opal-frontend-common/services/date-service';
import { OPAL_FINES_DRAFT_ACCOUNT_STATUSES } from '@services/fines/opal-fines-service/constants/opal-fines-draft-account-statues.constant';
import { IFinesFpuTicket } from '../../../interfaces/fines-fpu-ticket.interface';
import { isFinesFpuPublishingFailure } from '../../../utils/fines-fpu-publishing-failure.utils';
import { formatTicketDate } from './fines-fpu-ticket-date.utils';

const failureTitle = 'Ticket not processed';

/**
 * Distinguishes the original publishing failure from a follow-up that keeps the draft in the same failed status.
 *
 * @param status - Status recorded on this timeline entry.
 * @param previousStatus - Status of the immediately preceding entry in the API's chronological order.
 * @returns The resolution or processing title, falling back to the status supplied by the API.
 */
function historyTitle(status: string, previousStatus?: string) {
  if (isFinesFpuPublishingFailure(status)) {
    return isFinesFpuPublishingFailure(previousStatus) ? 'Further action required' : failureTitle;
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
  const entries = timeline
    .map((entry, index) => ({
      id: index,
      title: historyTitle(entry.status, timeline[index - 1]?.status),
      timestamp: entry.status_date,
      user: entry.username,
      reason: entry.reason_text,
      error: null as string | null,
    }))
    .reverse();
  const message = draft.status_message || null;
  const failure = entries.find((entry) => entry.title === failureTitle);
  if (failure) {
    failure.error = message && !failure.reason?.includes(message) ? message : null;
    // A date-only entry can use the more precise timestamp of the same current failure.
    if (failure === entries[0] && draft.account_status_date?.startsWith(failure.timestamp + 'T')) {
      failure.timestamp = draft.account_status_date;
    }
  }
  const currentFailure =
    !failure && isFinesFpuPublishingFailure(draft.account_status)
      ? {
          title: failureTitle,
          message,
          timestamp: draft.account_status_date,
          date: formatTicketDate(dates, draft.account_status_date),
        }
      : null;
  return {
    currentFailure,
    entries: entries.map((entry) => ({ ...entry, date: formatTicketDate(dates, entry.timestamp) })),
  };
}

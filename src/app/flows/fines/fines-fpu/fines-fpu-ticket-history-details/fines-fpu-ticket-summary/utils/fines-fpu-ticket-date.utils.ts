import { DateService } from '@hmcts/opal-frontend-common/services/date-service';

/**
 * Preserves the precision of the supplied date. Only timestamps include a time of day in the summary.
 *
 * @param dateService - Opal date service used to parse the API value.
 * @param value - ISO date or timestamp from the selected draft.
 * @returns The date formatted for display in English (UK), or null for a missing or invalid date.
 */
export function formatTicketDate(dateService: DateService, value?: string | null): string | null {
  if (!value) return null;
  const parsed = dateService.getFromIso(value);
  if (!parsed.isValid) return null;
  const format = value.includes('T') ? "dd MMMM yyyy 'at' HH:mm" : 'dd MMMM yyyy';
  return parsed.setLocale('en-GB').toFormat(format);
}

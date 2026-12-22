import { IFinesFpuTicket } from '../../interfaces/fines-fpu-ticket.interface';

/** Recognises a company from either the defendant flag or the recorded account defendant type. */
export function isFinesFpuCompanyDefendant(draft: IFinesFpuTicket): boolean {
  return !!draft.account.defendant.company_flag || draft.account.defendant_type?.toLowerCase() === 'company';
}

/**
 * Formats an individual's title and names with an uppercase surname, or uses the stored company name.
 *
 * @param draft - Selected draft containing the defendant details and saved snapshot.
 * @returns The formatted name, falling back to the snapshot name, or null if neither is available.
 */
export function getFinesFpuTicketDefendantName(draft: IFinesFpuTicket): string | null {
  const { defendant } = draft.account;
  const savedName = draft.account_snapshot?.defendant_name || null;
  if (isFinesFpuCompanyDefendant(draft)) return defendant.company_name || savedName;
  if (!defendant.forenames && !defendant.surname) return savedName;
  return [defendant.title, defendant.forenames, defendant.surname?.toUpperCase()].filter(Boolean).join(' ');
}

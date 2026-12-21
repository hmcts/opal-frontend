import { DateService } from '@hmcts/opal-frontend-common/services/date-service';
import { FINES_MAC_DEFENDANT_TYPES } from '../../../../fines-mac/constants/fines-mac-defendant-types';
import { IFinesFpuTicket } from '../../../interfaces/fines-fpu-ticket.interface';
import { isFinesFpuCompanyDefendant } from '../../utils/fines-fpu-ticket-defendant.utils';
import { FINES_FPU_TICKET_ENTRY_TYPES } from '../constants/fines-fpu-ticket-entry-types.constant';
import { IFinesFpuTicketReferences } from '../interfaces/fines-fpu-ticket-references.interface';
import { formatTicketDate } from './fines-fpu-ticket-date.utils';

/**
 * Uses the date of birth to distinguish adult and youth defendants when the draft records the combined type.
 *
 * @param draft - Selected draft containing the defendant type and date of birth.
 * @param dateService - Opal date service used to calculate the defendant's age.
 * @returns The applicable display label, falling back to the stored type for an unrecognised value.
 */
function defendantType(draft: IFinesFpuTicket, dateService: DateService) {
  const { defendant_type: type, defendant } = draft.account;
  if (type === 'adultOrYouthOnly' && defendant.dob) {
    const age = dateService.calculateAge(defendant.dob, 'yyyy-MM-dd');
    if (Number.isFinite(age)) return age >= 18 ? 'Adult' : 'Youth';
  }
  const types: Readonly<Record<string, string>> = { ...FINES_MAC_DEFENDANT_TYPES };
  return types[type ?? ''] ?? type;
}

/**
 * Prepares a summary row for the monetary, multiline text and missing-value displays.
 *
 * @param label - Field name shown in the summary list.
 * @param value - Monetary amount, text lines or an absent draft value.
 * @returns The label with a numeric amount or the non-empty text lines to display.
 */
function row(label: string, value: string | string[] | number | null | undefined) {
  const lines = Array.isArray(value) ? value : [value];
  return {
    label,
    amount: typeof value === 'number' ? value : null,
    lines: lines.filter((line): line is string => typeof line === 'string' && line.length > 0),
  };
}

/**
 * Combines ticket details with the first offence and its first imposition for the offence card.
 *
 * @param draft - Selected fixed penalty draft.
 * @param offenceName - Resolved offence description and code, when available.
 * @param dates - Opal date service for the notice and offence dates.
 * @returns The offence rows in the order shown on the summary.
 */
function offenceRows(draft: IFinesFpuTicket, offenceName: string | null, dates: DateService) {
  const ticket = draft.account.fp_ticket_detail;
  const offence = draft.account.offences?.[0];
  const offenceType = ticket?.fp_registration_number ? 'Vehicle' : 'Non-vehicle';
  return [
    row('Notice number', ticket?.notice_number),
    row('Offence type', ticket ? offenceType : null),
    row('Registration number', ticket?.fp_registration_number),
    row('Driving licence number', ticket?.fp_driving_licence_number),
    row('Notice to owner or hirer number (NTO/NTH)', ticket?.notice_to_owner_hirer),
    row('Date notice to owner was issued', formatTicketDate(dates, ticket?.date_of_issue)),
    row('Date of offence', formatTicketDate(dates, offence?.date_of_sentence)),
    row('Offence code', offenceName),
    row('Time of offence', ticket?.time_of_issue),
    row('Place of offence', ticket?.place_of_offence),
    row('Amount imposed', offence?.impositions?.[0]?.amount_imposed),
  ];
}

/**
 * Builds the account, court, defendant and offence cards using the ticket number supplied in the snapshot.
 *
 * @param draft - Selected fixed penalty draft with its account and snapshot.
 * @param references - Business unit, court and offence labels currently available for this draft.
 * @param dates - Opal date service for formatting dates and determining the defendant type.
 * @returns The ordered cards with individual or company details appropriate to the defendant.
 */
export function buildFinesFpuTicketSections(
  draft: IFinesFpuTicket,
  references: IFinesFpuTicketReferences,
  dates: DateService,
) {
  const account = draft.account;
  const ticketNumber = draft.account_snapshot?.ticket_number;
  const person = account.defendant;
  const isCompany = isFinesFpuCompanyDefendant(draft);
  const address = [
    person.address_line_1,
    person.address_line_2,
    person.address_line_3,
    person.address_line_4,
    person.address_line_5,
    person.post_code,
  ].filter((line): line is string => !!line);
  const nameRows = isCompany
    ? [row('Company name', person.company_name)]
    : [
        row('Title', person.title),
        row('First names', person.forenames),
        row('Last name', person.surname),
        row('Date of birth', formatTicketDate(dates, person.dob)),
      ];
  return [
    {
      id: 'ticket-account',
      title: '',
      rows: [
        row('Entry type', FINES_FPU_TICKET_ENTRY_TYPES[account.originator_type ?? ''] ?? account.originator_type),
        row('Business unit', references.businessUnit),
        row('Defendant type', defendantType(draft, dates)),
      ],
    },
    {
      id: 'ticket-court',
      title: 'Issuing authority and court details',
      rows: [
        row('Issuing authority', draft.account_snapshot?.issuing_authority || account.originator_name),
        row('Ticket number', ticketNumber?.trim() ? ticketNumber : null),
        row('Enforcement court', references.court),
      ],
    },
    {
      id: 'ticket-defendant',
      title: isCompany ? 'Company details' : 'Personal details',
      rows: [...nameRows, row('Address', address)],
    },
    { id: 'ticket-offence', title: 'Offence details', rows: offenceRows(draft, references.offence, dates) },
  ];
}

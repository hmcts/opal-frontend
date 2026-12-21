import { TestBed } from '@angular/core/testing';
import { DateService } from '@hmcts/opal-frontend-common/services/date-service';
import { beforeEach, describe, expect, it } from 'vitest';
import { IFinesFpuTicket } from '../../../interfaces/fines-fpu-ticket.interface';
import { FINES_FPU_TICKET_MOCK } from '../../../mocks/fines-fpu-ticket.mock';
import { buildFinesFpuTicketSections } from './fines-fpu-ticket-summary-sections.utils';

describe('buildFinesFpuTicketSections', () => {
  const references = { businessUnit: 'Example unit', court: 'Example court (12)', offence: 'Example offence (TEST)' };
  let draft: IFinesFpuTicket;
  let dates: DateService;

  beforeEach(() => {
    draft = structuredClone(FINES_FPU_TICKET_MOCK);
    dates = TestBed.inject(DateService);
  });

  it('orders the cards and uses snapshot identifiers alongside the resolved reference labels', () => {
    draft.account.originator_type = 'TFO';
    draft.account_snapshot = {
      ...FINES_FPU_TICKET_MOCK.account_snapshot,
      issuing_authority: 'Snapshot authority',
      ticket_number: ' 001/aB-2 ',
    };
    const sections = buildFinesFpuTicketSections(draft, references, dates);

    expect(sections.map(({ id }) => id)).toEqual([
      'ticket-account',
      'ticket-court',
      'ticket-defendant',
      'ticket-offence',
    ]);
    const [account, court, , offence] = sections;
    expect(account.rows).toContainEqual({
      label: 'Entry type',
      amount: null,
      lines: ['Transfer in (from another business unit)'],
    });
    expect(account.rows).toContainEqual({ label: 'Business unit', amount: null, lines: [references.businessUnit] });
    expect(court.rows).toEqual([
      { label: 'Issuing authority', amount: null, lines: ['Snapshot authority'] },
      { label: 'Ticket number', amount: null, lines: [' 001/aB-2 '] },
      { label: 'Enforcement court', amount: null, lines: [references.court] },
    ]);
    expect(offence.rows).toContainEqual({ label: 'Offence code', amount: null, lines: [references.offence] });
  });

  it('falls back to the account issuing authority and leaves an absent ticket number empty', () => {
    draft.account_snapshot = null;
    draft.account.originator_name = 'Account authority';
    draft.account.prosecutor_case_reference = 'TEST-1';
    const [, court] = buildFinesFpuTicketSections(draft, { ...references, court: null }, dates);

    expect(court.rows).toEqual([
      { label: 'Issuing authority', amount: null, lines: ['Account authority'] },
      { label: 'Ticket number', amount: null, lines: [] },
      { label: 'Enforcement court', amount: null, lines: [] },
    ]);
  });

  it('includes only the company name and non-empty address lines for a company', () => {
    draft.account.defendant_type = 'Company';
    draft.account.defendant = {
      ...draft.account.defendant,
      company_name: 'Example Company',
      address_line_1: 'Example building',
      address_line_2: null,
      address_line_3: '',
      address_line_4: 'Example town',
      address_line_5: null,
      post_code: null,
    };
    const [, , defendant] = buildFinesFpuTicketSections(draft, references, dates);

    expect(defendant.title).toBe('Company details');
    expect(defendant.rows).toEqual([
      { label: 'Company name', amount: null, lines: ['Example Company'] },
      { label: 'Address', amount: null, lines: ['Example building', 'Example town'] },
    ]);
  });

  it('shows zero as an imposed amount and retains the original labels for unknown account codes', () => {
    draft.account.originator_type = 'Legacy entry';
    draft.account.defendant_type = 'Legacy defendant';
    draft.account.offences = [
      {
        offence_id: 1,
        date_of_sentence: null,
        imposing_court_id: null,
        impositions: [
          { result_id: 'FO', amount_imposed: 0, amount_paid: null, major_creditor_id: null, minor_creditor: null },
        ],
      },
    ];
    const [account, , , offence] = buildFinesFpuTicketSections(draft, references, dates);

    expect(account.rows).toContainEqual({ label: 'Entry type', amount: null, lines: ['Legacy entry'] });
    expect(account.rows).toContainEqual({ label: 'Defendant type', amount: null, lines: ['Legacy defendant'] });
    expect(offence.rows).toContainEqual({ label: 'Amount imposed', amount: 0, lines: [] });
  });
});

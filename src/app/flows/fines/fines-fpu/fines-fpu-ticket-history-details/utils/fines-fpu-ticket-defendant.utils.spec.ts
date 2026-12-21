import { beforeEach, describe, expect, it } from 'vitest';
import { IFinesFpuTicket } from '../../interfaces/fines-fpu-ticket.interface';
import { FINES_FPU_TICKET_MOCK } from '../../mocks/fines-fpu-ticket.mock';
import { getFinesFpuTicketDefendantName, isFinesFpuCompanyDefendant } from './fines-fpu-ticket-defendant.utils';

describe('ticket defendant details', () => {
  let draft: IFinesFpuTicket;

  beforeEach(() => {
    draft = structuredClone(FINES_FPU_TICKET_MOCK);
  });

  it('formats an individual name using the available parts and an uppercase surname', () => {
    expect(isFinesFpuCompanyDefendant(draft)).toBe(false);
    expect(getFinesFpuTicketDefendantName(draft)).toBe('Mr Alex EXAMPLE');
    draft.account.defendant.title = null;
    draft.account.defendant.surname = null;
    expect(getFinesFpuTicketDefendantName(draft)).toBe('Alex');
  });

  it.each([
    { flag: true, type: null },
    { flag: false, type: 'Company' },
  ])('uses the registered company name when the flag is $flag and type is $type', ({ flag, type }) => {
    draft.account.defendant.company_flag = flag;
    draft.account.defendant_type = type;
    draft.account.defendant.company_name = 'Example Company Ltd';
    expect(isFinesFpuCompanyDefendant(draft)).toBe(true);
    expect(getFinesFpuTicketDefendantName(draft)).toBe('Example Company Ltd');

    draft.account.defendant.company_name = null;
    expect(getFinesFpuTicketDefendantName(draft)).toBe('EXAMPLE, Alex');
  });

  it('falls back to the snapshot for an unnamed person and returns null when both names are missing', () => {
    draft.account.defendant_type = null;
    draft.account.defendant.forenames = null;
    draft.account.defendant.surname = null;
    expect(getFinesFpuTicketDefendantName(draft)).toBe('EXAMPLE, Alex');
    draft.account_snapshot = null;
    expect(getFinesFpuTicketDefendantName(draft)).toBeNull();
  });
});

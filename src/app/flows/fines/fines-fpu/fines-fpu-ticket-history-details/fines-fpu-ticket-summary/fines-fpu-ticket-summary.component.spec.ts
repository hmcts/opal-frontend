import { TestBed } from '@angular/core/testing';
import { OPAL_FINES_BUSINESS_UNIT_NON_SNAKE_CASE_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-business-unit-non-snake-case.mock';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { EMPTY, of, Subject, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { IFinesFpuTicket } from '../../interfaces/fines-fpu-ticket.interface';
import { FINES_MAC_PAYLOAD_ADD_ACCOUNT_FIXED_PENALTY_MOCK } from '../../../fines-mac/services/fines-mac-payload/mocks/fines-mac-payload-add-account-fixed-penalty.mock';
import { FinesFpuTicketSummaryComponent } from './fines-fpu-ticket-summary.component';

describe('FinesFpuTicketSummaryComponent', () => {
  let draft: IFinesFpuTicket;
  const getCourts = vi.fn<OpalFines['getCourts']>();
  const getOffenceById = vi.fn<OpalFines['getOffenceById']>();
  const getBusinessUnitById = vi.fn<OpalFines['getBusinessUnitById']>();

  const render = async () => {
    const fixture = TestBed.createComponent(FinesFpuTicketSummaryComponent);
    fixture.componentRef.setInput('draft', draft);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return { element: fixture.nativeElement as HTMLElement, fixture };
  };

  beforeEach(() => {
    vi.resetAllMocks();
    draft = {
      ...structuredClone(FINES_MAC_PAYLOAD_ADD_ACCOUNT_FIXED_PENALTY_MOCK),
      draft_account_id: 102,
      version: '"1"',
    };
    draft.account_snapshot = {
      business_unit_name: 'Example area',
      account_type: 'Fixed Penalty',
      created_date: '',
      date_of_birth: '',
      submitted_by: '',
      submitted_by_name: '',
      defendant_name: 'Saved name',
    };
    draft.account.enforcement_court_id = '40';
    getCourts.mockReturnValue(
      of({
        count: 1,
        refData: [
          {
            court_id: 40,
            court_code: 8,
            name: 'Example court',
            name_cy: null,
            national_court_code: null,
            business_unit_id: 61,
          },
        ],
      }),
    );
    getOffenceById.mockReturnValue(
      of({
        offenceId: 12345,
        cjsCode: 'EX00001',
        offenceTitle: 'Example offence',
        businessUnitId: 61,
        dateUsedFrom: '',
        dateUsedTo: null,
        offenceOas: '',
        offenceOasCy: null,
        offenceTitleCy: null,
      }),
    );
    TestBed.configureTestingModule({
      imports: [FinesFpuTicketSummaryComponent],
      providers: [
        {
          provide: OpalFines,
          useValue: {
            getCourts,
            getCourtPrettyName: OpalFines.prototype.getCourtPrettyName,
            getOffenceById,
            getBusinessUnitById,
          },
        },
        { provide: GlobalStore, useValue: { featureFlags: () => ({}) } },
      ],
    });
  });

  it('displays the selected defendant, reference descriptions, personal details and fixed penalty fields', async () => {
    draft.account.defendant.address_line_5 = 'Example county';
    draft.account.originator_type = 'TFO';
    const { element } = await render();
    expect(element.querySelector('h1')?.textContent).toBe('Dr Alice WILLIAMS');
    expect(getCourts).toHaveBeenCalledExactlyOnceWith(61);
    expect(getOffenceById).toHaveBeenCalledExactlyOnceWith(12345);
    expect(getBusinessUnitById).not.toHaveBeenCalled();
    const value = (label: string) =>
      [...element.querySelectorAll('dt')]
        .find((cell) => cell.textContent?.trim() === label)
        ?.nextElementSibling?.textContent?.trim();
    expect(value('Entry type')).toBe('Transfer in (from another business unit)');
    expect(value('Business unit')).toBe('Example area');
    expect(value('Defendant type')).toBe('Adult');
    expect(value('Issuing authority')).toBe('Crown Prosecution Service');
    expect(value('Enforcement court')).toBe('Example court (8)');
    expect(value('Date of birth')).toBe('15 May 1985');
    expect(value('Address')).toContain('Example county');
    expect(value('Notice number')).toBe('12345');
    expect(value('Offence type')).toBe('Vehicle');
    expect(value('Offence code')).toBe('Example offence (EX00001)');
    expect(value('Amount imposed')).toContain('£100.55');
    expect(value('Time of offence')).toBe('10:12');
  });

  it('uses the explicit ticket number and issuing authority shown in the Upload errors list when available', async () => {
    draft.account_snapshot!.ticket_number = '001/aB-2';
    draft.account_snapshot!.issuing_authority = 'Example issuing authority';
    const { element } = await render();
    expect(element.textContent).toContain('001/aB-2');
    expect(element.textContent).toContain('Example issuing authority');
    expect(element.textContent).not.toContain(draft.account.prosecutor_case_reference);
  });

  it.each([undefined, null, '', '   '])(
    'shows the missing-value indicator for a blank or absent ticket number (%s)',
    async (ticketNumber) => {
      draft.account_snapshot!.ticket_number = ticketNumber;
      const { element } = await render();
      const label = [...element.querySelectorAll('dt')].find((term) => term.textContent?.trim() === 'Ticket number');
      expect(label?.nextElementSibling?.querySelector('app-fines-not-provided')).toBeTruthy();
    },
  );

  it('shows recorded events newest first and keeps follow-up notes with their status across a null entry', async () => {
    const event = { username: 'Example user', status_date: '2026-05-05', reason_text: null };
    draft.timeline_data = [
      { ...event, status: 'Created', status_date: '2026-05-04T09:05:00' },
      { ...event, status: 'Publishing Failed', reason_text: 'Example failure. Error code: TEST' },
      null,
      { ...event, status: 'PUBLISHING_FAILED', reason_text: 'Follow up requested' },
      { ...event, status: 'Publishing Failure Resolved', reason_text: 'Completed' },
    ];
    draft.status_message = 'Example failure.';
    const { element } = await render();
    expect([...element.querySelectorAll('.moj-timeline__title')].map((node) => node.textContent)).toEqual([
      'Resolved – no further action required',
      'Further action required',
      'Ticket not processed',
      'Created',
    ]);
    const dates = [...element.querySelectorAll('.moj-timeline__date')].map((node) => node.textContent);
    expect(dates[0]).toBe('05 May 2026');
    expect(dates[3]).toBe('04 May 2026 at 09:05');
    expect(element.querySelectorAll('.moj-timeline__description')[1]?.textContent).toBe('Follow up requested');
    expect(element.querySelectorAll('.moj-timeline__item')[3].querySelector('.moj-timeline__description')).toBeNull();
    expect(element.textContent?.match(/Example failure\./g)).toHaveLength(1);
  });

  it('retains a system error outside the timeline and shows company and incomplete ticket information', async () => {
    draft.account.defendant.company_flag = true;
    draft.account.defendant.company_name = 'Example Company';
    draft.account.defendant_type = 'company';
    draft.account.fp_ticket_detail = null;
    draft.account.enforcement_court_id = null;
    draft.account.offences = null;
    draft.timeline_data = [];
    draft.account_status = 'Publishing Failed';
    draft.account_status_date = '2026-06-15T10:45:00';
    draft.status_message = 'File contained a duplicate ticket';
    const { element } = await render();
    expect(element.querySelector('h1')?.textContent).toBe('Example Company');
    expect(element.textContent).toContain('Company details');
    expect(element.textContent).not.toContain('Personal details');
    expect(element.querySelectorAll('.moj-timeline__item')).toHaveLength(0);
    expect(element.querySelector('h2')?.textContent).toBe('Ticket not processed');
    expect(element.textContent).toContain(draft.status_message);
    expect(element.querySelector('time')?.getAttribute('datetime')).toBe(draft.account_status_date);
    expect(element.querySelector('.moj-timeline__byline')).toBeNull();
    expect(element.querySelector('app-fines-not-provided')).toBeTruthy();
    expect(getCourts).not.toHaveBeenCalled();
    expect(getOffenceById).not.toHaveBeenCalled();
  });

  it('attaches a separate system message and the current failure time to a date-only failure event', async () => {
    draft.account_status = 'PUBLISHING_FAILED';
    draft.account_status_date = '2026-06-15T10:45:00';
    draft.timeline_data = [
      { status: 'Publishing Failed', username: 'Example user', reason_text: null, status_date: '2026-06-15' },
    ];
    draft.status_message = 'Example system error';
    const { element } = await render();
    expect(element.querySelector('.moj-timeline__description')?.textContent).toBe(draft.status_message);
    expect(element.querySelector('.moj-timeline__date')?.textContent).toBe('15 June 2026 at 10:45');
    expect(element.querySelectorAll('.moj-timeline__item')).toHaveLength(1);
  });

  it('displays the known error without inventing dates, names or a defendant type on a partial upload', async () => {
    draft.timeline_data = null;
    draft.account_status = 'PUBLISHING_FAILED';
    draft.account_status_date = null;
    draft.status_message = 'Unrecognised notice number';
    draft.account.defendant_type = null;
    draft.account.defendant.forenames = null;
    draft.account.defendant.title = null;
    const { element } = await render();
    expect(element.querySelector('.moj-timeline__item')).toBeNull();
    expect(element.querySelector('h2')?.textContent).toBe('Ticket not processed');
    expect(element.textContent).toContain(draft.status_message);
    expect(element.querySelector('time')).toBeNull();
    expect(element.querySelector('h1')?.textContent).toBe('WILLIAMS');
    const typeRow = [...element.querySelectorAll('dt')].find((cell) => cell.textContent === 'Defendant type');
    expect(typeRow?.nextElementSibling?.querySelector('app-fines-not-provided')).toBeTruthy();
  });

  it('preserves available fields when reference data is absent or cannot be retrieved', async () => {
    draft.account_snapshot = null;
    draft.account.fp_ticket_detail!.fp_registration_number = null;
    draft.account.defendant.dob = 'invalid';
    getBusinessUnitById.mockReturnValue(EMPTY);
    getOffenceById.mockReturnValue(throwError(() => new Error('Reference lookup failed')));
    getCourts.mockReturnValue(of({ count: 0, refData: [] }));
    const { element, fixture } = await render();
    expect(fixture.componentInstance.settledDraft()).toBe(draft);
    expect(getBusinessUnitById).toHaveBeenCalledExactlyOnceWith(61);
    expect(element.textContent).toContain('Crown Prosecution Service');
    expect(element.textContent).toContain('Non-vehicle');
    expect(element.textContent).toContain('Adult or youth only');
    expect(element.textContent).not.toContain('Invalid DateTime');
  });

  it('uses business unit reference data when the snapshot is missing and displays a zero imposition', async () => {
    draft.account_snapshot = null;
    draft.account.defendant.dob = new Date().toISOString().slice(0, 10);
    draft.account.offences![0]!.impositions![0]!.amount_imposed = 0;
    getBusinessUnitById.mockReturnValue(of(OPAL_FINES_BUSINESS_UNIT_NON_SNAKE_CASE_MOCK));
    const { element } = await render();
    expect(element.textContent).toContain(OPAL_FINES_BUSINESS_UNIT_NON_SNAKE_CASE_MOCK.businessUnitName);
    expect(element.textContent).toContain('Youth');
    expect(element.textContent).toContain('£0.00');
  });

  it('shows a usable heading and returned status if historic fields are absent', async () => {
    draft.account_snapshot = null;
    draft.business_unit_id = null;
    draft.account.defendant_type = 'Company';
    draft.account.defendant.company_flag = false;
    draft.account.defendant.company_name = null;
    draft.account.originator_type = null;
    draft.timeline_data = [
      { status: 'PUBLISHING_FAILURE_RESOLVED', username: 'Example user', reason_text: null, status_date: '' },
    ];
    const { element } = await render();
    expect(element.querySelector('h1')?.textContent).toBe('Ticket history details');
    expect(element.textContent).toContain('Company details');
    expect(element.querySelector('.moj-timeline__title')?.textContent).toBe('Resolved – no further action required');
    expect(element.querySelector('.moj-timeline__date')).toBeNull();
    expect(getBusinessUnitById).not.toHaveBeenCalled();
  });

  it('renders the returned snapshot and readable stored court while a reference request is pending and cancels it on exit', async () => {
    draft.account.enforcement_court_id = 'Example legacy court';
    draft.account.defendant = { ...draft.account.defendant, title: 'Mr', forenames: null, surname: null, dob: null };
    const pending = new Subject<never>();
    getOffenceById.mockReturnValue(pending);
    const { element, fixture } = await render();
    expect(element.querySelector('h1')?.textContent).toBe('Saved name');
    expect(element.textContent).toContain('Example legacy court');
    expect(getCourts).not.toHaveBeenCalled();
    expect(pending.observed).toBe(true);
    fixture.destroy();
    expect(pending.observed).toBe(false);
  });
});

import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { lastValueFrom } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OPAL_FINES_PATHS } from '@services/fines/opal-fines-service/constants/opal-fines-paths.constant';
import { OPAL_FINES_BUSINESS_UNIT_NON_SNAKE_CASE_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-business-unit-non-snake-case.mock';
import { OPAL_FINES_COURT_REF_DATA_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-court-ref-data.mock';
import { OPAL_FINES_OFFENCE_DATA_NON_SNAKE_CASE_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-offence-data-non-snake-case.mock';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { IFinesFpuTicket } from '../../../interfaces/fines-fpu-ticket.interface';
import { FINES_FPU_TICKET_MOCK } from '../../../mocks/fines-fpu-ticket.mock';
import { loadFinesFpuTicketReferences } from './fines-fpu-ticket-references.utils';

describe('loadFinesFpuTicketReferences', () => {
  let draft: IFinesFpuTicket;
  let opalFines: OpalFines;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    opalFines = TestBed.inject(OpalFines);
    http = TestBed.inject(HttpTestingController);
    draft = structuredClone(FINES_FPU_TICKET_MOCK);
  });

  afterEach(() => http.verify());

  it('publishes each available label and completes after the final lookup', () => {
    draft.account_snapshot = null;
    draft.business_unit_id = 61;
    draft.account.enforcement_court_id = '1865';
    draft.account.offences = [
      { offence_id: 314441, impositions: null, imposing_court_id: null, date_of_sentence: null },
    ];
    const next = vi.fn();
    const complete = vi.fn();
    loadFinesFpuTicketReferences(draft, opalFines).subscribe({ next, complete });

    expect(next).toHaveBeenLastCalledWith({ businessUnit: null, court: null, offence: null });
    http.expectOne(`${OPAL_FINES_PATHS.businessUnitRefData}/61`).flush(OPAL_FINES_BUSINESS_UNIT_NON_SNAKE_CASE_MOCK);
    expect(next).toHaveBeenLastCalledWith({ businessUnit: 'Historical Debt', court: null, offence: null });
    http.expectOne(`${OPAL_FINES_PATHS.courtRefData}?business_unit=61`).flush(OPAL_FINES_COURT_REF_DATA_MOCK);
    expect(next).toHaveBeenLastCalledWith({
      businessUnit: 'Historical Debt',
      court: 'Historic Debt Database (101)',
      offence: null,
    });
    expect(complete).not.toHaveBeenCalled();
    http.expectOne(`${OPAL_FINES_PATHS.offencesRefData}/314441`).flush(OPAL_FINES_OFFENCE_DATA_NON_SNAKE_CASE_MOCK);
    expect(next).toHaveBeenLastCalledWith({
      businessUnit: 'Historical Debt',
      court: 'Historic Debt Database (101)',
      offence: 'ak test (AK123456)',
    });
    expect(complete).toHaveBeenCalledOnce();
  });

  it('retains saved labels when the offence lookup fails', async () => {
    draft.account.enforcement_court_id = 'Legacy court';
    draft.account.offences = [{ offence_id: 12, impositions: null, imposing_court_id: null, date_of_sentence: null }];
    const result = lastValueFrom(loadFinesFpuTicketReferences(draft, opalFines));
    http.expectOne(`${OPAL_FINES_PATHS.offencesRefData}/12`).flush(null, { status: 503, statusText: 'Unavailable' });
    await expect(result).resolves.toEqual({ businessUnit: 'Example unit', court: 'Legacy court', offence: null });
  });

  it('keeps a stored court ID when the business unit is missing', async () => {
    draft.business_unit_id = null;
    draft.account_snapshot = null;
    draft.account.enforcement_court_id = '123';
    await expect(lastValueFrom(loadFinesFpuTicketReferences(draft, opalFines))).resolves.toEqual({
      businessUnit: null,
      court: '123',
      offence: null,
    });
  });
});

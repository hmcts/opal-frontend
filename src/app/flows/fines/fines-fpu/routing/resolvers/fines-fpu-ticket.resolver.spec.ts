import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { EMPTY, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FINES_FPU_TICKET_MOCK } from '../../mocks/fines-fpu-ticket.mock';
import {
  FINES_FPU_PAYLOAD_DRAFT_ACCOUNT_SUMMARY_MOCK,
  FINES_FPU_PAYLOAD_USER_STATE_MOCK,
} from '../../services/mocks/fines-fpu-payload.mock';
import { finesFpuTicketResolver } from './fines-fpu-ticket.resolver';

@Component({ template: '' })
class ResolverDestinationComponent {}

describe('finesFpuTicketResolver', () => {
  const uploadsPath = 'fines/accounts/fixed-penalty-uploads';
  const detailsUrl = `/${uploadsPath}/ticket-history-details`;
  const uploadErrorsUrl = `/${uploadsPath}#upload-errors`;
  const id = FINES_FPU_TICKET_MOCK.draft_account_id;
  const ticketUrl = `${detailsUrl}?draftAccountId=${id}`;
  const ticket = { ...FINES_FPU_TICKET_MOCK, source: 'VPFPO' as const };
  let router: Router;
  const getDraftAccountById = vi.fn<OpalFines['getDraftAccountById']>();
  const getDraftAccounts = vi.fn<OpalFines['getDraftAccounts']>();
  const openTicket = () => router.navigateByUrl(ticketUrl);
  const resolvedTicket = () => router.routerState.snapshot.root.firstChild!.firstChild!.data['ticket'];

  beforeEach(() => {
    getDraftAccountById.mockReset().mockReturnValue(of(ticket));
    getDraftAccounts.mockReset().mockReturnValue(of({ count: 0, summaries: [] }));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          {
            path: uploadsPath,
            children: [
              {
                path: 'ticket-history-details',
                component: ResolverDestinationComponent,
                resolve: { ticket: finesFpuTicketResolver },
              },
              { path: '', component: ResolverDestinationComponent },
            ],
          },
          { path: 'error/internal-server', component: ResolverDestinationComponent },
        ]),
        { provide: OpalFines, useValue: { getDraftAccountById, getDraftAccounts } },
      ],
    });
    router = TestBed.inject(Router);
    TestBed.inject(GlobalStore).setUserState(FINES_FPU_PAYLOAD_USER_STATE_MOCK);
  });

  it.each([undefined, '', '0', '-1', '1e2', '1.5', '9007199254740993'])(
    'redirects a missing or invalid ticket ID (%s) before requesting a draft',
    async (draftAccountId) => {
      await router.navigate([detailsUrl], { queryParams: { draftAccountId } });
      expect(router.url).toBe(uploadErrorsUrl);
      expect(getDraftAccountById).not.toHaveBeenCalled();
    },
  );

  it.each([
    { account_status: 'Publishing Failure Resolved' },
    { account_status: null },
    { business_unit_id: null },
    { business_unit_id: 88 },
    { account_type: 'Fine' },
    { source: 'MAC' as const },
    { draft_account_id: 100 },
  ])('redirects an ineligible draft (%o) without a second request', async (override) => {
    getDraftAccountById.mockReturnValue(of({ ...ticket, ...override }));
    await openTicket();
    expect(router.url).toBe(uploadErrorsUrl);
    expect(getDraftAccounts).not.toHaveBeenCalled();
  });

  it('returns the selected VPFPO ticket and its version for the draft account ID', async () => {
    await openTicket();
    expect(resolvedTicket()).toEqual(ticket);
    expect(getDraftAccountById).toHaveBeenCalledExactlyOnceWith(id);
    expect(getDraftAccounts).not.toHaveBeenCalled();
  });

  it.each([true, false])(
    'checks membership in the filtered list for a ticket without a source (present=%s)',
    async (present) => {
      getDraftAccountById.mockReturnValue(of(FINES_FPU_TICKET_MOCK));
      const summaries = present ? [{ ...FINES_FPU_PAYLOAD_DRAFT_ACCOUNT_SUMMARY_MOCK, draft_account_id: id }] : [];
      getDraftAccounts.mockReturnValue(of({ count: summaries.length, summaries }));
      await openTicket();
      expect(getDraftAccounts).toHaveBeenCalledExactlyOnceWith({
        source: 'VPFPO',
        statuses: ['PUBLISHING_FAILED'],
        businessUnitIds: [78, 12, 90],
      });
      if (present) {
        expect(resolvedTicket()).toEqual(FINES_FPU_TICKET_MOCK);
      } else {
        expect(router.url).toBe(uploadErrorsUrl);
      }
    },
  );

  it('redirects to the standard error page when the version is missing', async () => {
    getDraftAccountById.mockReturnValue(of({ ...ticket, version: null }));
    await openTicket();
    expect(router.url).toBe('/error/internal-server');
  });

  it.each([EMPTY, throwError(() => new Error('Read unavailable'))])(
    'keeps the details route available without an editable ticket when a read is unsuccessful',
    async (read) => {
      getDraftAccountById.mockReturnValue(read);
      await openTicket();
      expect(router.url).toBe(ticketUrl);
      expect(resolvedTicket()).toBeNull();
    },
  );
});

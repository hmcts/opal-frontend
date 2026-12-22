import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, RouterOutlet, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { MojAlertComponent } from '@hmcts/opal-frontend-common/components/moj/moj-alert';
import { httpErrorInterceptor } from '@hmcts/opal-frontend-common/interceptors/http-error';
import { AppInsightsService } from '@hmcts/opal-frontend-common/services/app-insights-service';
import { AuthService } from '@hmcts/opal-frontend-common/services/auth-service';
import { OpalUserService } from '@hmcts/opal-frontend-common/services/opal-user-service';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { OPAL_FINES_PATHS } from '@services/fines/opal-fines-service/constants/opal-fines-paths.constant';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { routing } from '../routing/fines-fpu.routes';
import { IFinesFpuTicket } from '../interfaces/fines-fpu-ticket.interface';
import {
  FINES_FPU_PAYLOAD_DRAFT_ACCOUNT_SUMMARY_MOCK,
  FINES_FPU_PAYLOAD_USER_STATE_MOCK,
} from '../services/mocks/fines-fpu-payload.mock';
import { FINES_FPU_TICKET_MOCK } from '../mocks/fines-fpu-ticket.mock';
import { FinesFpuStore } from '../stores/fines-fpu.store';
import { FinesFpuResolution } from '../types/fines-fpu-resolution.type';

@Component({ template: '<h1>Error</h1>' })
class ErrorDestinationComponent {}

@Component({
  imports: [MojAlertComponent, RouterOutlet],
  template: `<main>
    @if (store.bannerError().title; as title) {
      <div opal-lib-moj-alert type="error" [ariaLabel]="title">
        <span content>{{ title }}</span>
      </div>
    }
    <router-outlet />
  </main>`,
})
class SharedErrorBannerHost {
  protected readonly store = inject(GlobalStore);
}

describe('Ticket history details HTTP journey', () => {
  const root = '/fines/accounts/fixed-penalty-uploads';
  const listUrl = root + '#upload-errors';
  const detailsUrl = (id: number) => `${root}/ticket-history-details?draftAccountId=${id}`;
  const detailsApi = (id: number) => `${OPAL_FINES_PATHS.draftAccounts}/${id}`;
  const ticket = {
    ...FINES_FPU_TICKET_MOCK,
    source: 'VPFPO' as const,
    account_snapshot: { ...FINES_FPU_TICKET_MOCK.account_snapshot, ticket_number: 'FP-00102' },
  };
  const summary = {
    ...FINES_FPU_PAYLOAD_DRAFT_ACCOUNT_SUMMARY_MOCK,
    draft_account_id: ticket.draft_account_id,
    account_status: ticket.account_status,
    account_snapshot: ticket.account_snapshot,
  };
  const id = ticket.draft_account_id;
  const note = 'Contacted the issuing authority';
  let http: HttpTestingController;
  let router: Router;
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: root.slice(1), component: SharedErrorBannerHost, children: routing },
          { path: 'error/:page', component: ErrorDestinationComponent },
        ]),
        provideHttpClient(withInterceptors([httpErrorInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { checkAuthenticated: () => of(true) } },
        { provide: OpalUserService, useValue: { getLoggedInUserState: () => of(FINES_FPU_PAYLOAD_USER_STATE_MOCK) } },
        { provide: AppInsightsService, useValue: { logException: vi.fn() } },
      ],
    });
    TestBed.inject(GlobalStore).setUserState(FINES_FPU_PAYLOAD_USER_STATE_MOCK);
    http = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    harness = await RouterTestingHarness.create();
  });

  afterEach(() => {
    http.verify();
    vi.restoreAllMocks();
  });

  async function readTicket(response: IFinesFpuTicket = ticket) {
    const opening = harness.navigateByUrl(detailsUrl(id));
    const get = await vi.waitFor(() => http.expectOne({ method: 'GET', url: detailsApi(id) }));
    get.flush(response, { headers: { ETag: '"4"' } });
    await opening;
  }

  function choose(outcome: FinesFpuResolution, text = note) {
    const page = harness.routeNativeElement!;
    page.querySelector<HTMLInputElement>(`input[value="${outcome}"]`)!.click();
    harness.detectChanges();
    const input = page.querySelector('textarea')!;
    input.value = text;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    harness.detectChanges();
  }

  function submit() {
    harness.routeNativeElement!.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    harness.detectChanges();
    return http.expectOne({ method: 'PATCH', url: detailsApi(id) });
  }

  async function flushList(summaries: (typeof summary)[]) {
    await vi.waitFor(() => expect(router.url).toBe(listUrl));
    await harness.fixture.whenStable();
    harness.detectChanges();
    const list = await vi.waitFor(() =>
      http.expectOne(
        ({ method, url, params }) =>
          method === 'GET' && url === OPAL_FINES_PATHS.draftAccounts && !params.has('restrict'),
      ),
    );
    expect(list.request.params.get('source')).toBe('VPFPO');
    expect(list.request.params.getAll('status')).toEqual(['PUBLISHING_FAILED']);
    list.flush({ count: summaries.length, summaries });
    harness.detectChanges();
  }

  it('reopens a further-action ticket with the first caseworker note separate from the unrecorded failure', async () => {
    await readTicket({ ...ticket, timeline_data: [] });
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Mr Alex EXAMPLE');
    expect(harness.routeNativeElement?.textContent).toContain('Duplicate ticket');
    choose('furtherAction');
    const form = harness.routeNativeElement!.querySelector('form')!;
    // Both submits reach the page before Angular passes the pending state to the child form.
    form.requestSubmit();
    form.requestSubmit();
    const patch = http.expectOne({ method: 'PATCH', url: detailsApi(id) });
    harness.detectChanges();
    expect(patch.request.headers.get('If-Match')).toBe('"4"');
    expect(patch.request.body).toEqual({ account_status: 'Publishing Failed', reason_text: note });
    expect(harness.routeNativeElement?.querySelector('button')?.disabled).toBe(true);
    harness.routeNativeElement!.querySelector('form')!.requestSubmit();
    http.expectNone({ method: 'PATCH', url: detailsApi(id) });
    patch.flush({});
    await flushList([summary]);
    const link = harness.routeNativeElement!.querySelector<HTMLAnchorElement>('tbody a')!;
    expect(link.getAttribute('href')).toBe(detailsUrl(id));
    link.click();
    const get = await vi.waitFor(() => http.expectOne({ method: 'GET', url: detailsApi(id) }));
    get.flush(
      {
        ...ticket,
        account_status_date: '2026-05-06T11:30:00',
        timeline_data: [
          { status: 'Publishing Failed', status_date: '2026-05-06', username: 'Caseworker', reason_text: note },
        ],
      },
      { headers: { ETag: '"5"' } },
    );
    await harness.fixture.whenStable();
    harness.detectChanges();
    const page = harness.routeNativeElement!;
    const failureHeading = page.querySelector('h2');
    expect(failureHeading?.textContent).toBe('Ticket not processed');
    expect(failureHeading?.nextElementSibling?.textContent).toBe('Duplicate ticket');
    const entries = page.querySelectorAll('.moj-timeline__item');
    expect(entries).toHaveLength(1);
    expect(entries[0].querySelector('h3')?.textContent).toBe('Further action required');
    expect(entries[0].querySelector('.moj-timeline__byline')?.textContent).toContain('Caseworker');
    expect(entries[0].querySelector('time')?.getAttribute('datetime')).toBe('2026-05-06');
    expect(entries[0].querySelector('.moj-timeline__description')?.textContent).toBe(note);
  });

  it.each(['Mr Alex EXAMPLE', 'the defendant'])('refreshes the list and confirms resolution for %s', async (name) => {
    const response: IFinesFpuTicket = structuredClone(ticket);
    if (name === 'the defendant') {
      response.account_snapshot!.defendant_name = '';
      response.account.defendant.forenames = null;
      response.account.defendant.surname = null;
    }
    await readTicket(response);
    choose('resolved', 'Recorded manually');
    const patch = submit();
    expect(patch.request.headers.get('If-Match')).toBe('"4"');
    expect(patch.request.body).toEqual({
      account_status: 'Publishing Failure Resolved',
      reason_text: 'Recorded manually',
    });
    patch.flush({});
    await flushList([]);
    const page = harness.routeNativeElement!;
    expect(page.textContent).toContain(`You have resolved ${name}'s Fixed Penalty ticket`);
    expect(page.querySelector('#fines-fpu-upload-errors-empty')?.textContent).toContain('No system processing errors.');
    expect(page.querySelector('tbody a')).toBeNull();
  });

  it('shows the standard error after a failed read and does not offer an update', async () => {
    const opening = harness.navigateByUrl(detailsUrl(id));
    const get = await vi.waitFor(() => http.expectOne({ method: 'GET', url: detailsApi(id) }));
    get.flush({ retriable: true, title: 'Could not retrieve ticket' }, { status: 503, statusText: 'Unavailable' });
    await opening;
    expect(TestBed.inject(GlobalStore).bannerError().title).toBe('Could not retrieve ticket');
    expect(harness.routeNativeElement?.querySelector('form')).toBeNull();
    expect(harness.routeNativeElement?.querySelector('.govuk-back-link')).not.toBeNull();
  });

  it('waits for the last reference lookup before allowing a save, so its response cannot clear a save error', async () => {
    const response: IFinesFpuTicket = structuredClone(ticket);
    response.account.enforcement_court_id = '12';
    response.account.offences = [{ offence_id: 45, date_of_sentence: null, imposing_court_id: null, impositions: [] }];
    await readTicket(response);
    const court = http.expectOne((req) => req.url === OPAL_FINES_PATHS.courtRefData);
    const offence = http.expectOne(`${OPAL_FINES_PATHS.offencesRefData}/45`);
    const page = harness.routeNativeElement!;
    const button = page.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    choose('resolved');
    court.flush({ count: 0, refData: [] });
    harness.detectChanges();
    expect(button.disabled).toBe(true);
    expect(page.querySelector('textarea')?.disabled).toBe(false);
    page.querySelector('form')!.requestSubmit();
    http.expectNone({ method: 'PATCH', url: detailsApi(id) });

    offence.flush({ offenceTitle: 'Example offence', cjsCode: 'EX001' });
    harness.detectChanges();
    expect(button.disabled).toBe(false);
    expect(page.textContent).toContain('Example offence (EX001)');
    const patch = submit();
    expect(patch.request.body.reason_text).toBe(note);
    patch.flush({ retriable: true, title: 'Unable to update' }, { status: 503, statusText: 'Unavailable' });
    await harness.fixture.whenStable();
    expect(TestBed.inject(GlobalStore).bannerError().title).toBe('Unable to update');
    expect(page.querySelector('textarea')?.value).toBe(note);
  });

  it.each([409, 503])('focuses the shared banner and retains unsaved entries after a retriable %i', async (status) => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    await readTicket();
    choose('furtherAction');
    harness.routeNativeElement!.querySelector<HTMLButtonElement>('button[type="submit"]')!.focus();
    submit().flush({ retriable: true, title: 'Unable to update' }, { status, statusText: 'Update failed' });
    harness.detectChanges();
    await harness.fixture.whenStable();
    expect(router.url).toBe(detailsUrl(id));
    const banner = harness.routeNativeElement!.querySelector('.moj-alert--error');
    expect(banner?.textContent).toContain('Unable to update');
    expect(document.activeElement).toBe(banner);
    expect(harness.routeNativeElement?.querySelector('textarea')?.value).toBe(note);
    expect(harness.routeNativeElement?.querySelector('button')?.disabled).toBe(false);
    harness.routeNativeElement!.querySelector<HTMLAnchorElement>('.govuk-back-link')!.click();
    await harness.fixture.whenStable();
    expect(confirm).toHaveBeenCalledOnce();
    expect(router.url).toBe(detailsUrl(id));
    submit().flush({});
    await flushList([summary]);
    expect(confirm).toHaveBeenCalledOnce();
  });

  it.each([
    [400, '/error/internal-server'],
    [403, '/error/permission-denied'],
    [409, '/error/concurrency-failure'],
  ] as const)('routes a non-retriable %i to %s without confirming resolution', async (status, destination) => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    await readTicket();
    choose('resolved');
    submit().flush({ retriable: false }, { status, statusText: 'Update failed' });
    await harness.fixture.whenStable();
    expect(router.url).toBe(destination);
    expect(TestBed.inject(FinesFpuStore).resolvedDefendantName()).toBeNull();
    expect(confirm).not.toHaveBeenCalled();
  });

  it('retains the entered values on cancelled Back, and discards them after confirmed Back', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    await readTicket();
    choose('furtherAction');
    const back = harness.routeNativeElement!.querySelector<HTMLAnchorElement>('.govuk-back-link')!;
    back.click();
    await harness.fixture.whenStable();
    expect(confirm).toHaveBeenCalledOnce();
    expect(router.url).toBe(detailsUrl(id));
    expect(harness.routeNativeElement?.querySelector('textarea')?.value).toBe(note);
    confirm.mockReturnValue(true);
    back.click();
    await flushList([summary]);
    await readTicket();
    expect(harness.routeNativeElement?.querySelector('input:checked')).toBeNull();
    http.expectNone(({ method }) => method === 'PATCH');
  });

  it('retains the form and leave protection when an unrelated query parameter changes', async () => {
    const sameTicketUrl = `${detailsUrl(id)}&ref=uploads`;
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    await readTicket();
    choose('furtherAction');
    await harness.navigateByUrl(sameTicketUrl);
    expect(router.url).toBe(sameTicketUrl);
    expect(harness.routeNativeElement?.querySelector('textarea')?.value).toBe(note);
    expect(confirm).not.toHaveBeenCalled();
    http.expectNone(detailsApi(id));
    harness.routeNativeElement!.querySelector<HTMLAnchorElement>('.govuk-back-link')!.click();
    await harness.fixture.whenStable();
    expect(confirm).toHaveBeenCalledOnce();
    expect(router.url).toBe(sameTicketUrl);
  });

  it('guards a change of ticket ID and never reuses the first ticket’s resolution for the second', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    await readTicket();
    choose('furtherAction');
    await harness.navigateByUrl(detailsUrl(id + 1));
    expect(router.url).toBe(detailsUrl(id));
    http.expectNone(detailsApi(id + 1));
    confirm.mockReturnValue(true);
    const navigating = harness.navigateByUrl(detailsUrl(id + 1));
    const get = await vi.waitFor(() => http.expectOne({ method: 'GET', url: detailsApi(id + 1) }));
    get.flush({ ...ticket, draft_account_id: id + 1 }, { headers: { ETag: '"1"' } });
    await navigating;
    expect(harness.routeNativeElement?.querySelector('input:checked')).toBeNull();
    expect(harness.routeNativeElement?.querySelector('textarea')).toBeNull();
    http.expectNone(({ method }) => method === 'PATCH');
  });

  it('clears the discarded edits when the replacement ticket cannot be loaded', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(true).mockReturnValue(false);
    await readTicket();
    choose('furtherAction');
    const opening = harness.navigateByUrl(detailsUrl(id + 1));
    const get = await vi.waitFor(() => http.expectOne({ method: 'GET', url: detailsApi(id + 1) }));
    get.flush({ retriable: true, title: 'Could not retrieve ticket' }, { status: 503, statusText: 'Unavailable' });
    await opening;
    expect(confirm).toHaveBeenCalledOnce();
    expect(harness.routeNativeElement?.querySelector('form')).toBeNull();

    harness.routeNativeElement!.querySelector<HTMLAnchorElement>('.govuk-back-link')!.click();
    await flushList([summary]);
    expect(confirm).toHaveBeenCalledOnce();
  });
});

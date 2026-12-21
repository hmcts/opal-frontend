import { HttpRequest, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { httpErrorInterceptor } from '@hmcts/opal-frontend-common/interceptors/http-error';
import { TitleResolver } from '@hmcts/opal-frontend-common/resolvers/title';
import { AppInsightsService } from '@hmcts/opal-frontend-common/services/app-insights-service';
import { IOpalUserState } from '@hmcts/opal-frontend-common/services/opal-user-service/interfaces';
import { OPAL_USER_STATE_MOCK } from '@hmcts/opal-frontend-common/services/opal-user-service/mocks';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { FINES_PERMISSIONS } from '@app/constants/fines-permissions.constant';
import { OPAL_FINES_PATHS } from '@services/fines/opal-fines-service/constants/opal-fines-paths.constant';
import { IOpalFinesDraftAccountParams } from '@services/fines/opal-fines-service/interfaces/opal-fines-draft-account-params.interface';
import { IOpalFinesDraftAccountsResponse } from '@services/fines/opal-fines-service/interfaces/opal-fines-draft-account-data.interface';
import { IOpalFinesDraftAccountsSummary } from '@services/fines/opal-fines-service/interfaces/opal-fines-draft-accounts-summary.interface';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { EMPTY, of, Subject, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FINES_FPU_PAYLOAD_USER_STATE_MOCK } from '../services/mocks/fines-fpu-payload.mock';
import { FinesFpuStore } from '../stores/fines-fpu.store';
import { FinesFpuTabsComponent } from './fines-fpu-tabs.component';

@Component({ template: 'Ticket history details' })
class TicketHistoryDestinationComponent {}

const uploadsUrl = '/fines/accounts/fixed-penalty-uploads';

describe('Upload errors HTTP navigation', () => {
  let http: HttpTestingController;
  let globalStore: InstanceType<typeof GlobalStore>;
  const isListRequest = ({ method, url, params }: HttpRequest<unknown>) =>
    method === 'GET' && url === OPAL_FINES_PATHS.draftAccounts && !params.has('restrict');
  const isCountRequest = ({ method, url, params }: HttpRequest<unknown>) =>
    method === 'GET' && url === OPAL_FINES_PATHS.draftAccounts && params.get('restrict') === 'counts';

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: uploadsUrl.slice(1), component: FinesFpuTabsComponent }]),
        provideHttpClient(withInterceptors([httpErrorInterceptor])),
        provideHttpClientTesting(),
        { provide: AppInsightsService, useValue: { logException: vi.fn() } },
      ],
    });
    globalStore = TestBed.inject(GlobalStore);
    globalStore.setUserState(FINES_FPU_PAYLOAD_USER_STATE_MOCK);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('cancels the pending list so a late 503 cannot display a banner on Published', async () => {
    const harness = await RouterTestingHarness.create(`${uploadsUrl}#upload-errors`);
    const listRequest = http.expectOne(isListRequest);
    expect(listRequest.cancelled).toBe(false);
    expect(harness.routeNativeElement?.textContent).toContain('Loading upload errors');

    await harness.navigateByUrl(`${uploadsUrl}#published`);
    const countRequest = http.expectOne(isCountRequest);
    countRequest.flush({ count: 2 });
    harness.detectChanges();
    expect(harness.routeNativeElement?.querySelector('h2')?.textContent).toBe('Published');
    expect(harness.routeNativeElement?.querySelector('#fines-fpu-upload-errors-count')?.textContent?.trim()).toBe('2');

    expect(listRequest.cancelled).toBe(true);
    expect(() =>
      listRequest.flush(
        { retriable: true, title: 'Upload errors unavailable' },
        { status: 503, statusText: 'Unavailable' },
      ),
    ).toThrow(/cancelled/i);
    expect(globalStore.bannerError().error).toBeNull();
  });

  it('preserves the To publish list error and refreshes the badge after a successful revisit', async () => {
    const harness = await RouterTestingHarness.create(`${uploadsUrl}#published`);
    const publishedCount = http.expectOne(isCountRequest);
    await harness.navigateByUrl(`${uploadsUrl}#to-publish`);

    http
      .expectOne(isListRequest)
      .flush({ retriable: true, title: 'Tickets unavailable' }, { status: 503, statusText: 'Unavailable' });
    expect(publishedCount.cancelled).toBe(true);
    expect(() => publishedCount.flush({ count: 2 })).toThrow(/cancelled/i);
    expect(globalStore.bannerError()).toMatchObject({ error: true, title: 'Tickets unavailable' });
    TestBed.inject(FinesFpuStore).recordPublication();
    harness.detectChanges();

    http.expectNone(isCountRequest);
    expect(globalStore.bannerError()).toMatchObject({ error: true, title: 'Tickets unavailable' });
    expect(harness.routeNativeElement?.querySelector('#fines-fpu-empty')).toBeNull();
    await harness.navigateByUrl(`${uploadsUrl}#published`);
    http.expectOne(isCountRequest).flush({ count: 1 });
    await harness.navigateByUrl(`${uploadsUrl}#to-publish`);

    http.expectNone(isCountRequest);
    http.expectOne(isListRequest).flush({ count: 0, summaries: [] });
    http.expectOne(isCountRequest).flush({ count: 2 });
    harness.detectChanges();

    expect(globalStore.bannerError().error).toBeNull();
    expect(harness.routeNativeElement?.querySelector('#fines-fpu-empty')?.textContent).toContain(
      'There are no tickets to register or publish.',
    );
    expect(harness.routeNativeElement?.querySelector('#fines-fpu-upload-errors-count')?.textContent?.trim()).toBe('2');
  });
});

describe('FinesFpuTabsComponent Upload errors', () => {
  const draftAccount = (
    draftAccountId: number,
    businessUnitId = 78,
    businessUnitName = 'Eastshire',
  ): IOpalFinesDraftAccountsSummary => ({
    draft_account_id: draftAccountId,
    business_unit_id: businessUnitId,
    account_type: 'Fixed Penalty',
    account_status: 'Submitted',
    account_number: '',
    account_status_date: '2026-11-16',
    created_at: '2026-11-16',
    submitted_by: 'fpu-test-user',
    account_snapshot: {
      account_type: 'Fixed Penalty',
      business_unit_name: businessUnitName,
      created_date: '2026-11-16',
      date_of_birth: null,
      defendant_name: '',
      submitted_by: 'fpu-test-user',
      submitted_by_name: '',
    },
  });
  const response = (...summaries: IOpalFinesDraftAccountsSummary[]): IOpalFinesDraftAccountsResponse => ({
    count: summaries.length,
    summaries,
  });
  const failedDraft = (draftAccountId: number) => {
    const summary = draftAccount(draftAccountId);
    return {
      ...summary,
      account_status: 'PUBLISHING_FAILED',
      status_message: `Test error ${draftAccountId}`,
      account_snapshot: {
        ...summary.account_snapshot,
        defendant_name: 'EXAMPLE, Defendant',
        ticket_number: `TEST-${draftAccountId}`,
        issuing_authority: 'Example issuing authority',
      },
    };
  };
  const errorFilters = { source: 'VPFPO', statuses: ['PUBLISHING_FAILED'], businessUnitIds: [78, 80] };
  let opalFines: {
    getDraftAccounts: ReturnType<typeof vi.fn<OpalFines['getDraftAccounts']>>;
    clearDraftAccountsCache: ReturnType<typeof vi.fn>;
    getDraftAccountCount: ReturnType<typeof vi.fn>;
  };
  let readUploadErrors: ReturnType<typeof vi.fn<OpalFines['getDraftAccounts']>>;
  let store: InstanceType<typeof FinesFpuStore>;
  let userState: IOpalUserState;

  beforeEach(() => {
    readUploadErrors = vi.fn<OpalFines['getDraftAccounts']>().mockReturnValue(of(response()));
    opalFines = {
      getDraftAccounts: vi.fn((params: IOpalFinesDraftAccountParams) =>
        params.statuses?.includes('PUBLISHING_FAILED')
          ? readUploadErrors(params)
          : of(response(draftAccount(1), draftAccount(2))),
      ),
      clearDraftAccountsCache: vi.fn(),
      getDraftAccountCount: vi.fn().mockReturnValue(of({ count: 0 })),
    };
    userState = {
      ...structuredClone(OPAL_USER_STATE_MOCK),
      business_unit_users: [78, 80].map((businessUnitId) => ({
        business_unit_id: businessUnitId,
        business_unit_user_id: `fpu-test-user-${businessUnitId}`,
        permissions: [
          { permission_id: FINES_PERMISSIONS['publish-fixed-penalty'], permission_name: 'Publish Fixed Penalty' },
        ],
      })),
    };

    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          {
            path: 'fines/accounts/fixed-penalty-uploads',
            children: [
              { path: '', component: FinesFpuTabsComponent },
              {
                path: 'ticket-history-details',
                component: TicketHistoryDestinationComponent,
                data: { title: 'Ticket history details' },
                resolve: { title: TitleResolver },
              },
            ],
          },
        ]),
        { provide: OpalFines, useValue: opalFines },
      ],
    });
    TestBed.inject(GlobalStore).setUserState(userState);
    store = TestBed.inject(FinesFpuStore);
  });

  const clickTab = async (harness: RouterTestingHarness, text: string): Promise<void> => {
    const link = Array.from(harness.routeNativeElement!.querySelectorAll<HTMLAnchorElement>('nav a')).find((item) =>
      item.textContent?.trim().startsWith(text),
    );
    expect(link).toBeDefined();

    link!.click();
    await harness.fixture.whenStable();
    harness.detectChanges();
  };

  it.each([
    [1, '1', '1 upload error'],
    [99, '99', '99 upload errors'],
    [100, '99+', '100 upload errors'],
  ])(
    'displays the capped badge and announces the exact total of %i on To publish',
    async (count, badge, announcement) => {
      opalFines.getDraftAccountCount.mockReturnValue(of({ count }));
      const harness = await RouterTestingHarness.create(uploadsUrl);

      expect(harness.routeNativeElement?.querySelector('h2')?.textContent).toBe('To register and publish');
      expect(harness.routeNativeElement?.querySelector('#fines-fpu-upload-errors-count')?.textContent?.trim()).toBe(
        badge,
      );
      expect(harness.routeNativeElement?.querySelector('p[aria-live]')?.textContent?.trim()).toBe(announcement);
      expect(opalFines.getDraftAccountCount).toHaveBeenCalledExactlyOnceWith(errorFilters);
      expect(readUploadErrors).not.toHaveBeenCalled();
    },
  );

  it.each(['#to-publish', '#upload-errors'])(
    'does not request upload errors for an operator without entitled business units on %s',
    async (fragment) => {
      TestBed.inject(GlobalStore).setUserState({ ...userState, business_unit_users: [] });
      const harness = await RouterTestingHarness.create(`${uploadsUrl}${fragment}`);

      expect(harness.routeNativeElement?.querySelector('#fines-fpu-upload-errors-count')).toBeNull();
      expect(harness.routeNativeElement?.querySelector('p[aria-live]')?.textContent?.trim()).toBe('0 upload errors');
      expect(opalFines.getDraftAccounts).not.toHaveBeenCalled();
      expect(opalFines.getDraftAccountCount).not.toHaveBeenCalled();
      expect(opalFines.clearDraftAccountsCache).not.toHaveBeenCalled();
    },
  );

  it.each(['success', 'failure'])(
    'keeps Published available while its ancillary count is pending and after %s',
    async (outcome) => {
      const pendingCount = new Subject<{ count: number }>();
      opalFines.getDraftAccountCount.mockReturnValue(pendingCount);
      const harness = await RouterTestingHarness.create(`${uploadsUrl}#published`);
      expect(harness.routeNativeElement?.textContent).toContain('This page is for future implementation.');
      expect(harness.routeNativeElement?.querySelector('#fines-fpu-upload-errors-count')).toBeNull();

      if (outcome === 'success') {
        pendingCount.next({ count: 2 });
        pendingCount.complete();
      } else {
        pendingCount.error(new Error('Test count API error'));
      }
      harness.detectChanges();
      const badge = harness.routeNativeElement?.querySelector('#fines-fpu-upload-errors-count');
      if (outcome === 'success') {
        expect(badge?.textContent?.trim()).toBe('2');
      } else {
        expect(badge).toBeNull();
        expect(harness.routeNativeElement?.querySelector('p[aria-live]')?.textContent?.trim()).toBe('');
      }
      expect(harness.routeNativeElement?.textContent).toContain('This page is for future implementation.');
    },
  );

  it('counts entitled, still-failed tickets and links each one to its ticket history', async () => {
    const resolved = { ...failedDraft(23), account_status: 'PUBLISHING_FAILURE_RESOLVED' };
    const outsideEntitlement = { ...failedDraft(24), business_unit_id: 999 };
    readUploadErrors.mockReturnValue(of(response(failedDraft(21), failedDraft(22), resolved, outsideEntitlement)));
    const harness = await RouterTestingHarness.create(`${uploadsUrl}#upload-errors`);
    const element = harness.routeNativeElement!;

    expect(TestBed.inject(Title).getTitle()).toBe('OPAL - Fixed Penalty uploads - Upload errors');
    expect(element.querySelector('h2')?.textContent).toBe('Upload errors');
    expect(element.querySelector('[aria-current="page"]')?.textContent).toContain('Upload errors');
    expect(element.querySelector('#fines-fpu-upload-errors-count')?.textContent?.trim()).toBe('2');
    expect(element.querySelector('#fines-fpu-back-link')).toBeNull();
    expect(element.textContent).toContain('Tickets not processed. View the ticket to check the reason and proceed.');
    expect(readUploadErrors).toHaveBeenCalledExactlyOnceWith(errorFilters);
    expect(opalFines.getDraftAccountCount).not.toHaveBeenCalled();
    expect(opalFines.getDraftAccounts).toHaveBeenCalledExactlyOnceWith(errorFilters);
    expect(opalFines.clearDraftAccountsCache).toHaveBeenCalledOnce();
    expect(opalFines.clearDraftAccountsCache.mock.invocationCallOrder[0]).toBeLessThan(
      opalFines.getDraftAccounts.mock.invocationCallOrder[0],
    );

    const headings = Array.from(element.querySelectorAll('thead th'), (heading) => heading.textContent?.trim());
    expect(headings).toEqual(['Name', 'Error', 'Ticket number', 'Issuing authority', 'Business unit']);
    const rows = Array.from(element.querySelectorAll('tbody tr'));
    expect(rows).toHaveLength(2);
    for (const [index, id] of [21, 22].entries()) {
      const row = rows[index];
      expect(Array.from(row.querySelectorAll('td'), (cell) => cell.textContent?.trim())).toEqual([
        `Test error ${id}`,
        `TEST-${id}`,
        'Example issuing authority',
        'Eastshire',
      ]);
      const link = row.querySelector('a');
      expect(link?.textContent).toContain('EXAMPLE, Defendant');
      expect(link?.querySelector('.govuk-visually-hidden')?.textContent).toContain(`draft account ${id}`);
      expect(link?.getAttribute('href')).toBe(`${uploadsUrl}/ticket-history-details?draftAccountId=${id}`);
    }

    rows[1].querySelector('a')!.click();
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(TestBed.inject(Router).url).toBe(`${uploadsUrl}/ticket-history-details?draftAccountId=22`);
    expect(harness.routeNativeElement?.textContent).toContain('Ticket history details');
    expect(TestBed.inject(Title).getTitle()).toBe('OPAL - Ticket history details');
  });

  it('retains accessible ticket history links when optional upload error fields are absent', async () => {
    const missingFields = { ...draftAccount(21), account_status: 'PUBLISHING_FAILED' };
    const ticketNumberOnly = {
      ...missingFields,
      draft_account_id: 22,
      account_snapshot: { ...missingFields.account_snapshot, ticket_number: 'TEST-22' },
    };
    readUploadErrors.mockReturnValue(of(response(missingFields, ticketNumberOnly)));
    const harness = await RouterTestingHarness.create(`${uploadsUrl}#upload-errors`);
    const rows = Array.from(harness.routeNativeElement!.querySelectorAll('tbody tr'));

    expect(rows).toHaveLength(2);
    const [draftFallback, ticketFallback] = rows.map((row) => row.querySelector<HTMLAnchorElement>('a'));
    expect(draftFallback?.textContent?.trim()).toMatch(/^Draft account 21/);
    expect(draftFallback?.querySelector('.govuk-visually-hidden')?.textContent).toContain('review upload error');
    expect(draftFallback?.getAttribute('href')).toBe(`${uploadsUrl}/ticket-history-details?draftAccountId=21`);
    expect(ticketFallback?.textContent?.trim()).toMatch(/^Ticket TEST-22/);
    expect(ticketFallback?.querySelector('.govuk-visually-hidden')?.textContent).toContain('draft account 22');
    expect(ticketFallback?.getAttribute('href')).toBe(`${uploadsUrl}/ticket-history-details?draftAccountId=22`);
    expect(rows[0].querySelectorAll('td app-fines-not-provided')).toHaveLength(3);
    expect(rows[1].querySelectorAll('td app-fines-not-provided')).toHaveLength(2);
  });

  it('clears stale failures and shows zero when revisiting after they are resolved', async () => {
    const pending = new Subject<IOpalFinesDraftAccountsResponse>();
    readUploadErrors.mockReturnValueOnce(of(response(failedDraft(21)))).mockReturnValueOnce(pending);
    const harness = await RouterTestingHarness.create(`${uploadsUrl}#upload-errors`);
    expect(harness.routeNativeElement?.querySelector('#fines-fpu-upload-error-21')).not.toBeNull();

    await clickTab(harness, 'Published');
    expect(TestBed.inject(Title).getTitle()).toBe('OPAL - Fixed Penalty uploads');
    await clickTab(harness, 'Upload errors');
    expect(harness.routeNativeElement?.textContent).toContain('Loading upload errors');
    expect(harness.routeNativeElement?.querySelector('#fines-fpu-upload-errors-table')).toBeNull();
    pending.next(response());
    pending.complete();
    harness.detectChanges();

    expect(harness.routeNativeElement?.querySelector('#fines-fpu-upload-errors-empty')?.textContent).toBe(
      'No system processing errors.',
    );
    expect(harness.routeNativeElement?.querySelector('#fines-fpu-upload-errors-table')).toBeNull();
    expect(harness.routeNativeElement?.querySelector('#fines-fpu-upload-errors-count')).toBeNull();
    expect(harness.routeNativeElement?.querySelector('p[aria-live]')?.textContent?.trim()).toBe('0 upload errors');
    expect(readUploadErrors).toHaveBeenCalledTimes(2);
    expect(opalFines.clearDraftAccountsCache).toHaveBeenCalledTimes(2);
    expect(opalFines.clearDraftAccountsCache.mock.invocationCallOrder[1]).toBeLessThan(
      opalFines.getDraftAccounts.mock.invocationCallOrder[1],
    );
  });

  it.each([throwError(() => new Error('Test API error')), EMPTY])(
    'does not show an empty state for an unsuccessful failure-list request',
    async (failedRequest) => {
      readUploadErrors.mockReturnValue(failedRequest);
      const harness = await RouterTestingHarness.create(`${uploadsUrl}#upload-errors`);
      expect(harness.routeNativeElement?.querySelector('h2')?.textContent).toBe('Upload errors');
      expect(harness.routeNativeElement?.textContent).not.toContain('Loading upload errors');
      expect(harness.routeNativeElement?.querySelector('#fines-fpu-upload-errors-empty')).toBeNull();
      expect(harness.routeNativeElement?.querySelector('#fines-fpu-upload-errors-count')).toBeNull();
      expect(opalFines.getDraftAccountCount).not.toHaveBeenCalled();
    },
  );

  it('refreshes the badge after publication and refreshes the whole list on the Upload errors tab', async () => {
    opalFines.getDraftAccountCount.mockReturnValueOnce(of({ count: 0 })).mockReturnValueOnce(of({ count: 2 }));
    readUploadErrors.mockReturnValueOnce(of(response())).mockReturnValueOnce(of(response(failedDraft(21))));
    const harness = await RouterTestingHarness.create(uploadsUrl);
    const errorCount = () =>
      harness.routeNativeElement?.querySelector('#fines-fpu-upload-errors-count')?.textContent?.trim();

    expect(errorCount()).toBeUndefined();
    store.recordPublication();
    harness.detectChanges();
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(errorCount()).toBe('2');
    expect(opalFines.getDraftAccountCount).toHaveBeenCalledTimes(2);

    await clickTab(harness, 'Upload errors');
    expect(errorCount()).toBeUndefined();
    store.recordPublication();
    harness.detectChanges();
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(errorCount()).toBe('1');
    expect(harness.routeNativeElement?.querySelector('#fines-fpu-upload-error-21')).not.toBeNull();
    expect(readUploadErrors).toHaveBeenCalledTimes(2);
    expect(opalFines.getDraftAccountCount).toHaveBeenCalledTimes(2);
    expect(opalFines.clearDraftAccountsCache.mock.invocationCallOrder.at(-1)).toBeLessThan(
      opalFines.getDraftAccounts.mock.invocationCallOrder.at(-1)!,
    );
  });

  it('confirms a resolved ticket once when the user returns to Upload errors', async () => {
    const harness = await RouterTestingHarness.create(`${uploadsUrl}/ticket-history-details?draftAccountId=21`);
    store.recordResolution('EXAMPLE, Defendant');
    await harness.navigateByUrl(`${uploadsUrl}#upload-errors`);

    const confirmation = "You have resolved EXAMPLE, Defendant's Fixed Penalty ticket";
    expect(harness.routeNativeElement?.textContent).toContain(confirmation);
    expect(harness.routeNativeElement?.textContent).toContain('No system processing errors.');

    await clickTab(harness, 'Published');
    await clickTab(harness, 'Upload errors');
    expect(harness.routeNativeElement?.textContent).not.toContain(confirmation);
  });
});

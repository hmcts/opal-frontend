import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { FINES_PERMISSIONS } from '@constants/fines-permissions.constant';
import { RELEASE_1B_FEATURE_FLAG } from '../../constants/release-feature-flags.constant';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { httpErrorInterceptor } from '@hmcts/opal-frontend-common/interceptors/http-error';
import { AppInsightsService } from '@hmcts/opal-frontend-common/services/app-insights-service';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { OPAL_FINES_PATHS } from '@services/fines/opal-fines-service/constants/opal-fines-paths.constant';
import { Settings } from 'luxon';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FinesFpuTabsComponent } from '../fines-fpu-tabs/fines-fpu-tabs.component';
import { IFinesFpuPublishedDraftAccount } from '../interfaces/fines-fpu-published-draft-account.interface';
import {
  FINES_FPU_PAYLOAD_DRAFT_ACCOUNT_SUMMARY_MOCK,
  FINES_FPU_PAYLOAD_USER_STATE_MOCK,
} from '../services/mocks/fines-fpu-payload.mock';
import { FinesFpuPublishedComponent } from './fines-fpu-published.component';

describe('FinesFpuPublishedComponent', () => {
  const publishedAccount: IFinesFpuPublishedDraftAccount = {
    ...FINES_FPU_PAYLOAD_DRAFT_ACCOUNT_SUMMARY_MOCK,
    account_status: 'Published',
    account_status_date: '2026-07-01',
    account_id: 42,
    account_number: 'TEST0020',
    account_snapshot: {
      ...FINES_FPU_PAYLOAD_DRAFT_ACCOUNT_SUMMARY_MOCK.account_snapshot,
      defendant_name: 'Example, Aria',
      ticket_number: 'TEST-FP-001',
      defendant_type: 'Adult',
      date_of_birth: '2000-02-24',
      address_line_1: 'Building A',
      amount_imposed: 0,
    },
  };
  const realClock = Settings.now;
  const userWithAccountAccess = {
    ...FINES_FPU_PAYLOAD_USER_STATE_MOCK,
    business_unit_users: [
      ...FINES_FPU_PAYLOAD_USER_STATE_MOCK.business_unit_users,
      {
        business_unit_id: 99,
        business_unit_user_id: 'account-viewer',
        permissions: [
          { permission_id: FINES_PERMISSIONS['search-and-view-accounts'], permission_name: 'Search and View Accounts' },
        ],
      },
    ],
  };

  beforeEach(() => {
    Settings.now = () => Date.parse('2026-07-01T23:30:00Z');

    TestBed.configureTestingModule({
      imports: [FinesFpuPublishedComponent],
      providers: [
        provideRouter([{ path: 'fines/accounts/fixed-penalty-uploads', component: FinesFpuTabsComponent }]),
        provideHttpClient(withInterceptors([httpErrorInterceptor])),
        provideHttpClientTesting(),
        { provide: AppInsightsService, useValue: { logException: vi.fn() } },
      ],
    });
  });

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
    Settings.now = realClock;
    vi.useRealTimers();
  });

  function createPublishedTab(userState = userWithAccountAccess, accountEnquiryEnabled = true) {
    TestBed.inject(GlobalStore).setFeatureFlags({ [RELEASE_1B_FEATURE_FLAG]: accountEnquiryEnabled });
    TestBed.inject(GlobalStore).setUserState(userState);
    const fixture = TestBed.createComponent(FinesFpuPublishedComponent);
    TestBed.tick();
    return fixture;
  }

  function expectPublishedRequest(publicationDay: string) {
    const request = TestBed.inject(HttpTestingController).expectOne(
      ({ method, url }) => method === 'GET' && url === OPAL_FINES_PATHS.draftAccounts,
    );
    expect(request.request.params.get('source')).toBe('VPFPO');
    expect(request.request.params.get('status')).toBe('PUBLISHED');
    expect(request.request.params.getAll('business_unit')).toEqual(['78', '12', '90']);
    expect(request.request.params.get('account_status_date_from')).toBe(publicationDay);
    expect(request.request.params.get('account_status_date_to')).toBe(publicationDay);
    return request;
  }

  it('displays the published values and links each account when the user can view accounts in another business unit', () => {
    const fixture = createPublishedTab();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('h2')?.textContent).toBe('Published');
    const announcement = element.querySelector('[aria-live="polite"]')!;
    expect(announcement.querySelector('p.govuk-body')?.textContent).toBe('Loading published accounts…');
    expect(element.querySelector('#fines-fpu-published-empty')).toBeNull();
    expect(element.querySelector('table')).toBeNull();
    expect(TestBed.inject(Title).getTitle()).toBe('OPAL - Fixed Penalty uploads - Published');

    expectPublishedRequest('2026-07-01').flush({
      count: 2,
      summaries: [
        publishedAccount,
        {
          ...publishedAccount,
          draft_account_id: 102,
          business_unit_id: 12,
          account_id: 43,
          account_number: 'TEST0021',
        },
      ],
    });
    fixture.detectChanges();

    expect(Array.from(element.querySelectorAll('thead th'), (heading) => heading.textContent?.trim())).toEqual([
      'Account',
      'Name',
      'Ticket number',
      'Defendant',
      'Date of birth',
      'Address line 1',
      'Business unit',
      'Imposed',
    ]);
    const rows = element.querySelectorAll('tbody tr');
    expect(rows).toHaveLength(2);
    expect(Array.from(rows[0].querySelectorAll('td:not(:first-child)'), (cell) => cell.textContent?.trim())).toEqual([
      'EXAMPLE, Aria',
      'TEST-FP-001',
      'Adult',
      '24 Feb 2000',
      'Building A',
      'Zedford',
      '£0.00',
    ]);
    const links = Array.from(element.querySelectorAll<HTMLAnchorElement>('tbody a'));
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/fines/account/defendant/42/details',
      '/fines/account/defendant/43/details',
    ]);
    expect(links.map((link) => link.textContent?.replace(/\s+/g, ' ').trim())).toEqual([
      'TEST0020 account at a glance for EXAMPLE, Aria',
      'TEST0021 account at a glance for EXAMPLE, Aria',
    ]);
    expect(announcement.textContent?.trim()).toBe('2 accounts published today.');
  });

  it.each([
    ['account enquiry is disabled', userWithAccountAccess, false],
    ['the user has no Search and View Accounts permission', FINES_FPU_PAYLOAD_USER_STATE_MOCK, true],
  ] as const)('shows the account number as text when %s', (_, userState, accountEnquiryEnabled) => {
    const fixture = createPublishedTab(userState, accountEnquiryEnabled);
    expectPublishedRequest('2026-07-01').flush({ count: 1, summaries: [publishedAccount] });
    fixture.detectChanges();

    const accountCell = (fixture.nativeElement as HTMLElement).querySelector('tbody td');
    expect(accountCell?.textContent?.trim()).toBe('TEST0020');
    expect(accountCell?.querySelector('a')).toBeNull();
  });

  it('handles absent account and snapshot data without creating a broken account link', () => {
    const fixture = createPublishedTab();
    expectPublishedRequest('2026-07-01').flush({
      count: 2,
      summaries: [
        { ...publishedAccount, account_id: null, account_snapshot: null },
        { ...publishedAccount, draft_account_id: 102, account_number: null, account_snapshot: null },
      ],
    });
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    const rows = element.querySelectorAll('tbody tr');
    expect(rows[0].querySelector('td')?.textContent?.trim()).toBe('TEST0020');
    expect(rows[0].querySelectorAll('td[aria-label="No data"]')).toHaveLength(7);
    expect(rows[1].querySelectorAll('td[aria-label="No data"]')).toHaveLength(8);
    expect(element.querySelector('tbody a')).toBeNull();
  });

  it('shows a no-records state for an empty response', () => {
    const fixture = createPublishedTab();
    expectPublishedRequest('2026-07-01').flush({ count: 0, summaries: [] });
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('#fines-fpu-published-empty')?.textContent).toBe(
      'You have not published any accounts today.',
    );
    expect(element.textContent).not.toContain('Loading published accounts');
    expect(element.querySelector('table')).toBeNull();
  });

  it.each([409, 503])('clears the Published HTTP %s banner when navigating to Upload errors', async (status) => {
    const store = TestBed.inject(GlobalStore);
    store.setUserState(FINES_FPU_PAYLOAD_USER_STATE_MOCK);
    const uploadsUrl = '/fines/accounts/fixed-penalty-uploads';
    const harness = await RouterTestingHarness.create(uploadsUrl + '#published');
    expectPublishedRequest('2026-07-01').flush(
      { retriable: true, title: 'Draft accounts unavailable', detail: 'Try publishing later' },
      { status, statusText: 'Unavailable' },
    );
    harness.detectChanges();

    expect(store.bannerError()).toEqual(
      expect.objectContaining({ error: true, title: 'Draft accounts unavailable', message: 'Try publishing later' }),
    );
    const element = harness.routeNativeElement!;
    expect(element.querySelector('#fines-fpu-published-empty')).toBeNull();
    expect(element.querySelector('table')).toBeNull();
    expect(element.querySelector('[aria-live]')?.textContent?.trim()).toBe('');

    await harness.navigateByUrl(uploadsUrl + '#upload-errors');
    expect(element.querySelector('h2')?.textContent).toBe('Upload errors');
    expect(store.bannerError().error).toBeNull();
  });

  it('preserves another banner set after the Published request failed', () => {
    const fixture = createPublishedTab();
    expectPublishedRequest('2026-07-01').flush({ retriable: true }, { status: 503, statusText: 'Unavailable' });
    const store = TestBed.inject(GlobalStore);
    const otherBanner = { ...store.bannerError(), operationId: 'another-operation' };
    store.setBannerError(otherBanner);

    fixture.destroy();

    expect(store.bannerError()).toBe(otherBanner);
  });

  it('preserves an unrelated banner when the Published error opens an error page', () => {
    const fixture = createPublishedTab();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const store = TestBed.inject(GlobalStore);
    const otherBanner = { error: true, title: 'Another request failed', message: 'Try again', operationId: null };
    store.setBannerError(otherBanner);
    expectPublishedRequest('2026-07-01').flush({ retriable: false }, { status: 403, statusText: 'Forbidden' });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[aria-live]').textContent.trim()).toBe('');

    fixture.destroy();

    expect(navigate).toHaveBeenCalledWith(['/error/permission-denied']);
    expect(store.bannerError()).toBe(otherBanner);
  });

  it('does not submit an unrestricted read if there are no eligible business units', () => {
    const fixture = createPublishedTab({ ...FINES_FPU_PAYLOAD_USER_STATE_MOCK, business_unit_users: [] });

    TestBed.inject(HttpTestingController).expectNone(({ url }) => url === OPAL_FINES_PATHS.draftAccounts);
    expect(fixture.nativeElement.querySelector('#fines-fpu-published-empty')).not.toBeNull();
  });

  it('discards yesterday’s results at UTC midnight and queries the new publication day', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
    vi.setSystemTime(new Date('2026-07-01T23:59:59Z'));
    Settings.now = () => Date.now();
    const fixture = createPublishedTab();
    const element = fixture.nativeElement as HTMLElement;

    expectPublishedRequest('2026-07-01').flush({ count: 1, summaries: [publishedAccount] });
    fixture.detectChanges();
    expect(element.querySelector('tbody tr')).not.toBeNull();
    expect(element.querySelector('[aria-live]')?.textContent?.trim()).toBe('1 account published today.');

    await vi.advanceTimersByTimeAsync(1_000);
    fixture.detectChanges();
    const newDayRequest = expectPublishedRequest('2026-07-02');
    expect(element.querySelector('table')).toBeNull();
    expect(element.querySelector('[aria-live]')?.textContent?.trim()).toBe('Loading published accounts…');

    newDayRequest.flush({ count: 0, summaries: [] });
    fixture.detectChanges();
    expect(element.querySelector('#fines-fpu-published-empty')).not.toBeNull();
  });

  it('loads fresh data when reopened before the previous read completes', () => {
    const firstVisit = createPublishedTab();
    const previousRequest = expectPublishedRequest('2026-07-01');
    const title = TestBed.inject(Title);
    title.setTitle('OPAL - Account');

    firstVisit.destroy();
    expect(title.getTitle()).toBe('OPAL - Account');
    expect(previousRequest.cancelled).toBe(true);

    const secondVisit = createPublishedTab();
    const currentRequest = expectPublishedRequest('2026-07-01');
    currentRequest.flush({
      count: 1,
      summaries: [{ ...publishedAccount, account_number: 'TEST0021' }],
    });
    secondVisit.detectChanges();

    expect(secondVisit.nativeElement.querySelector('tbody a').textContent).toContain('TEST0021');
  });

  it('does not schedule a midnight refresh when rendered on the server', async () => {
    TestBed.overrideProvider(PLATFORM_ID, { useValue: 'server' });
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
    vi.setSystemTime(new Date('2026-07-01T23:59:59Z'));
    Settings.now = () => Date.now();
    createPublishedTab();
    expectPublishedRequest('2026-07-01').flush({ count: 0, summaries: [] });

    await vi.advanceTimersByTimeAsync(1_000);

    TestBed.inject(HttpTestingController).expectNone(({ url }) => url === OPAL_FINES_PATHS.draftAccounts);
  });
});

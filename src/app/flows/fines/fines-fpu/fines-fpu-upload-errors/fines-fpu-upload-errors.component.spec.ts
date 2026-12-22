import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { IOpalFinesDraftAccountsResponse } from '@services/fines/opal-fines-service/interfaces/opal-fines-draft-account-data.interface';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { of, Subject, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, type Mock, vi } from 'vitest';
import {
  FINES_FPU_PAYLOAD_DRAFT_ACCOUNT_SUMMARY_MOCK,
  FINES_FPU_PAYLOAD_USER_STATE_MOCK,
} from '../services/mocks/fines-fpu-payload.mock';
import { FinesFpuStore } from '../stores/fines-fpu.store';
import { FinesFpuUploadErrorsComponent } from './fines-fpu-upload-errors.component';

describe('FinesFpuUploadErrorsComponent', () => {
  const emptyResponse = { count: 0, summaries: [] };
  const failedDraft = {
    ...FINES_FPU_PAYLOAD_DRAFT_ACCOUNT_SUMMARY_MOCK,
    draft_account_id: 21,
    account_status: 'PUBLISHING_FAILED',
    status_message: 'Example validation failure',
    account_snapshot: {
      ...FINES_FPU_PAYLOAD_DRAFT_ACCOUNT_SUMMARY_MOCK.account_snapshot,
      defendant_name: 'Example defendant',
      ticket_number: 'TEST-21',
      issuing_authority: 'Example authority',
    },
  };
  const resolvedDraft = { ...failedDraft, draft_account_id: 22, account_status: 'PUBLISHING_FAILURE_RESOLVED' };
  const errorResponse = { count: 2, summaries: [failedDraft, resolvedDraft] };
  const loadingMessage = 'Loading upload errors…';
  const instructions = 'Tickets not processed. View the ticket to check the reason and proceed.';
  const emptySelector = '#fines-fpu-upload-errors-empty';
  const tableSelector = '#fines-fpu-upload-errors-table';

  let readDraftAccounts: Mock<OpalFines['getDraftAccounts']>;
  let clearDraftAccountsCache: Mock<OpalFines['clearDraftAccountsCache']>;

  const render = async () => {
    const fixture = TestBed.createComponent(FinesFpuUploadErrorsComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    readDraftAccounts = vi.fn<OpalFines['getDraftAccounts']>().mockReturnValue(of(emptyResponse));
    clearDraftAccountsCache = vi.fn<OpalFines['clearDraftAccountsCache']>();
    TestBed.configureTestingModule({
      imports: [FinesFpuUploadErrorsComponent],
      providers: [
        provideRouter([]),
        { provide: OpalFines, useValue: { getDraftAccounts: readDraftAccounts, clearDraftAccountsCache } },
      ],
    });
    TestBed.inject(GlobalStore).setUserState(FINES_FPU_PAYLOAD_USER_STATE_MOCK);
  });

  it('shows loading until the failure list arrives and counts the tickets displayed', async () => {
    const pendingRead = new Subject<IOpalFinesDraftAccountsResponse>();
    readDraftAccounts.mockReturnValue(pendingRead);
    const fixture = await render();
    const page = fixture.nativeElement as HTMLElement;

    expect(page.querySelector('[aria-live="polite"]')?.textContent).toContain(loadingMessage);
    expect(page.textContent).not.toContain(instructions);
    expect(fixture.componentInstance.count()).toBeNull();
    expect(readDraftAccounts).toHaveBeenCalledExactlyOnceWith({
      source: 'VPFPO',
      statuses: ['PUBLISHING_FAILED'],
      businessUnitIds: [78, 12, 90],
    });
    expect(clearDraftAccountsCache).toHaveBeenCalledOnce();
    expect(clearDraftAccountsCache.mock.invocationCallOrder[0]).toBeLessThan(
      readDraftAccounts.mock.invocationCallOrder[0],
    );

    pendingRead.next(errorResponse);
    pendingRead.complete();
    fixture.detectChanges();

    expect(page.textContent).not.toContain(loadingMessage);
    expect(page.querySelector('p.govuk-body')?.textContent).toBe(instructions);
    const table = page.querySelector(tableSelector);
    const region = table?.closest('section');
    expect(region?.getAttribute('aria-labelledby')).toBe(page.querySelector('h2')?.id);
    expect(region?.hasAttribute('tabindex')).toBe(false);
    expect(table?.textContent).toContain('Example defendant');
    expect(page.querySelector(emptySelector)).toBeNull();
    expect(page.querySelectorAll('tbody tr')).toHaveLength(1);
    expect(fixture.componentInstance.count()).toBe(1);
  });

  it('uses the latest read after a publication and ignores the prior response', async () => {
    const obsoleteRead = new Subject<IOpalFinesDraftAccountsResponse>();
    const currentRead = new Subject<IOpalFinesDraftAccountsResponse>();
    readDraftAccounts.mockReturnValueOnce(obsoleteRead).mockReturnValueOnce(currentRead);
    const fixture = await render();
    const page = fixture.nativeElement as HTMLElement;

    TestBed.inject(FinesFpuStore).recordPublication();
    fixture.detectChanges();
    await fixture.whenStable();

    obsoleteRead.next(errorResponse);
    obsoleteRead.complete();
    fixture.detectChanges();

    expect(readDraftAccounts).toHaveBeenCalledTimes(2);
    expect(clearDraftAccountsCache).toHaveBeenCalledTimes(2);
    expect(page.querySelector(tableSelector)).toBeNull();
    expect(page.textContent).toContain(loadingMessage);
    expect(fixture.componentInstance.count()).toBeNull();

    currentRead.next(emptyResponse);
    currentRead.complete();
    fixture.detectChanges();

    expect(page.querySelector(emptySelector)?.textContent).toBe('No system processing errors.');
    expect(page.textContent).not.toContain(instructions);
    expect(fixture.componentInstance.count()).toBe(0);
  });

  it('leaves the result unavailable when the failure list request fails', async () => {
    readDraftAccounts.mockReturnValue(throwError(() => new Error('Example HTTP failure')));
    const fixture = await render();
    const page = fixture.nativeElement as HTMLElement;

    expect(page.querySelector('h2')?.textContent).toBe('Upload errors');
    expect(page.textContent).not.toContain(loadingMessage);
    expect(page.querySelector(emptySelector)).toBeNull();
    expect(page.querySelector(tableSelector)).toBeNull();
    expect(fixture.componentInstance.count()).toBeNull();
  });

  it('shows the empty state without a read when the user has no eligible business units', async () => {
    TestBed.inject(GlobalStore).setUserState({ ...FINES_FPU_PAYLOAD_USER_STATE_MOCK, business_unit_users: [] });
    const fixture = await render();
    const page = fixture.nativeElement as HTMLElement;

    expect(page.querySelector(emptySelector)?.textContent).toBe('No system processing errors.');
    expect(fixture.componentInstance.count()).toBe(0);
    expect(readDraftAccounts).not.toHaveBeenCalled();
    expect(clearDraftAccountsCache).not.toHaveBeenCalled();
  });

  it.each([
    { nextTitle: null, expectedTitle: 'OPAL - Fixed Penalty uploads' },
    { nextTitle: 'OPAL - Ticket history details', expectedTitle: 'OPAL - Ticket history details' },
  ])('sets the Upload errors title and leaves $expectedTitle on destruction', async ({ nextTitle, expectedTitle }) => {
    const title = TestBed.inject(Title);
    const fixture = await render();

    expect(title.getTitle()).toBe('OPAL - Fixed Penalty uploads - Upload errors');
    if (nextTitle) {
      title.setTitle(nextTitle);
    }
    fixture.destroy();

    expect(title.getTitle()).toBe(expectedTitle);
  });
});

import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { httpErrorInterceptor } from '@hmcts/opal-frontend-common/interceptors/http-error';
import { AppInsightsService } from '@hmcts/opal-frontend-common/services/app-insights-service';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { FinesReportsSummaryListTableWrapperComponent } from './fines-reports-summary-list-table-wrapper.component';
import { FINES_REPORTS_SUMMARY_LIST_TABLE_WRAPPER_TABLE_SORT_DEFAULT } from './constants/fines-reports-summary-list-table-wrapper-table-sort-default.constant';
import { IFinesReportsSummaryListTableData } from '../interfaces/fines-reports-summary-list-table-data.interface';

describe('FinesReportsSummaryListTableWrapperComponent', () => {
  let component: FinesReportsSummaryListTableWrapperComponent;
  let fixture: ComponentFixture<FinesReportsSummaryListTableWrapperComponent>;
  let http: HttpTestingController;
  const pdf = { code: 'PDF', display_name: 'PDF', mime_type: 'application/pdf' };
  const row: IFinesReportsSummaryListTableData = {
    'Date and time': 1,
    Title: 'Cash Till Report',
    'Business unit': 'Test business unit',
    'Created by': 'Test user',
    Status: 'Ready',
    instanceId: '1',
    dateTimeDisplay: '08 Jun 2026 at 09:15',
    isDownloadable: true,
    supportedFileTypes: ['CSV', 'PDF'],
  };
  const downloadButton = (instanceId = '1'): HTMLButtonElement =>
    fixture.nativeElement.querySelector(`#report-download-${instanceId}-PDF`);
  const clickDownload = (instanceId = '1') => {
    downloadButton(instanceId).click();
    return http.expectOne(`/opal-fines-service/report-instances/${instanceId}/content`);
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FinesReportsSummaryListTableWrapperComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([httpErrorInterceptor])),
        provideHttpClientTesting(),
        { provide: AppInsightsService, useValue: { logException: vi.fn() } },
      ],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(FinesReportsSummaryListTableWrapperComponent);
    component = fixture.componentInstance;
    component.tableData = [{ ...row }];
    fixture.componentRef.setInput('fileTypes', [pdf]);
  });

  afterEach(() => {
    http.verify();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('should use the Fines report page size and default sort state', () => {
    fixture.detectChanges();
    expect(component.itemsPerPageSignal()).toBe(25);
    expect(component.sortStateSignal()).toEqual(FINES_REPORTS_SUMMARY_LIST_TABLE_WRAPPER_TABLE_SORT_DEFAULT);
  });

  it('should announce the new page and focus its first date cell after rendering', async () => {
    component.tableData = [{ ...row }, { ...row, 'Date and time': 2, instanceId: '2' }];
    fixture.componentRef.setInput('paginationPageTitle', 'Template search and retrieve');
    component.itemsPerPageSignal.set(1);
    fixture.detectChanges();
    const previousFirstCell = fixture.nativeElement.querySelector('td#reportInstanceDateTime-0');

    component.onPageChange(2);
    fixture.detectChanges();
    await fixture.whenStable();

    const firstCell = fixture.nativeElement.querySelector('td#reportInstanceDateTime-0') as HTMLTableCellElement;
    expect(firstCell).not.toBe(previousFirstCell);
    expect(firstCell.textContent).toContain('08 Jun 2026 at 09:15');
    expect(firstCell.getAttribute('tabindex')).toBe('-1');
    expect(document.activeElement).toBe(firstCell);
    expect(fixture.nativeElement.querySelector('output').textContent?.trim()).toBe(
      'Template search and retrieve, page 2 of 2',
    );
  });

  it('should apply an existing sort state input', () => {
    component.existingSortState = {
      'Date and time': 'none',
      Title: 'ascending',
      'Business unit': 'none',
      'Created by': 'none',
      Status: 'none',
    };
    expect(component.abstractExistingSortState).toEqual(expect.objectContaining({ Title: 'ascending' }));
  });

  it('should link report instance dates to the report summary stub route', () => {
    fixture.detectChanges();
    const dateLink: HTMLAnchorElement = fixture.nativeElement.querySelector('#reportInstanceDateTime-0 a');
    expect(dateLink.getAttribute('href')).toBe('/summary/1');
    expect(dateLink.textContent?.trim()).toBe('08 Jun 2026 at 09:15');
  });

  it('should add a mapped PDF button alongside the unchanged CSV placeholder with a unique accessible purpose', () => {
    fixture.componentRef.setInput('fileTypes', [{ ...pdf, display_name: 'PDF document' }]);
    fixture.detectChanges();
    const actionCell: HTMLElement = fixture.nativeElement.querySelector('#reportInstanceAction-0');
    expect(actionCell.querySelectorAll('a')).toHaveLength(0);
    expect(actionCell.querySelectorAll('button')).toHaveLength(1);
    expect(actionCell.querySelector('span')?.textContent?.trim()).toBe('CSV');
    expect(downloadButton().tagName).toBe('BUTTON');
    expect(downloadButton().type).toBe('button');
    expect(downloadButton().firstChild?.textContent?.trim()).toBe('PDF document');
    expect(downloadButton().textContent).toContain('download for Cash Till Report, 08 Jun 2026 at 09:15, report 1');
    expect(downloadButton().hasAttribute('href')).toBe(false);
    expect(downloadButton().hasAttribute('aria-disabled')).toBe(false);
    expect(downloadButton().hasAttribute('aria-busy')).toBe(false);
  });

  it.each([
    { isDownloadable: false, supportedFileTypes: ['CSV', 'PDF'] },
    { isDownloadable: true, supportedFileTypes: ['CSV'] },
    { isDownloadable: true, supportedFileTypes: [] },
  ])('should omit the PDF action when the report is not eligible: %o', (changes) => {
    component.tableData = [{ ...row, ...changes }];
    fixture.detectChanges();
    expect(downloadButton()).toBeNull();
  });

  it('should omit the PDF action when there is no PDF mapping', () => {
    fixture.componentRef.setInput('fileTypes', []);
    fixture.detectChanges();
    expect(downloadButton()).toBeNull();
    expect(fixture.nativeElement.querySelector('#reportInstanceAction-0').textContent.trim()).toBe('CSV');
  });

  it('should save original PDF bytes with a PDF filename and request the same endpoint on repeat downloads', async () => {
    const createObjectURL = vi.fn().mockReturnValue('blob:report-download');
    const revokeObjectURL = vi.fn();
    vi.stubGlobal(
      'URL',
      class extends URL {
        static override createObjectURL = createObjectURL;
        static override revokeObjectURL = revokeObjectURL;
      },
    );
    const filenames: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      filenames.push(this.download);
    });
    fixture.detectChanges();
    const blob = new Blob(['%PDF-1.4\n%%EOF'], { type: 'application/pdf' });
    for (let attempt = 0; attempt < 2; attempt++) {
      const request = clickDownload();
      expect(request.request.headers.get('Accept')).toBe('application/pdf');
      expect(request.request.responseType).toBe('blob');
      request.flush(blob);
      fixture.detectChanges();
      expect(downloadButton().hasAttribute('aria-disabled')).toBe(false);
      expect(downloadButton().hasAttribute('aria-busy')).toBe(false);
    }
    expect(filenames).toEqual(['report-1.pdf', 'report-1.pdf']);
    expect(createObjectURL.mock.calls[0][0]).toBe(blob);
    expect(createObjectURL.mock.calls[1][0]).toBe(blob);
    await vi.waitFor(() => expect(revokeObjectURL).toHaveBeenCalledTimes(2));
  });

  it('should retain focus, announce a pending PDF and ignore repeated clicks until it can be retried', () => {
    fixture.detectChanges();
    const button = downloadButton();
    button.focus();
    const request = clickDownload();
    fixture.detectChanges();

    expect(button.getAttribute('aria-disabled')).toBe('true');
    expect(button.getAttribute('aria-busy')).toBe('true');
    expect(button.disabled).toBe(false);
    expect(document.activeElement).toBe(button);

    button.click();
    button.click();
    http.expectNone('/opal-fines-service/report-instances/1/content');

    const problem = new Blob([JSON.stringify({ title: 'Report unavailable' })], {
      type: 'application/problem+json',
    });
    request.flush(problem, { status: 500, statusText: 'Internal Server Error' });
    fixture.detectChanges();
    expect(TestBed.inject(GlobalStore).bannerError()).toMatchObject({
      error: true,
      title: 'There was a problem',
    });
    expect(fixture.nativeElement.querySelector('.govuk-error-summary')).toBeNull();
    expect(button.hasAttribute('aria-disabled')).toBe(false);
    expect(button.hasAttribute('aria-busy')).toBe(false);

    const retry = clickDownload();
    retry.error(new ProgressEvent('error'));
  });

  it('should allow different reports to download independently while suppressing repeats for each report', () => {
    component.tableData = [{ ...row }, { ...row, 'Date and time': 2, instanceId: '2' }];
    fixture.detectChanges();
    const firstRequest = clickDownload();
    const secondRequest = clickDownload('2');
    fixture.detectChanges();

    expect(downloadButton().getAttribute('aria-busy')).toBe('true');
    expect(downloadButton('2').getAttribute('aria-busy')).toBe('true');
    downloadButton().click();
    downloadButton('2').click();
    http.expectNone('/opal-fines-service/report-instances/1/content');
    http.expectNone('/opal-fines-service/report-instances/2/content');

    firstRequest.error(new ProgressEvent('error'));
    fixture.detectChanges();
    expect(downloadButton().hasAttribute('aria-busy')).toBe(false);
    expect(downloadButton('2').getAttribute('aria-busy')).toBe('true');

    const firstRetry = clickDownload();
    secondRequest.error(new ProgressEvent('error'));
    firstRetry.error(new ProgressEvent('error'));
  });

  it('should use the mapped media type rather than hardcoding the PDF Accept header', () => {
    fixture.componentRef.setInput('fileTypes', [{ ...pdf, mime_type: 'application/vnd.test.pdf' }]);
    fixture.detectChanges();
    const request = clickDownload();
    expect(request.request.headers.get('Accept')).toBe('application/vnd.test.pdf');
    request.error(new ProgressEvent('error'));
  });

  it('should cancel a pending PDF request when the table is destroyed', () => {
    fixture.detectChanges();
    const request = clickDownload();
    fixture.destroy();
    expect(request.cancelled).toBe(true);
  });

  it.each(['unknown', 'not-downloadable', 'unsupported', 'unmapped'])('should ignore stale %s actions', (state) => {
    if (state === 'not-downloadable') component.tableData = [{ ...row, isDownloadable: false }];
    if (state === 'unsupported') component.tableData = [{ ...row, supportedFileTypes: ['CSV'] }];
    if (state === 'unmapped') fixture.componentRef.setInput('fileTypes', []);
    fixture.detectChanges();
    component.onDownloadPdf(state === 'unknown' ? 'unknown' : '1');
    http.expectNone('/opal-fines-service/report-instances/1/content');
  });
});

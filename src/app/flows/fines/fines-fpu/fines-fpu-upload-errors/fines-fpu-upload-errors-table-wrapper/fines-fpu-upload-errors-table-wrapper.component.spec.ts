import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';
import { IFinesFpuUploadErrorRow } from '../../interfaces/fines-fpu-upload-error-row.interface';
import { FinesFpuUploadErrorsTableWrapperComponent } from './fines-fpu-upload-errors-table-wrapper.component';

describe('FinesFpuUploadErrorsTableWrapperComponent', () => {
  const detailsUrl = '/fines/accounts/fixed-penalty-uploads/ticket-history-details';
  const render = (rows: IFinesFpuUploadErrorRow[]): HTMLElement => {
    const fixture = TestBed.createComponent(FinesFpuUploadErrorsTableWrapperComponent);
    fixture.componentRef.setInput('rows', rows);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [FinesFpuUploadErrorsTableWrapperComponent],
      providers: [provideRouter([])],
    });
  });

  it('renders the accessible error table and links the defendant name to the draft account', () => {
    const page = render([
      {
        draftAccountId: 21,
        name: 'Example defendant',
        error: 'Example validation failure',
        ticketNumber: '001/21#fP',
        issuingAuthority: 'Example authority',
        businessUnitName: 'Example business unit',
      },
    ]);
    const region = page.querySelector('[role="region"]');
    const table = page.querySelector('table');
    const row = table?.querySelector('tbody tr');
    const rowHeader = row?.querySelector('th');
    const link = rowHeader?.querySelector('a');

    expect(region?.getAttribute('tabindex')).toBe('0');
    expect(region?.getAttribute('aria-labelledby')).toBe('fines-fpu-upload-errors-heading');
    expect(table?.caption?.textContent?.trim()).toBe('Fixed Penalty tickets with upload errors');
    expect(Array.from(table?.querySelectorAll('thead th') ?? [], (cell) => cell.textContent?.trim())).toEqual([
      'Name',
      'Error',
      'Ticket number',
      'Issuing authority',
      'Business unit',
    ]);
    expect(rowHeader?.getAttribute('scope')).toBe('row');
    expect(link?.textContent?.trim()).toContain('Example defendant');
    expect(link?.getAttribute('href')).toBe(`${detailsUrl}?draftAccountId=21`);
    expect(Array.from(row?.querySelectorAll('td') ?? [], (cell) => cell.textContent?.trim())).toEqual([
      'Example validation failure',
      '001/21#fP',
      'Example authority',
      'Example business unit',
    ]);
  });

  it.each([null, '', '   '])('uses the ticket number or draft ID for links with missing names (%s)', (blankNumber) => {
    const missingDetails = {
      name: null,
      error: null,
      ticketNumber: null,
      issuingAuthority: null,
      businessUnitName: null,
    };
    const page = render([
      { ...missingDetails, draftAccountId: 21, ticketNumber: 'TEST-21' },
      { ...missingDetails, draftAccountId: 22, ticketNumber: blankNumber },
    ]);
    const [ticketRow, draftRow] = Array.from(page.querySelectorAll('tbody tr'));
    const ticketLink = ticketRow.querySelector('a');
    const draftLink = draftRow.querySelector('a');

    expect(ticketLink?.textContent?.trim()).toMatch(/^Ticket TEST-21/);
    expect(ticketLink?.getAttribute('href')).toBe(`${detailsUrl}?draftAccountId=21`);
    expect(ticketLink?.querySelector('.govuk-visually-hidden')?.textContent).toContain('draft account 21');
    expect(ticketRow.querySelectorAll('td app-fines-not-provided')).toHaveLength(3);
    expect(draftLink?.textContent?.trim()).toMatch(/^Draft account 22/);
    expect(draftLink?.getAttribute('href')).toBe(`${detailsUrl}?draftAccountId=22`);
    expect(draftLink?.querySelector('.govuk-visually-hidden')?.textContent).toContain('draft account 22');
    expect(draftRow.querySelectorAll('td app-fines-not-provided')).toHaveLength(4);
  });
});

import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';
import { IFinesFpuPublishedAccount } from '../../interfaces/fines-fpu-published-account.interface';
import { FinesFpuPublishedTableWrapperComponent } from './fines-fpu-published-table-wrapper.component';

const publishedAccount: IFinesFpuPublishedAccount = {
  draftAccountId: 61,
  accountRoute: '/fines/account/defendant/71/details',
  Account: 'TEST0061',
  Name: 'Example Defendant',
  'Ticket number': 'TEST-FP-061',
  Defendant: 'Adult',
  'Date of birth': '2001-03-04',
  'Address line 1': 'Test Building',
  'Business unit': 'East Example',
  Imposed: 95,
};

describe('FinesFpuPublishedTableWrapperComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  function render(accounts: IFinesFpuPublishedAccount[]) {
    const fixture = TestBed.createComponent(FinesFpuPublishedTableWrapperComponent);
    fixture.componentRef.setInput('publishedAccounts', accounts);
    fixture.componentRef.setInput('canViewAccounts', true);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    const table = element.querySelector('table')!;
    return { fixture, table, element };
  }

  it('renders the sortable table with linked account numbers and formatted date and money values', () => {
    const { table } = render([publishedAccount]);
    const cells = Array.from(table.rows[1].cells);
    const link = cells[0].querySelector('a');
    expect(table.caption?.textContent?.trim()).toBe(
      'Fixed Penalty accounts published today. Column headers with buttons are sortable.',
    );
    expect(link?.getAttribute('href')).toBe('/fines/account/defendant/71/details');
    expect(link?.textContent?.replace(/\s+/g, ' ').trim()).toBe('TEST0061 account at a glance for Example Defendant');
    expect(cells.slice(1).map((cell) => cell.textContent?.trim())).toEqual([
      'Example Defendant',
      'TEST-FP-061',
      'Adult',
      '04 Mar 2001',
      'Test Building',
      'East Example',
      '£95.00',
    ]);
    expect(cells[7].classList).toContain('govuk-table__cell--numeric');
    expect(table.rows[0].cells[7].classList).toContain('govuk-table__header--numeric');
  });

  it('supplies link context when the defendant name is missing', () => {
    const { table } = render([{ ...publishedAccount, Name: null }]);
    expect(table.querySelector('tbody a')?.textContent?.trim()).toBe('TEST0061 account at a glance');
  });

  it('renders unlinked account numbers and placeholders for missing values', () => {
    const { table } = render([
      { ...publishedAccount, accountRoute: null, 'Date of birth': null, 'Address line 1': '', Imposed: null },
      { ...publishedAccount, draftAccountId: 62, Account: null },
    ]);
    const [firstRow, secondRow] = Array.from(table.tBodies[0].rows);
    expect(firstRow.cells[0].textContent?.trim()).toBe('TEST0061');
    expect(firstRow.cells[0].hasAttribute('aria-label')).toBe(false);
    for (const missing of [firstRow.cells[4], firstRow.cells[5], firstRow.cells[7], secondRow.cells[0]]) {
      expect(missing.querySelector('[aria-hidden="true"]')?.textContent).toBe('—');
      expect(missing.getAttribute('aria-label')).toBe('No data');
    }
    expect(table.querySelector('tbody a')).toBeNull();
  });

  it.each([
    ['Account', 0],
    ['Name', 1],
    ['Ticket number', 2],
    ['Defendant', 3],
    ['Date of birth', 4],
    ['Address line 1', 5],
    ['Business unit', 6],
    ['Imposed', 7],
  ] as const)('sorts %s in either direction and announces the selected order', (column, index) => {
    const laterRow = {
      ...publishedAccount,
      draftAccountId: 62,
      Account: 'TEST0062',
      Name: 'Zulu Defendant',
      'Ticket number': 'TEST-FP-062',
      Defendant: 'Company',
      'Date of birth': '2002-02-01',
      'Address line 1': 'West Road',
      'Business unit': 'West Example',
      Imposed: 150,
    };
    const { fixture, table, element } = render([laterRow, publishedAccount]);
    const header = table.rows[0].cells[index];
    const button = header.querySelector('button')!;
    const status = element.querySelector('output[aria-live="polite"]');
    expect(button.textContent?.trim()).toBe(column);
    expect(header.getAttribute('aria-sort')).toBe('none');
    expect(status?.textContent?.trim()).toBe('');

    button.click();
    fixture.detectChanges();
    expect(header.getAttribute('aria-sort')).toBe('ascending');
    expect(element.querySelector('output')).toBe(status);
    expect(status?.textContent?.trim()).toBe(`Sorted by ${column} (ascending)`);
    expect(table.rows[1].cells[0].textContent).toContain('TEST0061');

    button.click();
    fixture.detectChanges();
    expect(header.getAttribute('aria-sort')).toBe('descending');
    expect(status?.textContent?.trim()).toBe(`Sorted by ${column} (descending)`);
    expect(table.rows[1].cells[0].textContent).toContain('TEST0062');
  });
});

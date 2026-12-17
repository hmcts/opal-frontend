import { HistoryTransformationService } from '@hmcts/opal-frontend-common/services/history-transformation-service';
import { UtilsService } from '@hmcts/opal-frontend-common/services/utils-service';
import { FINES_SUSPENSE_ITEM_HISTORY_MOCK } from '../../mocks/fines-suspense-item-history.mock';
import { mapSuspenseHistory } from '../../utils/fines-suspense-item-history.utils';
import { OPAL_FINES_SOURCE_MAPPINGS_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-source-mappings.mock';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { FINES_DEFAULT_VALUES } from '../../../constants/fines-default-values.constant';
import { OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-suspense-item-summary.mock';
import { FinesSuspenseItemResultsFoundComponent } from './fines-suspense-item-results-found.component';

describe('FinesSuspenseItemResultsFoundComponent', () => {
  let fixture: ComponentFixture<FinesSuspenseItemResultsFoundComponent>;
  let page: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [FinesSuspenseItemResultsFoundComponent] }).compileComponents();
    fixture = TestBed.createComponent(FinesSuspenseItemResultsFoundComponent);
    fixture.componentRef.setInput('summary', structuredClone(OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK));
    fixture.detectChanges();
    page = fixture.nativeElement;
  });

  it('shows a labelled, expandable Transfer or repay menu and Reverse only when permitted', () => {
    expect(page.querySelector('#suspense-item-management-actions')).toBeNull();
    fixture.componentRef.setInput('canManage', true);
    fixture.detectChanges();
    const toggle = page.querySelector<HTMLButtonElement>('.moj-button-menu__toggle-button')!;
    const menu = page.querySelector<HTMLUListElement>('#suspense-item-transfer-repay-menu')!;
    expect(toggle.textContent?.trim()).toBe('Transfer or repay');
    expect(toggle.getAttribute('aria-controls')).toBe(menu.id);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(menu.hidden).toBe(true);
    toggle.click();
    fixture.detectChanges();
    expect(menu.hidden).toBe(false);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(
      Array.from(menu.querySelectorAll('button'), (button) => ({
        text: button.textContent?.trim(),
        type: button.type,
        tabIndex: button.tabIndex,
      })),
    ).toEqual([
      { text: 'Transfer to defendant', type: 'button', tabIndex: 0 },
      { text: 'Transfer to HMCTS/Other', type: 'button', tabIndex: 0 },
      { text: 'Repay to defendant', type: 'button', tabIndex: 0 },
      { text: 'Repay to third party', type: 'button', tabIndex: 0 },
    ]);
    expect(page.querySelector<HTMLButtonElement>('#suspense-item-reverse')?.type).toBe('button');
    expect(page.textContent).not.toMatch(/Add (suspense )?note/i);
    toggle.click();
    fixture.detectChanges();
    expect(menu.hidden).toBe(true);
    fixture.componentRef.setInput('canManage', false);
    fixture.detectChanges();
    expect(page.querySelector('#suspense-item-management-actions')).toBeNull();
  });

  it('shows the returned business unit, reference, created date and type using semantic headings', () => {
    expect(page.querySelector('.govuk-caption-l')?.textContent?.trim()).toBe('Camden and Islington');
    expect(page.querySelectorAll('h1')).toHaveLength(1);
    expect(page.querySelector('h1')?.textContent?.replace(/\s+/g, ' ').trim()).toBe('Camden and Islington 1234');
    expect(page.querySelector('#suspense-item-created')?.textContent?.trim()).toBe('20 October 2026');
    expect(page.querySelector('time')?.getAttribute('datetime')).toBe('2026-10-20T10:00:00');
    expect(page.querySelector('#suspense-item-type')?.textContent?.trim()).toBe('Unidentified (UN)');
    expect(Array.from(page.querySelectorAll('h2'), (heading) => heading.textContent?.trim())).toEqual([
      'Created',
      'Type',
      'Details',
      'Balance',
      'History and notes',
    ]);
    expect(page.querySelector('h3, h4, h5, h6, table, button, select')).toBeNull();
    expect(page.textContent).not.toContain('Suspense item not found');
    expect(page.querySelectorAll('app-fines-not-provided')).toHaveLength(1);
    expect(page.querySelector('#suspense-item-details app-fines-not-provided')).not.toBeNull();
  });

  it.each([
    ['0.00', '£0.00'],
    ['120.00', '£120.00'],
    ['1234.56', '£1,234.56'],
  ])('formats the returned balance %s as %s', (balance, expected) => {
    fixture.componentRef.setInput('summary', { ...OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK, balance });
    fixture.detectChanges();
    expect(page.querySelector('#suspense-item-balance')?.textContent?.trim()).toBe(expected);
    expect(page.querySelector('#suspense-item-balance app-fines-not-provided')).toBeNull();
  });

  it('preserves a negative balance and gives it accessible wording', () => {
    fixture.componentRef.setInput('summary', { ...OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK, balance: '-12.34' });
    fixture.detectChanges();
    const balance = page.querySelector('#suspense-item-balance')!;
    expect(balance.querySelector('[aria-hidden="true"]')?.textContent).toBe('-£12.34');
    expect(balance.querySelector('.govuk-visually-hidden')?.textContent).toBe('minus £12.34');
  });

  it('shows the shared missing-value display until a creating-transaction description is supplied', () => {
    const details = page.querySelector('#suspense-item-details')!;
    expect(details.querySelector('app-fines-not-provided')).not.toBeNull();
    expect(details.textContent?.trim()).toBe(FINES_DEFAULT_VALUES.notProvidedLabel);
  });

  it('renders a supplied creating-transaction description as text and clears it when removed', () => {
    const description = 'Auto payment | Account number: 0123456AS | Source: DWP';
    fixture.componentRef.setInput('creatingTransactionDetails', description);
    fixture.detectChanges();
    const details = page.querySelector('#suspense-item-details')!;
    expect(details.textContent?.trim()).toBe(description);
    expect(details.querySelector('app-fines-not-provided')).toBeNull();

    fixture.componentRef.setInput('creatingTransactionDetails', null);
    fixture.detectChanges();
    expect(details.querySelector('app-fines-not-provided')).not.toBeNull();
    expect(details.textContent).not.toContain(description);
  });

  it('does not interpret markup inside a supplied description as HTML', () => {
    const description = '<strong>Payment reference</strong> | Source: DWP';
    fixture.componentRef.setInput('creatingTransactionDetails', description);
    fixture.detectChanges();
    const details = page.querySelector('#suspense-item-details')!;
    expect(details.textContent?.trim()).toBe(description);
    expect(details.querySelector('strong')).toBeNull();
  });

  it('replaces every summary field when a different item is supplied', () => {
    fixture.componentRef.setInput('summary', {
      ...OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK,
      suspense_item_id: 19765002,
      suspense_item_number: '9765002',
      business_unit_details: { business_unit_id: 77, business_unit_name: 'Camberwell Green' },
      created_date: '2026-12-02T09:00:00',
      suspense_item_type: { item_type: 'OF', item_type_display_name: 'Fines overpayment' },
      balance: '0.00',
    });
    fixture.detectChanges();
    expect(page.querySelector('h1')?.textContent?.replace(/\s+/g, ' ').trim()).toBe('Camberwell Green 9765002');
    expect(page.querySelector('#suspense-item-created')?.textContent?.trim()).toBe('02 December 2026');
    expect(page.querySelector('#suspense-item-type')?.textContent?.trim()).toBe('Fines overpayment (OF)');
    expect(page.querySelector('#suspense-item-balance')?.textContent?.trim()).toBe('£0.00');
    expect(page.textContent).not.toContain('Camden and Islington');
    expect(page.textContent).not.toContain('125.50');
    expect(page.textContent).not.toContain('19765002');
  });

  it('renders mapped transactions and notes newest first, comparing times within the same day', () => {
    const history = structuredClone(FINES_SUSPENSE_ITEM_HISTORY_MOCK);
    const rows = mapSuspenseHistory(
      history,
      OPAL_FINES_SOURCE_MAPPINGS_MOCK,
      TestBed.inject(HistoryTransformationService),
      TestBed.inject(UtilsService),
    );
    const before = structuredClone(rows);
    fixture.componentRef.setInput('historyRows', rows);
    fixture.detectChanges();
    const tableRows = Array.from(page.querySelectorAll('tbody tr'));
    expect(tableRows).toHaveLength(3);
    expect(tableRows[0].textContent).toContain('Checking the payment reference.');
    expect(tableRows[1].textContent).toContain('Later finance user');
    expect(tableRows[1].textContent).toContain('DR');
    expect(tableRows[2].textContent?.replace(/\s+/g, ' ')).toContain(
      'Auto payment | Account number: 0123456AC | Source: NatWest',
    );
    expect(tableRows[2].textContent).toContain('CR');
    expect(rows).toEqual(before);
    expect(Array.from(page.querySelectorAll('thead th'), (heading) => heading.textContent?.trim())).toEqual([
      'Date',
      'User',
      'Type',
      'Details',
      'Amount',
    ]);
  });

  it('replaces history rows on another item and removes old rows when cleared', () => {
    fixture.componentRef.setInput(
      'historyRows',
      mapSuspenseHistory(
        FINES_SUSPENSE_ITEM_HISTORY_MOCK,
        [],
        TestBed.inject(HistoryTransformationService),
        TestBed.inject(UtilsService),
      ),
    );
    fixture.detectChanges();
    const replacement = structuredClone(FINES_SUSPENSE_ITEM_HISTORY_MOCK);
    replacement.suspense_transactions = [];
    replacement.suspense_notes![0].note.note_text = 'A different item note';
    fixture.componentRef.setInput(
      'historyRows',
      mapSuspenseHistory(replacement, [], TestBed.inject(HistoryTransformationService), TestBed.inject(UtilsService)),
    );
    fixture.detectChanges();
    expect(page.querySelectorAll('tbody tr')).toHaveLength(1);
    expect(page.textContent).toContain('A different item note');
    expect(page.textContent).not.toContain('Checking the payment reference.');
    expect(page.textContent).not.toContain('Auto payment');
    fixture.componentRef.setInput('historyRows', []);
    fixture.detectChanges();
    expect(page.querySelector('table')).toBeNull();
    expect(page.querySelector('#history-and-notes-no-results')?.textContent).toBe('No results found.');
  });

  it('renders description and note markup as text', () => {
    const history = structuredClone(FINES_SUSPENSE_ITEM_HISTORY_MOCK);
    history.suspense_notes![0].note.note_text = '<img src=x onerror="alert(1)">';
    fixture.componentRef.setInput(
      'historyRows',
      mapSuspenseHistory(history, [], TestBed.inject(HistoryTransformationService), TestBed.inject(UtilsService)),
    );
    fixture.detectChanges();
    expect(page.querySelector('table img')).toBeNull();
    expect(page.textContent).toContain('<img src=x onerror="alert(1)">');
  });
  it.each([
    ['<img src=x onerror="alert(1)">', '<img src=x onerror="alert(1)">'],
    ['', '—'],
  ])('renders the fallback for an unknown event named %j as plain text', (name, expected) => {
    const rows = mapSuspenseHistory(
      {
        suspense_transactions: [
          {
            ...FINES_SUSPENSE_ITEM_HISTORY_MOCK.suspense_transactions[0],
            transaction_type: { transaction_type_code: 'NEW', transaction_type_display_name: name },
            details: { new_layout: { internal_field: 'Not display text' } },
          },
        ],
      },
      [],
      TestBed.inject(HistoryTransformationService),
      TestBed.inject(UtilsService),
    );
    fixture.componentRef.setInput('historyRows', rows);
    fixture.detectChanges();
    expect(page.querySelector('#history-and-notes-details-0')?.textContent?.trim()).toBe(expected);
    expect(page.querySelector('table img')).toBeNull();
    expect(page.textContent).not.toContain('Not display text');
    expect(page.textContent).not.toContain('[object Object]');
  });
});

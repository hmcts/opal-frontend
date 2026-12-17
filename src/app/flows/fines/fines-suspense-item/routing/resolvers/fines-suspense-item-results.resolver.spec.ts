import { FINES_SUSPENSE_ITEM_HISTORY_MOCK } from '../../mocks/fines-suspense-item-history.mock';
import { OPAL_FINES_SOURCE_MAPPINGS_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-source-mappings.mock';
import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, convertToParamMap, RedirectCommand, RouterStateSnapshot } from '@angular/router';
import { firstValueFrom, isObservable, of, Subject, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-suspense-item-summary.mock';
import { OPAL_FINES_SUSPENSE_ITEM_SUMMARY_EMPTY_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-suspense-item-summary-empty.mock';
import { FinesSuspenseItemStore } from '../../stores/fines-suspense-item.store';
import { finesSuspenseItemResultsResolver } from './fines-suspense-item-results.resolver';

describe('finesSuspenseItemResultsResolver', () => {
  const getSuspenseItemSummary = vi.fn();
  const clearCache = vi.fn();
  const getSuspenseItemHistory = vi.fn();
  const getSourceMappings = vi.fn();

  beforeEach(() => {
    getSuspenseItemSummary.mockReset().mockReturnValue(of(OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK));
    clearCache.mockReset();
    getSuspenseItemHistory.mockReset().mockReturnValue(of(structuredClone(FINES_SUSPENSE_ITEM_HISTORY_MOCK)));
    getSourceMappings.mockReset().mockReturnValue(of(OPAL_FINES_SOURCE_MAPPINGS_MOCK));
    TestBed.configureTestingModule({
      providers: [
        {
          provide: OpalFines,
          useValue: { getSuspenseItemSummary, clearCache, getSuspenseItemHistory, getSourceMappings },
        },
      ],
    });
    TestBed.inject(FinesSuspenseItemStore).setSelectedBusinessUnit(22, 'Test BU');
    TestBed.inject(FinesSuspenseItemStore).setSearchCriteria({
      businessUnitId: 22,
      businessUnitName: 'Test BU',
      reference: '001234',
    });
  });

  async function resolve() {
    const route = { paramMap: convertToParamMap({ suspenseItemId: '001234' }) } as ActivatedRouteSnapshot;
    const result = TestBed.runInInjectionContext(() =>
      finesSuspenseItemResultsResolver(route, {} as RouterStateSnapshot),
    );
    const resolved = await (isObservable(result) ? firstValueFrom(result) : result);
    if (resolved instanceof RedirectCommand) throw new Error('Unexpected resolver redirect');
    return resolved;
  }

  it('fetches a fresh summary with the submitted BU and reference', async () => {
    const result = await resolve();
    expect(result?.summary).toEqual(OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK);
    expect(result?.historyRows).toHaveLength(3);
    expect(result?.creatingTransactionDetails).toBe('Auto payment | Account number: 0123456AC | Source: NatWest');
    expect(getSuspenseItemHistory).toHaveBeenCalledExactlyOnceWith(
      22,
      OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK.suspense_item_id,
    );
    expect(clearCache).toHaveBeenCalledExactlyOnceWith('suspenseItemSummaryCache$');
    expect(getSuspenseItemSummary).toHaveBeenCalledExactlyOnceWith(22, '001234');
  });

  it('uses the complete submitted search when the draft BU has since changed', async () => {
    const store = TestBed.inject(FinesSuspenseItemStore);
    store.setSelectedBusinessUnit(23, 'Amended BU');

    await resolve();

    expect(getSuspenseItemSummary).toHaveBeenCalledExactlyOnceWith(22, '001234');
    expect(store.selectedBusinessUnitId()).toBe(22);
    expect(store.selectedBusinessUnitName()).toBe('Test BU');
  });

  it('formats the backend flat payer object and reuses it for the creating transaction Details', async () => {
    const history = structuredClone(FINES_SUSPENSE_ITEM_HISTORY_MOCK);
    history.suspense_transactions[0].transaction_type = {
      transaction_type_code: 'MS',
      transaction_type_display_name: 'Miscellaneous',
    };
    history.suspense_transactions[0].details = {
      payment_details: {
        received_from: 'Third Party',
        payment_method: 'CT',
        payment_source: { payment_source: 'ALLPAY' },
        payment_reference: 'ABC123',
      },
      payer_details: {
        payer_type: 'Individual',
        payer_name: 'Dr Jo Payer',
        payer_address: '8 Payer Road, KL1 2MN',
      },
    };
    getSuspenseItemHistory.mockReturnValue(of(history));

    const result = (await resolve())!;
    const expectedDetails =
      'Manual payment | Received from: 3rd party | Method: CT | Source: allpay | Reference: ABC123 | Payer: Individual | Dr Jo Payer | 8 Payer Road, KL1 2MN';
    expect(result.historyRows[0].Details).toBe(expectedDetails);
    expect(result.creatingTransactionDetails).toBe(expectedDetails);
  });

  it('represents an empty successful summary as no match', async () => {
    getSuspenseItemSummary.mockReturnValue(of(OPAL_FINES_SUSPENSE_ITEM_SUMMARY_EMPTY_MOCK));
    await expect(resolve()).resolves.toBeNull();
    expect(getSuspenseItemHistory).not.toHaveBeenCalled();
    expect(getSourceMappings).not.toHaveBeenCalled();
  });

  it.each([0, 400, 401, 403, 404, 500])('propagates status %s rather than treating it as no match', async (status) => {
    const error = new HttpErrorResponse({ status });
    getSuspenseItemSummary.mockReturnValue(throwError(() => error));
    await expect(resolve()).rejects.toBe(error);
  });

  it('keeps a newer BU selection when a pending request fails', async () => {
    const pending = new Subject<typeof OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK>();
    getSuspenseItemSummary.mockReturnValueOnce(pending);
    const result = resolve();
    const store = TestBed.inject(FinesSuspenseItemStore);
    store.setSelectedBusinessUnit(23, 'Amended BU');

    const error = new HttpErrorResponse({ status: 500 });
    pending.error(error);

    await expect(result).rejects.toBe(error);
    expect(store.selectedBusinessUnitId()).toBe(23);
    expect(store.selectedBusinessUnitName()).toBe('Amended BU');
  });

  it('propagates non-HTTP failures', async () => {
    const error = new Error('Unexpected lookup failure');
    getSuspenseItemSummary.mockReturnValue(throwError(() => error));
    await expect(resolve()).rejects.toBe(error);
  });

  it('waits for Summary and then for History and source mappings before resolving', async () => {
    const summary = new Subject<typeof OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK>();
    const history = new Subject<typeof FINES_SUSPENSE_ITEM_HISTORY_MOCK>();
    const sources = new Subject<typeof OPAL_FINES_SOURCE_MAPPINGS_MOCK>();
    getSuspenseItemSummary.mockReturnValue(summary);
    getSuspenseItemHistory.mockReturnValue(history);
    getSourceMappings.mockReturnValue(sources);
    const received = vi.fn();
    const result = resolve().then(received);
    expect(getSuspenseItemHistory).not.toHaveBeenCalled();
    expect(getSourceMappings).not.toHaveBeenCalled();
    summary.next(OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK);
    summary.complete();
    expect(getSuspenseItemHistory).toHaveBeenCalledExactlyOnceWith(
      22,
      OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK.suspense_item_id,
    );
    expect(received).not.toHaveBeenCalled();
    expect(getSourceMappings).toHaveBeenCalledOnce();
    history.next(FINES_SUSPENSE_ITEM_HISTORY_MOCK);
    history.complete();
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    expect(received).not.toHaveBeenCalled();

    sources.next(OPAL_FINES_SOURCE_MAPPINGS_MOCK);
    sources.complete();
    await result;
    expect(received).toHaveBeenCalledOnce();
  });

  it.each([0, 400, 401, 403, 404, 500])(
    'propagates History status %s without showing a false no-match result',
    async (status) => {
      const error = new HttpErrorResponse({ status });
      getSuspenseItemHistory.mockReturnValue(throwError(() => error));
      await expect(resolve()).rejects.toBe(error);
    },
  );

  it('propagates source-mapping failures', async () => {
    const error = new HttpErrorResponse({ status: 500 });
    getSourceMappings.mockReturnValue(throwError(() => error));
    await expect(resolve()).rejects.toBe(error);
  });

  it('selects the oldest full transaction timestamp from shuffled history and excludes older notes', async () => {
    const history = structuredClone(FINES_SUSPENSE_ITEM_HISTORY_MOCK);
    history.suspense_transactions.reverse();
    history.suspense_notes[0].posted_details.posted_date = '2020-01-01T00:00:00';
    const before = structuredClone(history);
    getSuspenseItemHistory.mockReturnValue(of(history));
    const result = (await resolve())!;
    const creatingRow = result.historyRows.find((row) => row.id === 'suspense-transaction-29765001')!;
    expect(result.creatingTransactionDetails).toBe('Auto payment | Account number: 0123456AC | Source: NatWest');
    expect(result.creatingTransactionDetails).toBe(creatingRow.Details);
    expect(result.historyRows[0].id).toBe('suspense-transaction-29765002');
    expect(history).toEqual(before);
  });

  it('does not substitute a later description when the creating transaction has null Details', async () => {
    const history = structuredClone(FINES_SUSPENSE_ITEM_HISTORY_MOCK);
    history.suspense_transactions[0].posted_details.posted_date = '2026-12-01T23:00:00';
    getSuspenseItemHistory.mockReturnValue(of(history));
    const result = (await resolve())!;
    expect(result.creatingTransactionDetails).toBeNull();
    expect(result.historyRows.some((row) => row.Details.includes('Auto payment'))).toBe(true);
  });

  it('resolves empty history with no creating-transaction description', async () => {
    getSuspenseItemHistory.mockReturnValue(
      of({ ...FINES_SUSPENSE_ITEM_HISTORY_MOCK, suspense_transactions: [], suspense_notes: [] }),
    );
    const result = (await resolve())!;
    expect(result.historyRows).toEqual([]);
    expect(result.creatingTransactionDetails).toBeNull();
  });

  it('loads fresh history for each resolved item without carrying rows or Details between searches', async () => {
    const first = (await resolve())!;
    getSuspenseItemSummary.mockReturnValue(
      of({ ...OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK, suspense_item_id: 999, suspense_item_number: '5678' }),
    );
    getSuspenseItemHistory.mockReturnValue(
      of({ ...FINES_SUSPENSE_ITEM_HISTORY_MOCK, suspense_transactions: [], suspense_notes: [] }),
    );
    const second = (await resolve())!;
    expect(first.historyRows).toHaveLength(3);
    expect(second.summary.suspense_item_number).toBe('5678');
    expect(second.historyRows).toEqual([]);
    expect(second.creatingTransactionDetails).toBeNull();
    expect(getSuspenseItemHistory).toHaveBeenLastCalledWith(22, 999);
    expect(clearCache).toHaveBeenCalledTimes(2);
  });

  it('retains a newer draft BU when History fails after Summary succeeds', async () => {
    const history = new Subject<typeof FINES_SUSPENSE_ITEM_HISTORY_MOCK>();
    getSuspenseItemHistory.mockReturnValue(history);
    const result = resolve();
    const store = TestBed.inject(FinesSuspenseItemStore);
    store.setSelectedBusinessUnit(23, 'Amended BU');
    const error = new HttpErrorResponse({ status: 500 });
    history.error(error);
    await expect(result).rejects.toBe(error);
    expect(store.selectedBusinessUnitId()).toBe(23);
  });
  it('reuses the unknown-event fallback in the creating-transaction summary', async () => {
    getSuspenseItemHistory.mockReturnValue(
      of({
        suspense_transactions: [
          {
            ...FINES_SUSPENSE_ITEM_HISTORY_MOCK.suspense_transactions[0],
            transaction_type: { transaction_type_code: 'NEW', transaction_type_display_name: 'New event' },
            details: { new_layout: 'Unrecognised' },
          },
        ],
      }),
    );
    const result = (await resolve())!;
    expect(result.historyRows).toHaveLength(1);
    expect(result.historyRows[0]).toMatchObject({ Type: 'New event (NEW)', Details: 'New event', Amount: 150 });
    expect(result.creatingTransactionDetails).toBe('New event');
  });
  it('does not treat a note as the creating transaction when the transaction collection is absent', async () => {
    getSuspenseItemHistory.mockReturnValue(of({ suspense_notes: FINES_SUSPENSE_ITEM_HISTORY_MOCK.suspense_notes }));
    const result = (await resolve())!;
    expect(result.historyRows).toHaveLength(1);
    expect(result.historyRows[0].Details).toBe('Checking the payment reference.');
    expect(result.creatingTransactionDetails).toBeNull();
  });
});

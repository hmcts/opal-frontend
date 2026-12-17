import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, convertToParamMap, RouterStateSnapshot } from '@angular/router';
import { firstValueFrom, isObservable, of, Subject, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-suspense-item-summary.mock';
import { OPAL_FINES_SUSPENSE_ITEM_SUMMARY_EMPTY_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-suspense-item-summary-empty.mock';
import { FinesSuspenseItemStore } from '../../stores/fines-suspense-item.store';
import { finesSuspenseItemSummaryResolver } from './fines-suspense-item-summary.resolver';

describe('finesSuspenseItemSummaryResolver', () => {
  const getSuspenseItemSummary = vi.fn();
  const clearCache = vi.fn();

  beforeEach(() => {
    getSuspenseItemSummary.mockReset().mockReturnValue(of(OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK));
    clearCache.mockReset();
    TestBed.configureTestingModule({
      providers: [{ provide: OpalFines, useValue: { getSuspenseItemSummary, clearCache } }],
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
      finesSuspenseItemSummaryResolver(route, {} as RouterStateSnapshot),
    );
    return isObservable(result) ? firstValueFrom(result) : result;
  }

  it('fetches a fresh summary with the submitted BU and reference', async () => {
    await expect(resolve()).resolves.toEqual(OPAL_FINES_SUSPENSE_ITEM_SUMMARY_MOCK);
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

  it('represents an empty successful summary as no match', async () => {
    getSuspenseItemSummary.mockReturnValue(of(OPAL_FINES_SUSPENSE_ITEM_SUMMARY_EMPTY_MOCK));
    await expect(resolve()).resolves.toBeNull();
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
});

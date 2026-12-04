import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FinesSuspenseItemStore } from '../stores/fines-suspense-item.store';
import { FinesSuspenseItemActionRejectComponent } from './fines-suspense-item-action-reject.component';

describe('FinesSuspenseItemActionRejectComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [FinesSuspenseItemActionRejectComponent],
      providers: [provideRouter([])],
    });
  });

  it('uses the complete submitted search for display and return, independently of draft BU changes', () => {
    const store = TestBed.inject(FinesSuspenseItemStore);
    store.setSearchCriteria({ businessUnitId: 73, businessUnitName: 'West London', reference: '001234' });
    store.setSelectedBusinessUnit(77, 'Camberwell Green');
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(FinesSuspenseItemActionRejectComponent);
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    expect(page.querySelector('.govuk-caption-l')?.textContent).toBe('001234 – West London');
    expect(page.textContent).not.toContain('Camberwell Green');

    store.setSearchCriteria({ businessUnitId: 77, businessUnitName: 'Camberwell Green', reference: '005678' });
    store.setSelectedBusinessUnit(73, 'West London');
    fixture.detectChanges();

    expect(page.querySelector('.govuk-caption-l')?.textContent).toBe('005678 – Camberwell Green');
    expect(page.textContent).not.toContain('001234');
    expect(page.textContent).not.toContain('West London');
    page.querySelector<HTMLAnchorElement>('opal-lib-govuk-cancel-link a')!.click();
    expect(navigate).toHaveBeenCalledExactlyOnceWith(['/', 'fines', 'suspense-item', '005678', 'results']);
  });

  it('clears the rejection content if the submitted search is removed', () => {
    const store = TestBed.inject(FinesSuspenseItemStore);
    store.setSearchCriteria({ businessUnitId: 73, businessUnitName: null, reference: '1234' });
    const fixture = TestBed.createComponent(FinesSuspenseItemActionRejectComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.govuk-caption-l').textContent).toBe('1234 – ');

    store.resetStore();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('h1')).toBeNull();
    expect(fixture.nativeElement.querySelector('p, a')).toBeNull();
    expect(fixture.nativeElement.textContent.trim()).toBe('');
  });
});

import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FinesSuspenseItemStore } from '../stores/fines-suspense-item.store';
import { FinesSuspenseItemActionRejectComponent } from './fines-suspense-item-action-reject.component';
import { FINES_SUSPENSE_ITEM_ACTIONS } from '../constants/fines-suspense-item-actions.constant';
import { TFinesSuspenseItemAction } from '../types/fines-suspense-item-action.type';

const rejectionScenarios = [
  {
    action: FINES_SUSPENSE_ITEM_ACTIONS.transferToDefendant,
    heading: 'You cannot transfer to the defendant from this suspense item',
    reason: 'There is no money to transfer.',
  },
  {
    action: FINES_SUSPENSE_ITEM_ACTIONS.transferToHmctsOrOther,
    heading: 'You cannot transfer to HMCTS/Other from this suspense item',
    reason: 'There is no money to transfer.',
  },
  {
    action: FINES_SUSPENSE_ITEM_ACTIONS.repayToDefendant,
    heading: 'You cannot repay to the defendant from this suspense item',
    reason: 'There is no money to repay.',
  },
  {
    action: FINES_SUSPENSE_ITEM_ACTIONS.repayToThirdParty,
    heading: 'You cannot repay to a third party from this suspense item',
    reason: 'There is no money to repay.',
  },
  {
    action: FINES_SUSPENSE_ITEM_ACTIONS.reverse,
    heading: 'You cannot reverse this suspense item',
    reason: 'There is no money to reverse.',
  },
] satisfies { action: TFinesSuspenseItemAction; heading: string; reason: string }[];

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
    store.setSelectedAction(FINES_SUSPENSE_ITEM_ACTIONS.transferToDefendant);
    store.setSelectedBusinessUnit(77, 'Camberwell Green');
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(FinesSuspenseItemActionRejectComponent);
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    expect(page.querySelector('.govuk-caption-l')?.textContent).toBe('001234 – West London');
    expect(page.textContent).not.toContain('Camberwell Green');
    expect(page.querySelector('h1')?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      '001234 – West London You cannot transfer to the defendant from this suspense item',
    );
    expect(page.querySelector('p')?.textContent).toBe('There is no money to transfer.');

    store.setSearchCriteria({ businessUnitId: 77, businessUnitName: 'Camberwell Green', reference: '005678' });
    store.setSelectedAction(FINES_SUSPENSE_ITEM_ACTIONS.transferToDefendant);
    store.setSelectedBusinessUnit(73, 'West London');
    fixture.detectChanges();

    expect(page.querySelector('.govuk-caption-l')?.textContent).toBe('005678 – Camberwell Green');
    expect(page.textContent).not.toContain('001234');
    expect(page.textContent).not.toContain('West London');
    page.querySelector<HTMLAnchorElement>('opal-lib-govuk-cancel-link a')!.click();
    expect(navigate).toHaveBeenCalledExactlyOnceWith(['/', 'fines', 'suspense-item', '005678', 'results']);
  });

  it.each(rejectionScenarios)(
    'displays only the designed heading and reason for $action',
    ({ action, heading, reason }) => {
      TestBed.inject(FinesSuspenseItemStore).setSearchCriteria({
        businessUnitId: 73,
        businessUnitName: 'West London',
        reference: '001234',
      });
      const fixture = TestBed.createComponent(FinesSuspenseItemActionRejectComponent);
      fixture.detectChanges();

      TestBed.inject(FinesSuspenseItemStore).setSelectedAction(action);
      fixture.detectChanges();

      const page: HTMLElement = fixture.nativeElement;
      expect(page.querySelectorAll('h1')).toHaveLength(1);
      expect(page.querySelector('h1')?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
        `001234 – West London ${heading}`,
      );
      expect(page.querySelector('p')?.textContent).toBe(reason);
      expect(page.querySelector('.govuk-caption-l')?.textContent).toBe('001234 – West London');
      expect(page.querySelector('opal-lib-govuk-cancel-link a')?.textContent?.trim()).toBe('Go back');
      for (const other of rejectionScenarios) {
        if (other.heading !== heading) expect(page.textContent).not.toContain(other.heading);
        if (other.reason !== reason) expect(page.textContent).not.toContain(other.reason);
      }
    },
  );

  it('shows no action content without a selection and removes stale content on a new search', () => {
    const store = TestBed.inject(FinesSuspenseItemStore);
    const criteria = { businessUnitId: 73, businessUnitName: 'West London', reference: '1234' };
    store.setSearchCriteria(criteria);
    const fixture = TestBed.createComponent(FinesSuspenseItemActionRejectComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('h1, p, a')).toBeNull();

    store.setSelectedAction(FINES_SUSPENSE_ITEM_ACTIONS.reverse);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('You cannot reverse this suspense item');

    store.setSearchCriteria(criteria);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('h1, p, a')).toBeNull();
  });

  it('clears the rejection content if the submitted search is removed', () => {
    const store = TestBed.inject(FinesSuspenseItemStore);
    store.setSearchCriteria({ businessUnitId: 73, businessUnitName: null, reference: '1234' });
    store.setSelectedAction(FINES_SUSPENSE_ITEM_ACTIONS.reverse);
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

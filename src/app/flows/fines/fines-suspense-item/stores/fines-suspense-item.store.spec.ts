import { FINES_SUSPENSE_ITEM_ACTIONS } from '../constants/fines-suspense-item-actions.constant';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { FinesSuspenseItemStore } from './fines-suspense-item.store';

describe('FinesSuspenseItemStore', () => {
  let store: InstanceType<typeof FinesSuspenseItemStore>;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    store = TestBed.inject(FinesSuspenseItemStore);
  });

  it('starts without a selected BU or unsaved changes', () => {
    expect(store.selectedBusinessUnitId()).toBeNull();
    expect(store.selectedBusinessUnitName()).toBeNull();
    expect(store.searchCriteria()).toBeNull();
    expect(store.resolveBusinessUnitId()).toBeNull();
    expect(store.selectedAction()).toBeNull();
    expect(store.unsavedChanges()).toBe(false);
  });

  it.each(Object.values(FINES_SUSPENSE_ITEM_ACTIONS))('records %s and clears it on a new search', (action) => {
    store.setSelectedAction(action);
    expect(store.selectedAction()).toBe(action);
    store.setSearchCriteria({ businessUnitId: 22, businessUnitName: 'Test BU', reference: '1234' });
    expect(store.selectedAction()).toBeNull();
  });

  it('retains the selected BU and allows it to be cleared', () => {
    store.setSelectedBusinessUnit(22, 'Test business unit');
    expect(store.resolveBusinessUnitId()).toBeNull();
    expect(store.selectedBusinessUnitId()).toBe(22);
    expect(store.selectedBusinessUnitName()).toBe('Test business unit');
    store.setSelectedBusinessUnit(35, 'West London');
    expect(store.selectedBusinessUnitId()).toBe(35);
    expect(store.selectedBusinessUnitName()).toBe('West London');
    store.setSelectedBusinessUnit(null, null);
    expect(store.selectedBusinessUnitId()).toBeNull();
    expect(store.selectedBusinessUnitName()).toBeNull();
    expect(store.unsavedChanges()).toBe(false);
  });

  it('tracks edits and allows them to be cleared without losing the BU', () => {
    store.setSelectedBusinessUnit(22, 'Test business unit');
    store.setUnsavedChanges(true);
    expect(store.unsavedChanges()).toBe(true);
    store.setUnsavedChanges(false);
    expect(store.unsavedChanges()).toBe(false);
    expect(store.selectedBusinessUnitId()).toBe(22);
    expect(store.selectedBusinessUnitName()).toBe('Test business unit');
  });

  it('keeps only the latest submitted search independently of later form edits', () => {
    store.setSelectedBusinessUnit(22, 'Submitted BU');
    store.setSearchCriteria({ businessUnitId: 22, businessUnitName: 'Submitted BU', reference: '1234' });
    store.setSelectedBusinessUnit(35, 'Amended BU');

    expect(store.searchCriteria()).toEqual({ businessUnitId: 22, businessUnitName: 'Submitted BU', reference: '1234' });
    expect(store.resolveBusinessUnitId()).toBe(22);
    store.setSearchCriteria({ businessUnitId: 35, businessUnitName: 'Amended BU', reference: '5678' });
    expect(store.searchCriteria()).toEqual({ businessUnitId: 35, businessUnitName: 'Amended BU', reference: '5678' });
    expect(store.resolveBusinessUnitId()).toBe(35);
    expect(store.selectedBusinessUnitId()).toBe(35);
    expect(store.selectedBusinessUnitName()).toBe('Amended BU');
  });

  it('retains the chosen action through draft edits and clears it on each submitted search', () => {
    const criteria = { businessUnitId: 22, businessUnitName: 'Test business unit', reference: '1234' };
    store.setSearchCriteria(criteria);
    store.setSelectedAction(FINES_SUSPENSE_ITEM_ACTIONS.repayToThirdParty);
    store.setSelectedBusinessUnit(35, 'West London');
    store.setUnsavedChanges(true);
    expect(store.selectedAction()).toBe(FINES_SUSPENSE_ITEM_ACTIONS.repayToThirdParty);
    expect(store.searchCriteria()).toEqual(criteria);

    // A retry of the same search must clear the old action too.
    store.setSearchCriteria(criteria);
    expect(store.selectedAction()).toBeNull();
    store.setSelectedAction(FINES_SUSPENSE_ITEM_ACTIONS.reverse);
    store.setSearchCriteria({ ...criteria, reference: '5678' });
    expect(store.selectedAction()).toBeNull();
    expect(store.searchCriteria()?.reference).toBe('5678');
  });

  it('clears the selected BU and unsaved changes when the journey is reset', () => {
    store.setSelectedBusinessUnit(22, 'Test business unit');
    store.setSearchCriteria({ businessUnitId: 22, businessUnitName: 'Test business unit', reference: '1234' });
    store.setUnsavedChanges(true);
    store.setSelectedAction(FINES_SUSPENSE_ITEM_ACTIONS.reverse);
    store.resetStore();
    expect(store.selectedBusinessUnitId()).toBeNull();
    expect(store.selectedBusinessUnitName()).toBeNull();
    expect(store.searchCriteria()).toBeNull();
    expect(store.resolveBusinessUnitId()).toBeNull();
    expect(store.selectedAction()).toBeNull();
    expect(store.unsavedChanges()).toBe(false);
  });
});

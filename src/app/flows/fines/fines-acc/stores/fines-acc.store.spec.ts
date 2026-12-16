import { TestBed } from '@angular/core/testing';
import { getState } from '@ngrx/signals';
import { OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-account-defendant-details-impositions.mock';
import { FinesAccountStore } from './fines-acc.store';
import { FINES_ACCOUNT_STATE } from '../constants/fines-acc-state.constant';
import { FINES_ACC_STORE_STATE } from '../constants/fines-acc-store-state.constant';
import { FinesAccountStoreType } from '../types/fines-account-store.type';
import { IFinesAccountState } from '../interfaces/fines-acc-state-interface';
import { MOCK_FINES_ACCOUNT_STATE } from '../mocks/fines-acc-state.mock';
import { beforeEach, describe, expect, it } from 'vitest';

describe('FinesAccountStore', () => {
  let store: FinesAccountStoreType;
  let initialState: IFinesAccountState;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [FinesAccountStore],
    });
    store = TestBed.inject(FinesAccountStore);
    initialState = structuredClone(FINES_ACCOUNT_STATE);
  });

  it('should be created', () => {
    expect(store).toBeTruthy();
  });

  it('initializes all account and UI state with the store defaults', () => {
    expect(getState(store)).toEqual(FINES_ACC_STORE_STATE);
  });

  it('keeps a write-off draft for the same account and clears it when the active account changes', () => {
    const row = OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK.impositions[0];
    const selection = { impositionIds: [row.imposition_id], rows: [row], version: null };
    store.setAccountState(MOCK_FINES_ACCOUNT_STATE);
    store.setWriteOffType('partial');
    store.setWriteOffSelection(selection);

    store.setAccountState({ ...MOCK_FINES_ACCOUNT_STATE, base_version: '"2"' });
    expect(store.writeOffType()).toBe('partial');
    expect(store.writeOffSelection()).toBe(selection);

    store.setAccountState({ ...MOCK_FINES_ACCOUNT_STATE, account_id: 999 });
    expect(store.writeOffType()).toBeNull();
    expect(store.writeOffSelection()).toBeNull();
  });

  it('setAccountState should set all fields at once', () => {
    const payload: IFinesAccountState = MOCK_FINES_ACCOUNT_STATE;

    store.setAccountState(payload);

    expect(store.account_number()).toBe(payload.account_number);
    expect(store.party_id()).toBe(payload.party_id);
    expect(store.party_type()).toBe(payload.party_type);
    expect(store.party_name()).toBe(payload.party_name);
    expect(store.base_version()).toBe(payload.base_version);
    expect(store.business_unit_user_id()).toBe(payload.business_unit_user_id);
    expect(store.originator_type()).toBe(payload.originator_type);
  });

  it('getAccountState should return a snapshot of current state', () => {
    const payload: IFinesAccountState = MOCK_FINES_ACCOUNT_STATE;

    store.setAccountState(payload);
    store.setAprManageReturnUrl('/fines/search');
    store.setHasVersionMismatch(true);
    store.setHasPaymentHold(true);
    store.setSuccessMessage('Success');

    const snapshot = store.getAccountState();

    expect(snapshot).toEqual({
      account_number: payload.account_number,
      account_id: payload.account_id,
      pg_party_id: payload.pg_party_id,
      party_id: payload.party_id,
      party_type: payload.party_type,
      party_name: payload.party_name,
      base_version: payload.base_version,
      business_unit_id: payload.business_unit_id,
      business_unit_user_id: payload.business_unit_user_id,
      welsh_speaking: payload.welsh_speaking,
      originator_type: payload.originator_type,
    });
  });

  it('clearAccountState should reset to FINES_ACCOUNT_STATE', () => {
    const payload: IFinesAccountState = MOCK_FINES_ACCOUNT_STATE;

    store.setAccountState(payload);

    store.clearAccountState();

    const current = store.getAccountState();
    expect(current).toEqual({
      account_number: initialState.account_number,
      account_id: initialState.account_id,
      pg_party_id: initialState.pg_party_id,
      party_id: initialState.party_id,
      party_type: initialState.party_type,
      party_name: initialState.party_name,
      base_version: initialState.base_version,
      business_unit_id: initialState.business_unit_id,
      business_unit_user_id: initialState.business_unit_user_id,
      welsh_speaking: initialState.welsh_speaking,
      originator_type: initialState.originator_type,
    });
  });

  it('should getAccountNumber', () => {
    const payload: IFinesAccountState = MOCK_FINES_ACCOUNT_STATE;

    store.setAccountState(payload);

    const accountNumber = store.getAccountNumber();

    expect(accountNumber).toBe(payload.account_number || '');
  });

  it('should return an empty string if account number is not set', () => {
    const accountNumber = store.getAccountNumber();
    expect(accountNumber).toBe('');
  });

  it('should set version mismatch', () => {
    store.setHasVersionMismatch(true);
    expect(store.hasVersionMismatch()).toBe(true);
  });

  it('should set success message', () => {
    store.setSuccessMessage('Success');
    expect(store.successMessage()).toBe('Success');
  });

  it('should identify transferred in accounts when originator_type is TFO', () => {
    store.setAccountState({ ...MOCK_FINES_ACCOUNT_STATE, originator_type: ' tfo ' });
    expect(store.isTransferredIn()).toBe(true);

    store.setAccountState({ ...MOCK_FINES_ACCOUNT_STATE, originator_type: 'NEW' });
    expect(store.isTransferredIn()).toBe(false);

    store.setAccountState({ ...MOCK_FINES_ACCOUNT_STATE, originator_type: null });
    expect(store.isTransferredIn()).toBe(false);
  });

  it('should clear success message', () => {
    store.setSuccessMessage('Success');
    expect(store.successMessage()).toBe('Success');
    store.clearSuccessMessage();
    expect(store.successMessage()).toBeNull();
  });

  it('retains the APR return destination while refreshing the same account', () => {
    store.setAccountState(MOCK_FINES_ACCOUNT_STATE);
    store.setAprManageReturnUrl('/fines/search?query=mock#results');

    store.setAccountState({ ...MOCK_FINES_ACCOUNT_STATE, base_version: 'new-version' });

    expect(store.aprManageReturnUrl()).toBe('/fines/search?query=mock#results');
    expect(store.getAccountState()).not.toHaveProperty('aprManageReturnUrl');
  });

  it('clears the APR return destination when changing account', () => {
    store.setAccountState(MOCK_FINES_ACCOUNT_STATE);
    store.setAprManageReturnUrl('/fines/search');

    store.setAccountState({ ...MOCK_FINES_ACCOUNT_STATE, account_id: 999 });

    expect(store.aprManageReturnUrl()).toBeNull();
  });

  it.each(['clearAccountState', 'resetStore'] as const)('resets all account and UI state on %s', (method) => {
    store.setAccountState(MOCK_FINES_ACCOUNT_STATE);
    store.setAprManageReturnUrl('/fines/search');
    store.setHasVersionMismatch(true);
    store.setHasPaymentHold(true);
    store.setSuccessMessage('Success');

    store[method]();

    expect(getState(store)).toEqual(FINES_ACC_STORE_STATE);
  });

  it('resets all account and UI state when the store is destroyed', () => {
    store.setAccountState(MOCK_FINES_ACCOUNT_STATE);
    store.setAprManageReturnUrl('/fines/search');
    store.setHasVersionMismatch(true);
    store.setHasPaymentHold(true);
    store.setSuccessMessage('Success');

    TestBed.resetTestingModule();

    expect(getState(store)).toEqual(FINES_ACC_STORE_STATE);
  });

  it('should set hasVersionMismatch to true if versions do not match', () => {
    store.setAccountState(MOCK_FINES_ACCOUNT_STATE);
    store.compareVersion('different-version');
    expect(store.hasVersionMismatch()).toBe(true);
  });

  it('should not set hasVersionMismatch to true if versions match', () => {
    store.setAccountState(MOCK_FINES_ACCOUNT_STATE);
    store.compareVersion(MOCK_FINES_ACCOUNT_STATE.base_version);
    expect(store.hasVersionMismatch()).toBe(false);
  });

  it('should reset the store to default state', () => {
    const payload: IFinesAccountState = MOCK_FINES_ACCOUNT_STATE;
    store.setAccountState(payload);
    store.resetStore();
    expect(store.getAccountState()).toEqual(FINES_ACCOUNT_STATE);
  });
});

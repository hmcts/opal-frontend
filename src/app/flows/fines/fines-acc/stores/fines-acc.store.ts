import { patchState, signalStore, withHooks, withState, withMethods, withComputed } from '@ngrx/signals';
import { computed } from '@angular/core';
import { FINES_ACC_STORE_STATE } from '../constants/fines-acc-store-state.constant';
import { IFinesAccountState } from '../interfaces/fines-acc-state-interface';
import { TFinesAccWriteOffHeading } from '../fines-acc-write-off/types/fines-acc-write-off-heading.type';
import { TFinesAccWriteOffType } from '../fines-acc-write-off/types/fines-acc-write-off-type.type';

export const FinesAccountStore = signalStore(
  { providedIn: 'root' },
  withState(() => ({ ...FINES_ACC_STORE_STATE })),
  withHooks((store) => {
    return {
      onDestroy() {
        patchState(store, FINES_ACC_STORE_STATE);
      },
    };
  }),
  withComputed((store) => ({
    getAccountNumber: computed(() => {
      return store.account_number() ?? '';
    }),
    isTransferredIn: computed(() => {
      return store.originator_type()?.trim().toUpperCase() === 'TFO';
    }),
  })),
  withMethods((store) => {
    return {
      setAccountState: (accountState: IFinesAccountState, heading?: TFinesAccWriteOffHeading) => {
        let writeOffHeading: TFinesAccWriteOffHeading | null = null;
        if (heading && heading.defendant_account_id === String(accountState.account_id)) {
          const {
            defendant_account_id,
            allow_writeoffs,
            business_unit_summary,
            payment_state_summary,
            account_status_reference,
          } = heading;
          writeOffHeading = {
            defendant_account_id,
            allow_writeoffs,
            business_unit_summary,
            payment_state_summary,
            account_status_reference,
          };
        }

        patchState(store, {
          ...accountState,
          writeOffAccountId: writeOffHeading ? accountState.account_id : null,
          writeOffHeading,
          writeOffType:
            writeOffHeading && store.writeOffAccountId() === accountState.account_id ? store.writeOffType() : null,
          ...(store.account_id() !== accountState.account_id
            ? { aprManageReturnUrl: FINES_ACC_STORE_STATE.aprManageReturnUrl }
            : {}),
        });
      },
      clearWriteOffHeading: () => {
        patchState(store, { writeOffHeading: null });
      },
      setWriteOffType: (writeOffType: TFinesAccWriteOffType | null) => {
        patchState(store, { writeOffType });
      },
      setAprManageReturnUrl: (url: string) => {
        patchState(store, { aprManageReturnUrl: url });
      },
      setHasVersionMismatch: (value: boolean) => {
        patchState(store, { hasVersionMismatch: value, ...(value ? { writeOffHeading: null } : {}) });
      },
      setSuccessMessage: (message: string | null) => {
        patchState(store, { successMessage: message });
      },
      setHasPaymentHold: (hasPaymentHold: boolean) => {
        patchState(store, { hasPaymentHold });
      },
      getAccountState: (): IFinesAccountState => {
        return {
          account_number: store.account_number(),
          account_id: store.account_id(),
          pg_party_id: store.pg_party_id(),
          party_id: store.party_id(),
          party_type: store.party_type(),
          party_name: store.party_name(),
          base_version: store.base_version(),
          business_unit_id: store.business_unit_id(),
          business_unit_user_id: store.business_unit_user_id(),
          welsh_speaking: store.welsh_speaking(),
          originator_type: store.originator_type(),
        };
      },
      clearAccountState: () => {
        patchState(store, FINES_ACC_STORE_STATE);
      },
      clearSuccessMessage: () => {
        patchState(store, { successMessage: FINES_ACC_STORE_STATE.successMessage });
      },
      compareVersion: (version: string | null) => {
        if (store.base_version() !== version) {
          patchState(store, { hasVersionMismatch: true, writeOffHeading: null });
        }
      },
      resetStore: () => {
        patchState(store, FINES_ACC_STORE_STATE);
      },
    };
  }),
);

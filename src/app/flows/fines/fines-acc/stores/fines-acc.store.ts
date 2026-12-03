import { patchState, signalStore, withHooks, withState, withMethods, withComputed } from '@ngrx/signals';
import { computed } from '@angular/core';
import { Subject } from 'rxjs';
import { FINES_ACC_DEBTOR_TYPES } from '../constants/fines-acc-debtor-types.constant';
import { FINES_ACC_STORE_STATE } from '../constants/fines-acc-store-state.constant';
import { IFinesAccountState } from '../interfaces/fines-acc-state-interface';
import { IFinesAccWriteOffHeading } from '../interfaces/fines-acc-write-off-heading.interface';

function isDefendantParty(partyType: string | null): boolean {
  return partyType === FINES_ACC_DEBTOR_TYPES.defendant || partyType === FINES_ACC_DEBTOR_TYPES.parentGuardian;
}

export const FinesAccountStore = signalStore(
  { providedIn: 'root' },
  withState(() => ({ ...FINES_ACC_STORE_STATE })),
  withComputed((store) => ({
    defendantAccountId: computed(() => (isDefendantParty(store.party_type()) ? store.account_id() : null)),
    getAccountNumber: computed(() => {
      return store.account_number() ?? '';
    }),
    isTransferredIn: computed(() => {
      return store.originator_type()?.trim().toUpperCase() === 'TFO';
    }),
  })),
  withMethods((store) => {
    let pendingRead: { cancel: () => void; isDetails: boolean; conflictingTabVersion?: string | null } | null = null;

    const cancelHeadingRead = () => {
      const read = pendingRead;
      pendingRead = null;
      read?.cancel();
    };

    const resetAccount = () => {
      cancelHeadingRead();
      patchState(store, FINES_ACC_STORE_STATE);
    };

    return {
      setAccountState: (accountState: IFinesAccountState) => {
        const sameId = store.account_id() === accountState.account_id;
        if (sameId && isDefendantParty(store.party_type()) === isDefendantParty(accountState.party_type)) {
          patchState(store, accountState);
          return;
        }

        cancelHeadingRead();
        patchState(store, {
          ...accountState,
          aprManageReturnUrl: sameId ? store.aprManageReturnUrl() : FINES_ACC_STORE_STATE.aprManageReturnUrl,
          writeOffHeading: null,
        });
      },
      setWriteOffHeading: (heading: IFinesAccWriteOffHeading | null): void => {
        if (heading === null || heading.accountId === store.defendantAccountId()) {
          cancelHeadingRead();
          patchState(store, { writeOffHeading: heading });
        }
      },
      hasPendingDetailsHeadingRead: (): boolean => pendingRead?.isDetails === true,
      startWriteOffHeadingRead: (accountId: number, isDetails: boolean) => {
        if (accountId !== store.defendantAccountId()) {
          return null;
        }

        cancelHeadingRead();
        const cancelled$ = new Subject<void>();
        const read: NonNullable<typeof pendingRead> = { cancel: () => cancelled$.next(), isDetails };
        pendingRead = read;
        patchState(store, { writeOffHeading: null });
        return {
          cancelled$: cancelled$.asObservable(),
          setHeading: (heading: IFinesAccWriteOffHeading | null, version: string | null) => {
            // A tab conflict during this GET needs corroboration. A subsequent GET starts fresh.
            if (
              read.conflictingTabVersion === undefined ||
              (version !== null && version === read.conflictingTabVersion)
            ) {
              patchState(store, { writeOffHeading: heading });
            }
          },
          finish: () => {
            if (pendingRead === read) pendingRead = null;
          },
        };
      },
      setAprManageReturnUrl: (url: string) => {
        patchState(store, { aprManageReturnUrl: url });
      },
      setHasVersionMismatch: (value: boolean) => {
        patchState(store, { hasVersionMismatch: value });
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
      clearAccountState: resetAccount,
      clearSuccessMessage: () => {
        patchState(store, { successMessage: FINES_ACC_STORE_STATE.successMessage });
      },
      compareVersion: (version: string | null) => {
        if (store.base_version() !== version) {
          if (pendingRead) pendingRead.conflictingTabVersion = version;
          patchState(store, { hasVersionMismatch: true, writeOffHeading: null });
        }
      },
      resetStore: resetAccount,
    };
  }),
  withHooks((store) => ({ onDestroy: store.resetStore })),
);

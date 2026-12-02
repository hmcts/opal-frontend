import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { IFinesMciCriminalAccount } from '../interfaces/fines-mci-criminal-account.interface';
import { IFinesMciCriminalAccountsResponse } from '../interfaces/fines-mci-criminal-accounts-response.interface';
import { IOpalFinesBusinessUnit } from '@services/fines/opal-fines-service/interfaces/opal-fines-business-unit.interface';
import {
  FinesMciJourney,
  IFinesMciCriminalPayment,
  IFinesMciCourtFeeDraft,
  IFinesMciPayment,
  IFinesMciSuspensePayment,
  IFinesMciTill,
  IFinesMciSuspensePayerDetails,
} from './interfaces/fines-mci.interface';
import { IFinesMciCriminalSearch } from './interfaces/fines-mci-criminal-search.interface';
import { IFinesMciCourtFeePaymentDetails } from './interfaces/fines-mci-court-fee-payment-details.interface';
import { FinesMciCourtFeePaymentOrigin } from './types/fines-mci-court-fee-payment-origin.type';
import { IOpalFinesAccountDefendantAtAGlance } from '@services/fines/opal-fines-service/interfaces/opal-fines-account-defendant-at-a-glance.interface';

import { IOpalFinesAccountDefendantDetailsHeader } from '../../fines-acc/fines-acc-defendant-details/interfaces/fines-acc-defendant-details-header.interface';

export const FinesMciStore = signalStore(
  { providedIn: 'root' },
  withState(() => ({
    businessUnit: null as IOpalFinesBusinessUnit | null,
    tills: [] as IFinesMciTill[],
    pendingTillId: null as string | null,
    unconfirmedTillId: null as string | null,
    createdTillId: null as string | null,
    criminalSearch: null as IFinesMciCriminalSearch | null,
    criminalSearchResults: null as IFinesMciCriminalAccountsResponse | null,
    selectedCriminalAccount: null as IFinesMciCriminalAccount | null,
    selectedCriminalAccountHeader: null as IOpalFinesAccountDefendantDetailsHeader | null,
    selectedCriminalAccountAtAGlance: null as IOpalFinesAccountDefendantAtAGlance | null,
    draftJourney: null as FinesMciJourney | null,
    courtFeeDraft: null as IFinesMciCourtFeeDraft | null,
    criminalPayment: null as IFinesMciCriminalPayment | null,
    editingPaymentId: null as string | null,
    previousEditedPayment: null as IFinesMciPayment | null,
    courtFeePaymentDetails: null as IFinesMciCourtFeePaymentDetails | null,
    courtFeePaymentOrigin: null as FinesMciCourtFeePaymentOrigin | null,
    suspensePayment: null as IFinesMciSuspensePayment | null,
    suspensePayerDetails: null as IFinesMciSuspensePayerDetails | null,
  })),
  withMethods((store) => {
    /** Captures the fields replaced when a saved criminal payment is opened for amendment. */
    const criminalEditDraft = () => ({
      editingPaymentId: store.editingPaymentId(),
      previousEditedPayment: store.previousEditedPayment(),
      criminalPayment: store.criminalPayment(),
      selectedCriminalAccount: store.selectedCriminalAccount(),
      selectedCriminalAccountAtAGlance: store.selectedCriminalAccountAtAGlance(),
      selectedCriminalAccountHeader: store.selectedCriminalAccountHeader(),
      draftJourney: store.draftJourney(),
    });

    /** Returns the existing till ID or creates the first till for the current business unit. */
    const ensureTill = (): string => {
      const existingTill = store.tills()[0];
      if (existingTill) {
        return existingTill.tillId;
      }

      const tillId = crypto.randomUUID();
      patchState(store, { tills: [{ tillId, payments: [] }] });
      return tillId;
    };

    return {
      /**
       * Stores submitted criteria, the selected tab and the conflict flag for the matches resolver
       * and for restoring the form when the user returns to amend their search.
       *
       * @param criminalSearch The submitted criminal account search state.
       */
      setCriminalSearch(criminalSearch: IFinesMciCriminalSearch): void {
        patchState(store, {
          criminalSearch,
          criminalSearchResults: null,
          criminalPayment: null,
          previousEditedPayment: null,
          selectedCriminalAccount: null,
          selectedCriminalAccountAtAGlance: null,
          selectedCriminalAccountHeader: null,
        });
      },
      /** Replaces search results and clears the previous selection and its fetched details. */
      setCriminalSearchResults(criminalSearchResults: IFinesMciCriminalAccountsResponse | null): void {
        patchState(store, {
          criminalSearchResults,
          criminalPayment: null,
          selectedCriminalAccount: null,
          selectedCriminalAccountAtAGlance: null,
          selectedCriminalAccountHeader: null,
        });
      },
      /** Sets or clears the selected account, invalidating both detail responses even when reselecting an account. */
      setSelectedCriminalAccount(selectedCriminalAccount: IFinesMciCriminalAccount | null): void {
        patchState(store, {
          criminalPayment: null,
          selectedCriminalAccount,
          selectedCriminalAccountAtAGlance: null,
          selectedCriminalAccountHeader: null,
        });
      },
      /** Stores the selected account's at-a-glance response for the subsequent payment page. */
      setSelectedCriminalAccountAtAGlance(selectedCriminalAccountAtAGlance: IOpalFinesAccountDefendantAtAGlance): void {
        patchState(store, { selectedCriminalAccountAtAGlance });
      },
      /** Stores the selected account's header, including the status used to choose the account placeholder. */
      setSelectedCriminalAccountHeader(selectedCriminalAccountHeader: IOpalFinesAccountDefendantDetailsHeader): void {
        patchState(store, { selectedCriminalAccountHeader });
      },
      /** Clears submitted search state while preserving the selected business unit, tills and category draft. */
      resetCriminalSearch(): void {
        patchState(store, {
          criminalSearch: null,
          criminalSearchResults: null,
          criminalPayment: null,
          selectedCriminalAccount: null,
          selectedCriminalAccountAtAGlance: null,
          selectedCriminalAccountHeader: null,
        });
      },
      /** Sets the business unit, clearing draft state on change unless a till request is pending. */
      setBusinessUnit(businessUnit: IOpalFinesBusinessUnit): void {
        const currentBusinessUnit = store.businessUnit();
        if (currentBusinessUnit && currentBusinessUnit.business_unit_id !== businessUnit.business_unit_id) {
          if (store.pendingTillId()) return;
          patchState(store, {
            businessUnit,
            tills: [],
            pendingTillId: null,
            unconfirmedTillId: null,
            createdTillId: null,
            criminalSearch: null,
            criminalSearchResults: null,
            criminalPayment: null,
            editingPaymentId: null,
            previousEditedPayment: null,
            selectedCriminalAccount: null,
            selectedCriminalAccountAtAGlance: null,
            selectedCriminalAccountHeader: null,
            draftJourney: null,
            courtFeeDraft: null,
            courtFeePaymentDetails: null,
            courtFeePaymentOrigin: null,
            suspensePayment: null,
            suspensePayerDetails: null,
          });
          return;
        }

        patchState(store, { businessUnit });
      },
      /** Ensures a till exists and returns its ID. */
      ensureTill,
      /** Locks the current draft before posting it and rejects a second submission. */
      beginTillCreation(tillId: string): boolean {
        if (store.pendingTillId() || store.createdTillId() || !store.tills().some((till) => till.tillId === tillId))
          return false;
        patchState(store, { pendingTillId: tillId });
        return true;
      },
      /** Keeps an unacknowledged POST locked until its outcome can be verified outside this draft. */
      markTillCreationUnconfirmed(tillId: string): void {
        if (store.pendingTillId() === tillId) patchState(store, { unconfirmedTillId: tillId });
      },
      /** Records a successful submission only for the draft that was locked for the request. */
      markTillCreated(tillId: string): void {
        if (store.pendingTillId() !== tillId) return;
        patchState(store, { pendingTillId: null, unconfirmedTillId: null, createdTillId: tillId });
      },
      /** Unlocks the submitted draft after a failed request so it can be retried. */
      releaseTillCreation(tillId: string): void {
        if (store.pendingTillId() === tillId) patchState(store, { pendingTillId: null, unconfirmedTillId: null });
      },
      /** Stores the selected payment journey and discards a criminal edit when that journey ends. */
      setDraftJourney(draftJourney: FinesMciJourney | null): void {
        patchState(store, {
          draftJourney,
          ...(draftJourney !== 'criminal' && { criminalPayment: null }),
          ...(draftJourney !== 'criminal' && { editingPaymentId: null, previousEditedPayment: null }),
          ...(draftJourney !== 'courtFee' && {
            courtFeeDraft: null,
            courtFeePaymentDetails: null,
            courtFeePaymentOrigin: null,
          }),
        });
      },
      /** Holds the court fee draft and invalidates payment details if the fee values change. */
      setCourtFeeDraft(courtFeeDraft: IFinesMciCourtFeeDraft | null): void {
        const previous = store.courtFeeDraft();
        const changed =
          !courtFeeDraft ||
          !previous ||
          courtFeeDraft.courtFeeId !== previous.courtFeeId ||
          courtFeeDraft.amountPaid !== previous.amountPaid ||
          courtFeeDraft.numberOfItems !== previous.numberOfItems;
        patchState(store, {
          courtFeeDraft,
          ...(changed && { courtFeePaymentDetails: null, courtFeePaymentOrigin: null }),
        });
      },
      /** Stores validated payment details while the user reviews the court fee. */
      setCourtFeePaymentDetails(courtFeePaymentDetails: IFinesMciCourtFeePaymentDetails | null): void {
        patchState(store, { courtFeePaymentDetails });
      },
      /** Records whether payment details were opened from an exact payment or overpayment confirmation. */
      setCourtFeePaymentOrigin(courtFeePaymentOrigin: FinesMciCourtFeePaymentOrigin | null): void {
        patchState(store, { courtFeePaymentOrigin });
      },
      /** Stores validated criminal payment details in application memory for the selected account. */
      setCriminalPayment(criminalPayment: IFinesMciCriminalPayment | null): void {
        patchState(store, { criminalPayment });
      },
      /** Restores a saved criminal payment for amendment while the till is editable. */
      editCriminalPayment(paymentId: string): boolean {
        if (store.pendingTillId()) return false;
        const saved = store
          .tills()
          .flatMap((till) => till.payments)
          .find((payment) => payment.paymentId === paymentId);
        if (!saved?.criminalPayment || !saved.criminalAccount) return false;
        patchState(store, {
          editingPaymentId: paymentId,
          criminalPayment: saved.criminalPayment,
          selectedCriminalAccount: saved.criminalAccount,
          selectedCriminalAccountAtAGlance: saved.criminalAccountAtAGlance ?? null,
          selectedCriminalAccountHeader: saved.criminalAccountHeader ?? null,
          draftJourney: 'criminal',
        });
        return true;
      },
      /** Captures the draft so a cancelled Change navigation can restore it. */
      captureCriminalEditDraft(): ReturnType<typeof criminalEditDraft> {
        return criminalEditDraft();
      },
      /** Restores the draft only while the same amendment remains active. */
      restoreCriminalEditDraft(paymentId: string, draft: ReturnType<typeof criminalEditDraft>): void {
        if (store.editingPaymentId() !== paymentId) return;
        patchState(store, draft);
      },
      /** Removes a payment from the current till while no submission is pending. */
      removePayment(paymentId: string): void {
        if (store.pendingTillId()) return;
        patchState(store, {
          tills: store.tills().map((till) => ({
            ...till,
            payments: till.payments.filter((payment) => payment.paymentId !== paymentId),
          })),
        });
      },
      /** Discards the edit marker and rollback snapshot when an amendment is cancelled. */
      clearEditingPayment(): void {
        patchState(store, { editingPaymentId: null, previousEditedPayment: null });
      },
      /** Adds or amends a criminal payment while editable, preserving the previous entry for navigation rollback. */
      saveCriminalPayment(): string | null {
        if (store.pendingTillId()) return null;
        const criminalPayment = store.criminalPayment();
        const criminalAccount = store.selectedCriminalAccount();
        if (!store.businessUnit() || !criminalPayment || !criminalAccount) return null;
        const tillId = ensureTill();
        const paymentId = store.editingPaymentId() ?? crypto.randomUUID();
        const existing = store
          .tills()
          .flatMap((till) => till.payments)
          .find((payment) => payment.paymentId === paymentId);
        const accountBalance =
          store.selectedCriminalAccountAtAGlance()?.account_balance ??
          store.selectedCriminalAccountHeader()?.payment_state_summary.account_balance ??
          existing?.accountBalance ??
          criminalAccount.account_balance;
        const accountAtAGlance = store.selectedCriminalAccountAtAGlance();
        const accountHeader = store.selectedCriminalAccountHeader();
        const accountDetails = {
          ...(accountAtAGlance && { criminalAccountAtAGlance: accountAtAGlance }),
          ...(accountHeader && { criminalAccountHeader: accountHeader }),
        };
        patchState(store, {
          tills: store.tills().map((till) =>
            till.tillId === tillId
              ? {
                  ...till,
                  payments: existing
                    ? till.payments.map((payment) =>
                        payment.paymentId === paymentId
                          ? {
                              paymentId,
                              journey: 'criminal' as const,
                              criminalPayment,
                              criminalAccount,
                              ...accountDetails,
                              accountBalance,
                            }
                          : payment,
                      )
                    : [
                        ...till.payments,
                        {
                          paymentId,
                          journey: 'criminal' as const,
                          criminalPayment,
                          criminalAccount,
                          ...accountDetails,
                          accountBalance,
                        },
                      ],
                }
              : till,
          ),
          criminalPayment: null,
          editingPaymentId: null,
          previousEditedPayment: existing ?? null,
          draftJourney: null,
        });
        return paymentId;
      },
      /** Restores the draft and either the previous amended entry or removes a newly added entry after navigation fails. */
      undoCriminalPaymentSave(paymentId: string): void {
        const previous = store.previousEditedPayment();
        const saved = store
          .tills()
          .flatMap((till) => till.payments)
          .find((payment) => payment.paymentId === paymentId);
        if (!saved?.criminalPayment) return;
        patchState(store, {
          tills: store.tills().map((till) => ({
            ...till,
            payments: previous
              ? till.payments.map((payment) => (payment.paymentId === paymentId ? previous : payment))
              : till.payments.filter((payment) => payment.paymentId !== paymentId),
          })),
          criminalPayment: saved.criminalPayment,
          editingPaymentId: previous ? paymentId : null,
          previousEditedPayment: null,
          draftJourney: 'criminal',
        });
      },
      /** Discards the rollback snapshot after onward navigation succeeds. */
      finishCriminalPaymentSave(): void {
        patchState(store, { previousEditedPayment: null });
      },
      /** Stores validated suspense details in application memory. */
      setSuspensePayment(suspensePayment: IFinesMciSuspensePayment | null): void {
        patchState(store, { suspensePayment });
      },
      /** Stores payer details until the suspense payment is confirmed. */
      setSuspensePayerDetails(suspensePayerDetails: IFinesMciSuspensePayerDetails | null): void {
        patchState(store, { suspensePayerDetails });
      },
      /** Adds a payment to the matching till, returning an empty ID while submission is pending. */
      addPayment(tillId: string, journey: FinesMciJourney): string {
        if (store.pendingTillId()) return '';
        const paymentId = crypto.randomUUID();
        const tillExists = store.tills().some((till) => till.tillId === tillId);
        patchState(store, {
          tills: store
            .tills()
            .map((till) =>
              till.tillId === tillId ? { ...till, payments: [...till.payments, { paymentId, journey }] } : till,
            ),
          ...(tillExists && { draftJourney: null }),
        });
        return paymentId;
      },
      /** Clears the draft and related state only when no till request is pending. */
      reset(): void {
        if (store.pendingTillId()) return;
        patchState(store, {
          businessUnit: null,
          tills: [],
          pendingTillId: null,
          unconfirmedTillId: null,
          createdTillId: null,
          criminalSearch: null,
          courtFeeDraft: null,
          courtFeePaymentDetails: null,
          courtFeePaymentOrigin: null,
          criminalSearchResults: null,
          criminalPayment: null,
          editingPaymentId: null,
          previousEditedPayment: null,
          selectedCriminalAccount: null,
          selectedCriminalAccountAtAGlance: null,
          selectedCriminalAccountHeader: null,
          draftJourney: null,
          suspensePayment: null,
          suspensePayerDetails: null,
        });
      },
    };
  }),
);

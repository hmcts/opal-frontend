import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { IFinesMciCriminalAccount } from '../interfaces/fines-mci-criminal-account.interface';
import { IFinesMciCriminalAccountsResponse } from '../interfaces/fines-mci-criminal-accounts-response.interface';
import { IOpalFinesBusinessUnit } from '@services/fines/opal-fines-service/interfaces/opal-fines-business-unit.interface';
import {
  FinesMciJourney,
  IFinesMciCriminalPayment,
  IFinesMciCourtFeeDraft,
  IFinesMciSuspensePayment,
  IFinesMciSuspensePayerDetails,
  IFinesMciTill,
} from './interfaces/fines-mci.interface';
import { IFinesMciCriminalSearch } from './interfaces/fines-mci-criminal-search.interface';
import { IFinesMciCourtFeePaymentDetails } from './interfaces/fines-mci-court-fee-payment-details.interface';
import { IFinesMciCourtFeePayment } from './interfaces/fines-mci-court-fee-payment.interface';
import { IFinesMciCourtFeeDraftState } from './interfaces/fines-mci-court-fee-draft-state.interface';
import { FinesMciCourtFeePaymentOrigin } from './types/fines-mci-court-fee-payment-origin.type';
import { IOpalFinesAccountDefendantAtAGlance } from '@services/fines/opal-fines-service/interfaces/opal-fines-account-defendant-at-a-glance.interface';

import { IOpalFinesAccountDefendantDetailsHeader } from '../../fines-acc/fines-acc-defendant-details/interfaces/fines-acc-defendant-details-header.interface';

export const FinesMciStore = signalStore(
  { providedIn: 'root' },
  withState(() => ({
    businessUnit: null as IOpalFinesBusinessUnit | null,
    tills: [] as IFinesMciTill[],
    criminalSearch: null as IFinesMciCriminalSearch | null,
    criminalSearchResults: null as IFinesMciCriminalAccountsResponse | null,
    selectedCriminalAccount: null as IFinesMciCriminalAccount | null,
    selectedCriminalAccountHeader: null as IOpalFinesAccountDefendantDetailsHeader | null,
    selectedCriminalAccountAtAGlance: null as IOpalFinesAccountDefendantAtAGlance | null,
    draftJourney: null as FinesMciJourney | null,
    courtFeeDraft: null as IFinesMciCourtFeeDraft | null,
    criminalPayment: null as IFinesMciCriminalPayment | null,
    courtFeePaymentDetails: null as IFinesMciCourtFeePaymentDetails | null,
    courtFeePaymentOrigin: null as FinesMciCourtFeePaymentOrigin | null,
    courtFeeSuspenseNote: '',
    courtFeeReviewStarted: false,
    editingCourtFeePaymentId: null as string | null,
    suspensePayment: null as IFinesMciSuspensePayment | null,
    suspensePayerDetails: null as IFinesMciSuspensePayerDetails | null,
    suspenseNote: '',
    editingPaymentId: null as string | null,
  })),
  withMethods((store) => {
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
      /** Sets the business unit, clearing payment and search state when the unit changes. */
      setBusinessUnit(businessUnit: IOpalFinesBusinessUnit): void {
        const currentBusinessUnit = store.businessUnit();
        if (currentBusinessUnit && currentBusinessUnit.business_unit_id !== businessUnit.business_unit_id) {
          patchState(store, {
            businessUnit,
            tills: [],
            draftJourney: null,
            suspensePayment: null,
            suspensePayerDetails: null,
            suspenseNote: '',
            editingPaymentId: null,
            criminalSearch: null,
            criminalSearchResults: null,
            criminalPayment: null,
            selectedCriminalAccount: null,
            selectedCriminalAccountAtAGlance: null,
            selectedCriminalAccountHeader: null,
            courtFeeDraft: null,
            courtFeePaymentDetails: null,
            courtFeePaymentOrigin: null,
            courtFeeSuspenseNote: '',
            courtFeeReviewStarted: false,
            editingCourtFeePaymentId: null,
          });
          return;
        }

        patchState(store, { businessUnit });
      },
      /** Ensures a till exists and returns its ID. */
      ensureTill,
      /** Stores the selected payment journey until its details are completed. */
      setDraftJourney(draftJourney: FinesMciJourney | null): void {
        patchState(store, {
          draftJourney,
          ...(draftJourney !== 'criminal' && { criminalPayment: null }),
          ...(draftJourney !== 'courtFee' && {
            courtFeeDraft: null,
            courtFeePaymentDetails: null,
            courtFeePaymentOrigin: null,
            courtFeeSuspenseNote: '',
            courtFeeReviewStarted: false,
            editingCourtFeePaymentId: null,
          }),
        });
      },
      /** Holds the court fee draft and retains payment details throughout edits after review has started. */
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
          ...(changed &&
            (!courtFeeDraft || !store.courtFeeReviewStarted()) && {
              courtFeePaymentDetails: null,
              courtFeePaymentOrigin: null,
              courtFeeSuspenseNote: '',
              courtFeeReviewStarted: false,
              editingCourtFeePaymentId: null,
            }),
        });
      },
      /** Keeps review context across repeated court fee edits and confirmation-screen navigation. */
      startCourtFeeReview(): void {
        patchState(store, { courtFeeReviewStarted: true });
      },
      /** Stores validated payment details while the user reviews the court fee. */
      setCourtFeePaymentDetails(courtFeePaymentDetails: IFinesMciCourtFeePaymentDetails | null): void {
        patchState(store, { courtFeePaymentDetails });
      },
      /** Records whether payment details were opened from an exact payment or overpayment confirmation. */
      setCourtFeePaymentOrigin(courtFeePaymentOrigin: FinesMciCourtFeePaymentOrigin | null): void {
        patchState(store, { courtFeePaymentOrigin });
      },
      /** Keeps the in-progress suspense note while the user edits the payment. */
      setCourtFeeSuspenseNote(courtFeeSuspenseNote: string): void {
        patchState(store, { courtFeeSuspenseNote });
      },
      /** Restores a saved court fee payment into a separate editable draft. */
      beginCourtFeePaymentEdit(tillId: string, paymentId: string): boolean {
        const saved = store
          .tills()
          .find((till) => till.tillId === tillId)
          ?.payments.find((payment) => payment.paymentId === paymentId && payment.journey === 'courtFee')?.courtFee;
        if (!saved) return false;
        patchState(store, {
          draftJourney: 'courtFee',
          courtFeeDraft: {
            courtFeeId: saved.courtFeeId,
            amountPaid: saved.amountPaid,
            numberOfItems: saved.numberOfItems,
          },
          courtFeePaymentDetails: { ...saved.paymentDetails },
          courtFeePaymentOrigin: null,
          courtFeeSuspenseNote: saved.suspenseNote,
          courtFeeReviewStarted: true,
          editingCourtFeePaymentId: paymentId,
        });
        return true;
      },
      /** Restores the previous draft when opening a saved payment does not succeed. */
      restoreCourtFeeDraftState(state: IFinesMciCourtFeeDraftState): void {
        patchState(store, state);
      },
      /** Adds or updates a complete court fee payment on the selected till and clears its draft. */
      saveCourtFeePayment(
        tillId: string,
        courtFee: IFinesMciCourtFeePayment,
        editingPaymentId: string | null = null,
      ): boolean {
        const till = store.tills().find((item) => item.tillId === tillId);
        if (
          !till ||
          (editingPaymentId &&
            !till.payments.some(
              (payment) => payment.paymentId === editingPaymentId && payment.journey === 'courtFee' && payment.courtFee,
            ))
        )
          return false;
        const paymentId = editingPaymentId ?? crypto.randomUUID();
        patchState(store, {
          tills: store.tills().map((till) =>
            till.tillId === tillId
              ? {
                  ...till,
                  payments: editingPaymentId
                    ? till.payments.map((payment) =>
                        payment.paymentId === editingPaymentId ? { ...payment, courtFee } : payment,
                      )
                    : [...till.payments, { paymentId, journey: 'courtFee', courtFee }],
                }
              : till,
          ),
          draftJourney: null,
          courtFeeDraft: null,
          courtFeePaymentDetails: null,
          courtFeePaymentOrigin: null,
          courtFeeSuspenseNote: '',
          courtFeeReviewStarted: false,
          editingCourtFeePaymentId: null,
        });
        return true;
      },
      /** Stores validated criminal payment details in application memory for the selected account. */
      setCriminalPayment(criminalPayment: IFinesMciCriminalPayment | null): void {
        patchState(store, { criminalPayment });
      },
      /** Saves the criminal payment and defendant together, clearing the submitted draft. */
      saveCriminalPayment(): string | null {
        const criminalPayment = store.criminalPayment();
        const criminalAccount = store.selectedCriminalAccount();
        if (!store.businessUnit() || !criminalPayment || !criminalAccount) return null;
        const tillId = ensureTill();
        const paymentId = crypto.randomUUID();
        patchState(store, {
          tills: store.tills().map((till) =>
            till.tillId === tillId
              ? {
                  ...till,
                  payments: [
                    ...till.payments,
                    { paymentId, journey: 'criminal' as const, criminalPayment, criminalAccount },
                  ],
                }
              : till,
          ),
          criminalPayment: null,
          draftJourney: null,
        });
        return paymentId;
      },
      /** Restores the draft and removes only its saved entry when the onward navigation fails. */
      undoCriminalPaymentSave(paymentId: string): void {
        const saved = store
          .tills()
          .flatMap((till) => till.payments)
          .find((payment) => payment.paymentId === paymentId);
        if (!saved?.criminalPayment) return;
        patchState(store, {
          tills: store
            .tills()
            .map((till) => ({ ...till, payments: till.payments.filter((payment) => payment.paymentId !== paymentId) })),
          criminalPayment: saved.criminalPayment,
          draftJourney: 'criminal',
        });
      },
      /** Stores validated suspense details in application memory. */
      setSuspensePayment(suspensePayment: IFinesMciSuspensePayment | null): void {
        patchState(store, { suspensePayment });
      },
      /** Stores payer details until the suspense payment is confirmed. */
      setSuspensePayerDetails(suspensePayerDetails: IFinesMciSuspensePayerDetails | null): void {
        patchState(store, { suspensePayerDetails });
      },
      /** Stores the suspense note while the payment is being checked. */
      setSuspenseNote(suspenseNote: string): void {
        patchState(store, { suspenseNote });
      },
      /** Restores a saved suspense payment for amendment. */
      editSuspensePayment(paymentId: string): void {
        const payment = store
          .tills()
          .flatMap((till) => till.payments)
          .find((item) => item.paymentId === paymentId);
        if (payment?.suspensePayment) {
          patchState(store, {
            draftJourney: 'suspense',
            editingPaymentId: paymentId,
            suspensePayment: payment.suspensePayment,
            suspensePayerDetails: payment.suspensePayerDetails ?? null,
            suspenseNote: payment.suspenseNote ?? '',
          });
        }
      },
      /** Saves a new suspense payment or replaces the one being amended. */
      saveSuspensePayment(): void {
        const suspensePayment = store.suspensePayment();
        if (!suspensePayment) return;
        const tillId = ensureTill();
        const editingPaymentId = store.editingPaymentId();
        const payment = {
          paymentId: editingPaymentId ?? crypto.randomUUID(),
          journey: 'suspense' as const,
          suspensePayment,
          suspensePayerDetails: store.suspensePayerDetails(),
          suspenseNote: store.suspenseNote(),
        };
        patchState(store, {
          tills: store.tills().map((till) =>
            till.tillId === tillId
              ? {
                  ...till,
                  payments: editingPaymentId
                    ? till.payments.map((item) => (item.paymentId === editingPaymentId ? payment : item))
                    : [...till.payments, payment],
                }
              : till,
          ),
          draftJourney: null,
          editingPaymentId: null,
          suspensePayment: null,
          suspensePayerDetails: null,
          suspenseNote: '',
        });
      },
      /** Discards an in-progress suspense payment without changing saved payments. */
      discardSuspensePayment(): void {
        patchState(store, {
          draftJourney: null,
          editingPaymentId: null,
          suspensePayment: null,
          suspensePayerDetails: null,
          suspenseNote: '',
        });
      },
      /** Adds a payment journey to the matching till and returns the new payment ID. */
      addPayment(tillId: string, journey: FinesMciJourney): string {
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
      /** Clears the business unit, tills, payment drafts and submitted search criteria. */
      reset(): void {
        patchState(store, {
          businessUnit: null,
          tills: [],
          draftJourney: null,
          suspensePayment: null,
          suspensePayerDetails: null,
          suspenseNote: '',
          editingPaymentId: null,
          criminalSearch: null,
          courtFeeDraft: null,
          courtFeePaymentDetails: null,
          courtFeePaymentOrigin: null,
          courtFeeSuspenseNote: '',
          courtFeeReviewStarted: false,
          editingCourtFeePaymentId: null,
          criminalSearchResults: null,
          criminalPayment: null,
          selectedCriminalAccount: null,
          selectedCriminalAccountAtAGlance: null,
          selectedCriminalAccountHeader: null,
        });
      },
    };
  }),
);

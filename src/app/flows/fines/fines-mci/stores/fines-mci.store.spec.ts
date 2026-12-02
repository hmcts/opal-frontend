import { patchState } from '@ngrx/signals';
import { unprotected } from '@ngrx/signals/testing';
import { TestBed } from '@angular/core/testing';
import { OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-business-unit-ref-data.mock';
import { OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-defendant-account-response-individual.mock';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FinesMciStore } from './fines-mci.store';
import { IFinesMciSuspensePayment, IFinesMciCriminalPayment } from './interfaces/fines-mci.interface';

import { IFinesMciCriminalSearch } from './interfaces/fines-mci-criminal-search.interface';
import { OPAL_FINES_ACCOUNT_DEFENDANT_AT_A_GLANCE_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-account-defendant-at-a-glance.mock';
import { FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK } from '../../fines-acc/fines-acc-defendant-details/mocks/fines-acc-defendant-details-header.mock';
import { FINES_MCI_CRIMINAL_SEARCH_MOCK } from '../mocks/fines-mci-criminal-search.mock';
const SUSPENSE_PAYMENT: IFinesMciSuspensePayment = {
  amount: '10.00',
  payerType: 'thirdParty',
  methodOfPayment: 'notesCoins',
  paymentReferencePostalOrder: '',
  paymentReferenceCheque: '',
  paymentReferenceCreditTransfer: '',
  source: null,
  reason: 'miscellaneous',
  relevantDetails: '',
};

describe('FinesMciStore', () => {
  let store: InstanceType<typeof FinesMciStore>;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [FinesMciStore] });
    store = TestBed.inject(FinesMciStore);
  });

  it.each(['account selection', 'search results', 'search reset', 'business unit', 'journey', 'reset'])(
    'clears the criminal payment draft when changing %s',
    (action) => {
      store.setBusinessUnit(OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK.refData[0]);
      const draft: IFinesMciCriminalPayment = {
        amount: '10.01',
        payerType: 'defendant',
        thirdPartyName: '',
        methodOfPayment: 'notesCoins',
        paymentReferencePostalOrder: '',
        paymentReferenceCheque: '',
        paymentReferenceCreditTransfer: '',
        source: null,
      };
      store.setCriminalPayment(draft);
      expect(store.criminalPayment()).toEqual(draft);
      switch (action) {
        case 'account selection':
          store.setSelectedCriminalAccount(OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK.defendant_accounts[0]);
          break;
        case 'search results':
          store.setCriminalSearchResults(null);
          break;
        case 'search reset':
          store.resetCriminalSearch();
          break;
        case 'business unit':
          store.setBusinessUnit(OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK.refData[1]);
          break;
        case 'journey':
          store.setDraftJourney('suspense');
          break;
        default:
          store.reset();
      }
      expect(store.criminalPayment()).toBeNull();
    },
  );

  it.each(['cancel', 'clear fee', 'change business unit', 'reset'] as const)(
    'clears stored court fee payment details and origin on %s',
    (action) => {
      const [initialUnit, nextUnit] = OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK.refData;
      store.setBusinessUnit(initialUnit);
      store.setDraftJourney('courtFee');
      store.setCourtFeeDraft({ courtFeeId: 1, amountPaid: '25', numberOfItems: '2' });
      store.setCourtFeePaymentOrigin('over-underpayment-confirmation');
      store.setCourtFeePaymentDetails({
        paymentReceivedFrom: 'applicant',
        paymentMethod: 'NC',
        payerType: 'company',
        companyName: 'Example Ltd',
        addressLine1: null,
        addressLine2: null,
        addressLine3: null,
        postcode: null,
      });
      if (action === 'cancel') store.setDraftJourney(null);
      else if (action === 'clear fee') store.setCourtFeeDraft(null);
      else if (action === 'change business unit') store.setBusinessUnit(nextUnit);
      else store.reset();
      expect(store.courtFeePaymentDetails()).toBeNull();
      expect(store.courtFeePaymentOrigin()).toBeNull();
    },
  );

  it('retains payment details for the same fee draft and clears them if the fee changes', () => {
    const fee = { courtFeeId: 1, amountPaid: '25', numberOfItems: '2' };
    const details = {
      paymentReceivedFrom: 'applicant',
      paymentMethod: 'NC',
      payerType: 'company',
      companyName: 'Example Ltd',
      addressLine1: null,
      addressLine2: null,
      addressLine3: null,
      postcode: null,
    };
    store.setCourtFeeDraft(fee);
    store.setCourtFeePaymentOrigin('court-fee-details');
    store.setCourtFeePaymentDetails(details);
    store.setCourtFeeDraft({ ...fee });
    expect(store.courtFeePaymentDetails()).toEqual(details);
    store.setCourtFeeDraft({ ...fee, amountPaid: '30' });
    expect(store.courtFeePaymentDetails()).toBeNull();
    expect(store.courtFeePaymentOrigin()).toBeNull();
  });

  it.each(['business unit change', 'reset'] as const)(
    'should clear criminal search and payment drafts on %s',
    (action) => {
      const [initialBusinessUnit, nextBusinessUnit] = OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK.refData;
      const criminalSearch: IFinesMciCriminalSearch = {
        activeTab: 'individuals',
        searchCriteriaCannotBeCombined: false,
        formData: {
          fsa_search_account_number: '12345678',
          fsa_search_account_individuals_search_criteria: {
            fsa_search_account_individuals_last_name: null,
            fsa_search_account_individuals_first_names: null,
            fsa_search_account_individuals_last_name_exact_match: false,
            fsa_search_account_individuals_first_names_exact_match: false,
            fsa_search_account_individuals_include_aliases: false,
          },
          fsa_search_account_companies_search_criteria: {
            fsa_search_account_companies_company_name: null,
            fsa_search_account_companies_company_name_exact_match: false,
            fsa_search_account_companies_include_aliases: false,
          },
        },
      };
      store.setBusinessUnit(initialBusinessUnit);
      store.ensureTill();
      store.setDraftJourney('courtFee');
      store.setCourtFeeDraft({ courtFeeId: 1, amountPaid: '25.00', numberOfItems: '2' });
      store.setCriminalSearch(criminalSearch);
      store.setCriminalSearchResults(OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK);
      store.setSelectedCriminalAccount(OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK.defendant_accounts[0]);
      store.setSelectedCriminalAccountAtAGlance(OPAL_FINES_ACCOUNT_DEFENDANT_AT_A_GLANCE_MOCK);
      store.setSelectedCriminalAccountHeader(FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK);

      if (action === 'reset') {
        store.reset();
      } else {
        store.setBusinessUnit(nextBusinessUnit);
      }

      expect(store.criminalSearch()).toBeNull();
      expect(store.criminalSearchResults()).toBeNull();
      expect(store.selectedCriminalAccount()).toBeNull();
      expect(store.selectedCriminalAccountAtAGlance()).toBeNull();
      expect(store.selectedCriminalAccountHeader()).toBeNull();
      expect(store.draftJourney()).toBeNull();
      expect(store.courtFeeDraft()).toBeNull();
      expect(store.tills()).toEqual([]);
    },
  );

  it('should store the selected business unit', () => {
    const businessUnit = OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK.refData[0];

    store.setBusinessUnit(businessUnit);

    expect(store.businessUnit()).toEqual(businessUnit);
  });

  it.each(['selection', 'results', 'search reset'] as const)(
    'should clear stored at-a-glance data when changing the %s',
    (action) => {
      const account = OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK.defendant_accounts[0];
      store.setSelectedCriminalAccount(account);
      store.setSelectedCriminalAccountAtAGlance(OPAL_FINES_ACCOUNT_DEFENDANT_AT_A_GLANCE_MOCK);
      expect(store.selectedCriminalAccountAtAGlance()).toEqual(OPAL_FINES_ACCOUNT_DEFENDANT_AT_A_GLANCE_MOCK);
      store.setSelectedCriminalAccountHeader(FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK);

      if (action === 'selection') {
        store.setSelectedCriminalAccount(null);
      } else if (action === 'results') {
        store.setCriminalSearchResults(OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK);
      } else {
        store.resetCriminalSearch();
      }

      expect(store.selectedCriminalAccountAtAGlance()).toBeNull();
      expect(store.selectedCriminalAccountHeader()).toBeNull();
    },
  );

  it('should clear the in-progress till when the selected business unit changes', () => {
    const [initialBusinessUnit, nextBusinessUnit] = OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK.refData;
    store.setBusinessUnit(initialBusinessUnit);
    store.setSuspensePayment(SUSPENSE_PAYMENT);
    store.ensureTill();

    store.setBusinessUnit(nextBusinessUnit);

    expect(store.businessUnit()).toEqual(nextBusinessUnit);
    expect(store.tills()).toEqual([]);
    expect(store.suspensePayment()).toBeNull();
  });

  describe('saving criminal payments', () => {
    const account = OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK.defendant_accounts[0];
    const payment: IFinesMciCriminalPayment = {
      amount: '10.01',
      payerType: 'thirdParty',
      thirdPartyName: 'Test Payer',
      methodOfPayment: 'creditTransfer',
      paymentReferencePostalOrder: '',
      paymentReferenceCheque: '',
      paymentReferenceCreditTransfer: 'TEST-REFERENCE',
      source: 'NatWest',
    };

    function prepare() {
      store.setBusinessUnit(OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK.refData[0]);
      store.setSelectedCriminalAccount(account);
      store.setDraftJourney('criminal');
      store.setCriminalPayment(payment);
    }

    it('saves all payment details with the defendant and creates the till when needed', () => {
      prepare();
      const paymentId = store.saveCriminalPayment();
      expect(store.tills()).toEqual([
        {
          tillId: expect.any(String),
          payments: [
            {
              paymentId,
              journey: 'criminal',
              criminalPayment: payment,
              criminalAccount: account,
              accountBalance: account.account_balance,
            },
          ],
        },
      ]);
      expect(store.criminalPayment()).toBeNull();
      expect(store.draftJourney()).toBeNull();
      store.setCriminalPayment({ ...payment, amount: '20.00' });
      expect(store.tills()[0].payments[0].criminalPayment).toEqual(payment);
    });

    it('amends a saved criminal payment without adding another row and can remove it', () => {
      prepare();
      const paymentId = store.saveCriminalPayment()!;
      expect(store.editCriminalPayment(paymentId)).toBe(true);
      store.setCriminalPayment({ ...payment, amount: '12.00' });
      expect(store.saveCriminalPayment()).toBe(paymentId);
      expect(store.tills()[0].payments).toHaveLength(1);
      expect(store.tills()[0].payments[0].criminalPayment?.amount).toBe('12.00');
      store.removePayment(paymentId);
      expect(store.tills()[0].payments).toEqual([]);
    });

    it('replaces the original payment after searching for another defendant', () => {
      prepare();
      const paymentId = store.saveCriminalPayment()!;
      const replacementAccount = {
        ...account,
        defendant_account_id: 987654,
        account_number: 'REPLACEMENT',
      };

      expect(store.editCriminalPayment(paymentId)).toBe(true);
      store.resetCriminalSearch();
      store.setCriminalSearch(FINES_MCI_CRIMINAL_SEARCH_MOCK);
      store.setCriminalSearchResults(OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK);
      expect(store.editingPaymentId()).toBe(paymentId);

      store.setSelectedCriminalAccount(replacementAccount);
      store.setCriminalPayment({ ...payment, amount: '12.00' });
      expect(store.saveCriminalPayment()).toBe(paymentId);
      expect(store.tills()[0].payments).toHaveLength(1);
      expect(store.tills()[0].payments[0]).toMatchObject({
        paymentId,
        criminalAccount: replacementAccount,
        criminalPayment: { amount: '12.00' },
      });
      expect(store.editingPaymentId()).toBeNull();
    });

    it('discards the edit ID when the criminal journey is abandoned', () => {
      prepare();
      const paymentId = store.saveCriminalPayment()!;
      store.editCriminalPayment(paymentId);

      store.setDraftJourney(null);

      expect(store.editingPaymentId()).toBeNull();
      expect(store.tills()[0].payments[0].paymentId).toBe(paymentId);
    });

    it('restores the saved account details needed to amend a criminal payment', () => {
      prepare();
      const atAGlance = { ...OPAL_FINES_ACCOUNT_DEFENDANT_AT_A_GLANCE_MOCK, account_balance: -80 };
      const header = FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK;
      store.setSelectedCriminalAccountAtAGlance(atAGlance);
      store.setSelectedCriminalAccountHeader(header);
      const paymentId = store.saveCriminalPayment()!;
      store.resetCriminalSearch();

      expect(store.editCriminalPayment(paymentId)).toBe(true);
      expect(store.selectedCriminalAccount()).toEqual(account);
      expect(store.selectedCriminalAccountAtAGlance()).toEqual(atAGlance);
      expect(store.selectedCriminalAccountHeader()).toEqual(header);
      expect(store.criminalPayment()).toEqual(payment);
    });

    it('does not restore a stale edit draft after a new payment supersedes it', () => {
      prepare();
      const paymentId = store.saveCriminalPayment()!;
      const previousDraft = store.captureCriminalEditDraft();
      expect(store.editCriminalPayment(paymentId)).toBe(true);
      store.clearEditingPayment();
      store.resetCriminalSearch();

      store.restoreCriminalEditDraft(paymentId, previousDraft);

      expect(store.editingPaymentId()).toBeNull();
      expect(store.criminalPayment()).toBeNull();
      expect(store.tills()[0].payments[0].paymentId).toBe(paymentId);
    });

    it('does not edit a payment that is missing or has no criminal account', () => {
      prepare();
      const tillId = store.ensureTill();
      const incompleteId = store.addPayment(tillId, 'criminal');

      expect(store.editCriminalPayment('unknown-payment')).toBe(false);
      expect(store.editCriminalPayment(incompleteId)).toBe(false);
      expect(store.editingPaymentId()).toBeNull();
    });

    it('restores the previous payment when navigation after an amendment fails', () => {
      prepare();
      const paymentId = store.saveCriminalPayment()!;
      store.finishCriminalPaymentSave();
      store.editCriminalPayment(paymentId);
      store.setCriminalPayment({ ...payment, amount: '12.00' });
      store.saveCriminalPayment();
      store.undoCriminalPaymentSave(paymentId);
      expect(store.tills()[0].payments[0].criminalPayment?.amount).toBe('10.01');
      expect(store.criminalPayment()?.amount).toBe('12.00');
      expect(store.editingPaymentId()).toBe(paymentId);
    });

    it('restores an amended payment without changing payments in another till', () => {
      prepare();
      const paymentId = store.saveCriminalPayment()!;
      store.setCriminalPayment({ ...payment, amount: '20.00' });
      const otherPaymentId = store.saveCriminalPayment()!;
      const otherTill = { tillId: 'other-till', payments: [{ paymentId: 'other', journey: 'suspense' as const }] };
      patchState(unprotected(store), { tills: [...store.tills(), otherTill] });
      store.editCriminalPayment(paymentId);
      store.setCriminalPayment({ ...payment, amount: '12.00' });
      store.saveCriminalPayment();

      store.undoCriminalPaymentSave(paymentId);

      expect(store.tills()[0].payments[0].criminalPayment?.amount).toBe('10.01');
      expect(store.tills()[0].payments[1].paymentId).toBe(otherPaymentId);
      expect(store.tills()[1]).toEqual(otherTill);
    });

    it('adds the criminal payment to the current till while preserving another till', () => {
      prepare();
      const tillId = store.ensureTill();
      const otherTill = {
        tillId: 'other-till',
        payments: [{ paymentId: 'existing-payment', journey: 'suspense' as const }],
      };
      patchState(unprotected(store), { tills: [...store.tills(), otherTill] });
      store.saveCriminalPayment();
      expect(store.tills()[0].tillId).toBe(tillId);
      expect(store.tills()[0].payments[0].criminalPayment).toEqual(payment);
      expect(store.tills()[1]).toEqual(otherTill);
    });

    it('restores a failed save without changing previous payments or other tills', () => {
      prepare();
      store.addPayment(store.ensureTill(), 'suspense');
      const otherTill = { tillId: 'other-till', payments: [] };
      patchState(unprotected(store), { tills: [...store.tills(), otherTill] });
      const originalTills = store.tills();
      const id = store.saveCriminalPayment()!;
      store.undoCriminalPaymentSave(id);
      expect(store.tills()).toEqual(originalTills);
      expect(store.criminalPayment()).toEqual(payment);
      expect(store.draftJourney()).toBe('criminal');
      expect(store.selectedCriminalAccount()).toEqual(account);
    });

    it.each(['missing', 'non-criminal'])('does not restore an unrelated saved entry: %s', (kind) => {
      prepare();
      const id = store.addPayment(store.ensureTill(), 'suspense');
      const originalTills = store.tills();
      store.undoCriminalPaymentSave(kind === 'missing' ? 'unknown-payment' : id);
      expect(store.tills()).toEqual(originalTills);
      expect(store.criminalPayment()).toEqual(payment);
    });

    it('does not save a second payment after the draft has been submitted', () => {
      prepare();
      store.saveCriminalPayment();
      expect(store.saveCriminalPayment()).toBeNull();
      expect(store.tills()[0].payments).toHaveLength(1);
    });

    it.each(['business unit', 'account', 'payment'])('does not save without the %s', (missing) => {
      if (missing !== 'business unit') store.setBusinessUnit(OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK.refData[0]);
      if (missing !== 'account') store.setSelectedCriminalAccount(account);
      if (missing !== 'payment') store.setCriminalPayment(payment);
      expect(store.saveCriminalPayment()).toBeNull();
      expect(store.tills()).toEqual([]);
    });
  });

  it('should store suspense payment details', () => {
    store.setSuspensePayment(SUSPENSE_PAYMENT);

    expect(store.suspensePayment()).toEqual(SUSPENSE_PAYMENT);
  });

  it('should preserve the till, payments and criminal search when reselecting the same business unit', () => {
    const businessUnit = OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK.refData[0];
    const account = OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK.defendant_accounts[0];
    store.setBusinessUnit(businessUnit);
    const tillId = store.ensureTill();
    store.addPayment(tillId, 'criminal');
    const tills = store.tills();
    const courtFeeDraft = { courtFeeId: 1, amountPaid: '25.00', numberOfItems: '2' };
    store.setDraftJourney('courtFee');
    store.setCourtFeeDraft(courtFeeDraft);
    store.setCriminalSearchResults(OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK);
    store.setSelectedCriminalAccount(account);

    store.setBusinessUnit({ ...businessUnit });

    expect(store.ensureTill()).toBe(tillId);
    expect(store.tills()).toEqual(tills);
    expect(store.courtFeeDraft()).toEqual(courtFeeDraft);
    expect(store.criminalSearchResults()).toEqual(OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK);
    expect(store.selectedCriminalAccount()).toEqual(account);
  });

  it('should reset the selected business unit', () => {
    store.setBusinessUnit(OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK.refData[0]);
    store.setDraftJourney('suspense');
    store.setSuspensePayment(SUSPENSE_PAYMENT);
    store.ensureTill();

    store.reset();

    expect(store.businessUnit()).toBeNull();
    expect(store.tills()).toEqual([]);
    expect(store.draftJourney()).toBeNull();
    expect(store.suspensePayment()).toBeNull();
  });

  it('keeps court fee details in memory until the journey is cancelled or the business unit changes', () => {
    const [initialBusinessUnit, nextBusinessUnit] = OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK.refData;
    const draft = {
      courtFeeId: 1,
      amountPaid: '25.00',
      numberOfItems: '2',
    };
    store.setBusinessUnit(initialBusinessUnit);
    store.setDraftJourney('courtFee');
    store.setCourtFeeDraft(draft);

    expect(store.courtFeeDraft()).toEqual(draft);

    store.setBusinessUnit(nextBusinessUnit);

    expect(store.courtFeeDraft()).toBeNull();
  });

  it('should create the in-progress till and return its id', () => {
    vi.spyOn(crypto, 'randomUUID').mockReturnValue('00000000-0000-4000-8000-000000000001');

    expect(store.ensureTill()).toBe('00000000-0000-4000-8000-000000000001');
    expect(store.tills()).toEqual([{ tillId: '00000000-0000-4000-8000-000000000001', payments: [] }]);
  });

  it('tracks creation for the current draft and clears it when the draft is reset or the business unit changes', () => {
    const [firstUnit, nextUnit] = OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK.refData;
    store.setBusinessUnit(firstUnit);
    const tillId = store.ensureTill();
    expect(store.beginTillCreation(tillId)).toBe(true);
    store.markTillCreated(tillId);
    expect(store.pendingTillId()).toBeNull();
    expect(store.createdTillId()).toBe(tillId);
    expect(store.beginTillCreation(tillId)).toBe(false);

    store.setBusinessUnit(nextUnit);
    expect(store.createdTillId()).toBeNull();
    const nextTillId = store.ensureTill();
    expect(store.beginTillCreation(nextTillId)).toBe(true);
    store.markTillCreated(nextTillId);
    store.reset();
    expect(store.createdTillId()).toBeNull();
  });

  it('locks the pending till against duplicate submission and payment changes until a failed request is released', () => {
    const [businessUnit, anotherBusinessUnit] = OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK.refData;
    store.setBusinessUnit(businessUnit);
    store.setSelectedCriminalAccount(OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK.defendant_accounts[0]);
    store.setCriminalPayment({
      amount: '10.00',
      payerType: 'defendant',
      thirdPartyName: '',
      methodOfPayment: 'notesCoins',
      paymentReferencePostalOrder: '',
      paymentReferenceCheque: '',
      paymentReferenceCreditTransfer: '',
      source: null,
    });
    const paymentId = store.saveCriminalPayment()!;
    const tillId = store.tills()[0].tillId;
    expect(store.beginTillCreation('unknown-till')).toBe(false);

    expect(store.beginTillCreation(tillId)).toBe(true);
    expect(store.pendingTillId()).toBe(tillId);
    expect(store.beginTillCreation(tillId)).toBe(false);
    store.markTillCreated('unknown-till');
    expect(store.pendingTillId()).toBe(tillId);
    expect(store.editCriminalPayment(paymentId)).toBe(false);
    store.setSelectedCriminalAccount(OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK.defendant_accounts[0]);
    store.setCriminalPayment({
      amount: '20.00',
      payerType: 'defendant',
      thirdPartyName: '',
      methodOfPayment: 'notesCoins',
      paymentReferencePostalOrder: '',
      paymentReferenceCheque: '',
      paymentReferenceCreditTransfer: '',
      source: null,
    });
    expect(store.saveCriminalPayment()).toBeNull();
    store.removePayment(paymentId);
    expect(store.addPayment(tillId, 'criminal')).toBe('');
    store.setBusinessUnit(anotherBusinessUnit);
    store.reset();
    expect(store.businessUnit()).toEqual(businessUnit);
    expect(store.tills()[0].payments.map((payment) => payment.paymentId)).toEqual([paymentId]);

    store.releaseTillCreation('unknown-till');
    expect(store.pendingTillId()).toBe(tillId);
    store.releaseTillCreation(tillId);
    expect(store.pendingTillId()).toBeNull();
    expect(store.editCriminalPayment(paymentId)).toBe(true);
    expect(store.beginTillCreation(tillId)).toBe(true);
  });

  it('keeps an unconfirmed till locked and clears that status only after a definite rejection', () => {
    store.setBusinessUnit(OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK.refData[0]);
    const tillId = store.ensureTill();
    store.markTillCreationUnconfirmed(tillId);
    expect(store.unconfirmedTillId()).toBeNull();

    expect(store.beginTillCreation(tillId)).toBe(true);
    store.markTillCreationUnconfirmed('other-till');
    expect(store.unconfirmedTillId()).toBeNull();
    store.markTillCreationUnconfirmed(tillId);
    expect(store.unconfirmedTillId()).toBe(tillId);
    expect(store.beginTillCreation(tillId)).toBe(false);
    store.releaseTillCreation(tillId);
    expect(store.pendingTillId()).toBeNull();
    expect(store.unconfirmedTillId()).toBeNull();
  });

  it('should reuse the in-progress till when ensuring a till exists', () => {
    vi.spyOn(crypto, 'randomUUID').mockReturnValue('00000000-0000-4000-8000-000000000001');
    const tillId = store.ensureTill();

    expect(store.ensureTill()).toBe(tillId);
    expect(store.tills()).toHaveLength(1);
  });

  it.each(['criminal', 'courtFee', 'suspense'] as const)(
    'should add a %s payment to the matching till and return its id',
    (journey) => {
      vi.spyOn(crypto, 'randomUUID')
        .mockReturnValueOnce('00000000-0000-4000-8000-000000000001')
        .mockReturnValueOnce('00000000-0000-4000-8000-000000000002');
      store.ensureTill();
      store.setDraftJourney(journey);

      expect(store.addPayment('00000000-0000-4000-8000-000000000001', journey)).toBe(
        '00000000-0000-4000-8000-000000000002',
      );
      expect(store.tills()).toEqual([
        {
          tillId: '00000000-0000-4000-8000-000000000001',
          payments: [{ paymentId: '00000000-0000-4000-8000-000000000002', journey }],
        },
      ]);
      expect(store.draftJourney()).toBeNull();
    },
  );

  it('should leave tills unchanged when adding a payment to an unknown till', () => {
    vi.spyOn(crypto, 'randomUUID')
      .mockReturnValueOnce('00000000-0000-4000-8000-000000000001')
      .mockReturnValueOnce('00000000-0000-4000-8000-000000000002');
    store.ensureTill();
    store.setDraftJourney('courtFee');

    expect(store.addPayment('missing-till', 'courtFee')).toBe('00000000-0000-4000-8000-000000000002');
    expect(store.tills()).toEqual([{ tillId: '00000000-0000-4000-8000-000000000001', payments: [] }]);
    expect(store.draftJourney()).toBe('courtFee');
  });

  it('adds a payment to one till while leaving another till intact', () => {
    const firstTillId = store.ensureTill();
    const otherTill = { tillId: 'other-till', payments: [] };
    patchState(unprotected(store), { tills: [...store.tills(), otherTill] });

    store.addPayment(firstTillId, 'criminal');

    expect(store.tills()[0].payments).toHaveLength(1);
    expect(store.tills()[1]).toEqual(otherTill);
  });

  it('should clear the previous account selection when replacing or clearing search results without changing till state', () => {
    const businessUnit = OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK.refData[0];
    store.setBusinessUnit(businessUnit);
    const tillId = store.ensureTill();
    store.addPayment(tillId, 'criminal');
    const tills = store.tills();
    const account = OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK.defendant_accounts[0];

    store.setSelectedCriminalAccount(account);
    store.setCriminalSearchResults(OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK);

    expect(store.criminalSearchResults()).toEqual(OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK);
    expect(store.selectedCriminalAccount()).toBeNull();

    store.setSelectedCriminalAccount(account);
    store.setCriminalSearchResults(null);

    expect(store.criminalSearchResults()).toBeNull();
    expect(store.selectedCriminalAccount()).toBeNull();
    expect(store.businessUnit()).toEqual(businessUnit);
    expect(store.tills()).toEqual(tills);
  });

  it('should retain search results when selecting and clearing an account', () => {
    const account = OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK.defendant_accounts[0];
    store.setCriminalSearchResults(OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK);

    store.setSelectedCriminalAccount(account);

    expect(store.selectedCriminalAccount()).toEqual(account);
    expect(store.criminalSearchResults()).toEqual(OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK);

    store.setSelectedCriminalAccount(null);

    expect(store.selectedCriminalAccount()).toBeNull();
    expect(store.criminalSearchResults()).toEqual(OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK);
  });

  it('should reset criminal search without clearing the business unit, tills or payments', () => {
    const businessUnit = OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK.refData[0];
    store.setBusinessUnit(businessUnit);
    const tillId = store.ensureTill();
    store.addPayment(tillId, 'criminal');
    const tills = store.tills();
    store.setCriminalSearchResults(OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK);
    store.setSelectedCriminalAccount(OPAL_FINES_DEFENDANT_ACCOUNT_RESPONSE_INDIVIDUAL_MOCK.defendant_accounts[0]);

    store.resetCriminalSearch();

    expect(store.criminalSearchResults()).toBeNull();
    expect(store.selectedCriminalAccount()).toBeNull();
    expect(store.businessUnit()).toEqual(businessUnit);
    expect(store.tills()).toEqual(tills);
  });
});

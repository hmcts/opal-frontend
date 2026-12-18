import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { FinesMacReviewAccountComponent } from './fines-mac-review-account.component';
import { provideRouter, ActivatedRoute } from '@angular/router';
import { of, throwError } from 'rxjs';
import { FINES_MAC_STATE_MOCK } from '../mocks/fines-mac-state.mock';
import { OPAL_FINES_COURT_REF_DATA_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-court-ref-data.mock';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { OPAL_FINES_COURT_PRETTY_NAME_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-court-pretty-name.mock';
import { OPAL_FINES_OFFENCES_REF_DATA_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-offences-ref-data.mock';
import { OPAL_FINES_LOCAL_JUSTICE_AREA_REF_DATA_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-local-justice-area-ref-data.mock';
import { OPAL_FINES_LOCAL_JUSTICE_AREA_PRETTY_NAME_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-local-justice-area-pretty-name.mock';
import { OPAL_FINES_DRAFT_ADD_ACCOUNT_PAYLOAD_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-draft-add-account-payload.mock';
import { FinesMacPayloadService } from '../services/fines-mac-payload/fines-mac-payload.service';
import { FINES_MAC_PAYLOAD_ADD_ACCOUNT } from '../services/fines-mac-payload/mocks/fines-mac-payload-add-account.mock';
import { FinesMacStoreType } from '../stores/types/fines-mac-store.type';
import { FinesMacStore } from '../stores/fines-mac.store';
import { IFetchMapFinesMacPayload } from '../routing/resolvers/fetch-map-fines-mac-payload-resolver/interfaces/fetch-map-fines-mac-payload.interface';
import { FinesDraftStoreType } from '../../fines-draft/stores/types/fines-draft.type';
import { FinesDraftStore } from '../../fines-draft/stores/fines-draft.store';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { UtilsService } from '@hmcts/opal-frontend-common/services/utils-service';
import { DateService } from '@hmcts/opal-frontend-common/services/date-service';
import { OPAL_USER_STATE_MOCK } from '@hmcts/opal-frontend-common/services/opal-user-service/mocks';
import { FINES_DRAFT_STATE } from '../../fines-draft/constants/fines-draft-state.constant';
import { OPAL_FINES_RESULTS_REF_DATA_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-results-ref-data.mock';
import { OPAL_FINES_MAJOR_CREDITOR_REF_DATA_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-major-creditor-ref-data.mock';
import { OPAL_FINES_PROSECUTOR_REF_DATA_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-prosecutor-ref-data.mock';
import { GLOBAL_ERROR_STATE } from '@hmcts/opal-frontend-common/stores/global/constants';
import { FINES_ACCOUNT_TYPES } from '../../constants/fines-account-types.constant';
import {
  RELEASE_1A_1_1_FEATURE_FLAG,
  RELEASE_1A_1_2_FEATURE_FLAG,
  RELEASE_1A_1_3_FEATURE_FLAG,
} from '../../constants/release-feature-flags.constant';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createSpyObj } from '@app/testing/create-spy-obj.helper';
import { FINES_MAC_DEFENDANT_TYPES_KEYS } from '../constants/fines-mac-defendant-types-keys';
import { IFinesMacAddAccountRequestPayload } from '../services/fines-mac-payload/interfaces/fines-mac-payload-add-account-request.interface';
import { IFinesMacReplaceAccountRequestPayload } from '../services/fines-mac-payload/interfaces/fines-mac-payload-replace-account-request.interface';
import { IFinesMacState } from '../interfaces/fines-mac-state.interface';
import { FINES_MAC_PAYLOAD_FINES_MAC_STATE } from '../services/fines-mac-payload/mocks/fines-mac-payload-fines-mac-state.mock';
import { FINES_MAC_PAYLOAD_ADD_ACCOUNT_FIXED_PENALTY_MOCK } from '../services/fines-mac-payload/mocks/fines-mac-payload-add-account-fixed-penalty.mock';
import { FINES_MAC_PAYMENT_TERMS_FORM } from '../fines-mac-payment-terms/constants/fines-mac-payment-terms-form';
import { IS_LEGACY_MODE_FEATURE_FLAG } from '../../constants/environment-feature-flags.constant';
import { IOpalFinesProsecutor } from '@services/fines/opal-fines-service/interfaces/opal-fines-prosecutor.interface';

const ADD_ACCOUNT_REQUEST: IFinesMacAddAccountRequestPayload = {
  business_unit_id: FINES_MAC_PAYLOAD_ADD_ACCOUNT.business_unit_id!,
  account: FINES_MAC_PAYLOAD_ADD_ACCOUNT.account,
  account_type: FINES_MAC_PAYLOAD_ADD_ACCOUNT.account_type!,
  account_status: FINES_MAC_PAYLOAD_ADD_ACCOUNT.account_status,
  status_message: null,
  source: 'MAC',
};

const REPLACE_ACCOUNT_REQUEST: IFinesMacReplaceAccountRequestPayload = {
  business_unit_id: FINES_MAC_PAYLOAD_ADD_ACCOUNT.business_unit_id!,
  account: FINES_MAC_PAYLOAD_ADD_ACCOUNT.account,
  account_type: FINES_MAC_PAYLOAD_ADD_ACCOUNT.account_type!,
  account_status: FINES_MAC_PAYLOAD_ADD_ACCOUNT.account_status,
};

// Shared factory for setting up the test module
function createTestModule(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  snapshotData?: any,
  options: {
    useRealPayloadService?: boolean;
    finesMacState?: IFinesMacState;
    appMode?: 'legacy' | 'opal';
    amend?: boolean;
  } = {},
) {
  const mockOpalFinesService = {
    getCourtPrettyName: vi.fn().mockReturnValue(OPAL_FINES_COURT_PRETTY_NAME_MOCK),
    getLocalJusticeAreaPrettyName: vi.fn().mockReturnValue(OPAL_FINES_LOCAL_JUSTICE_AREA_PRETTY_NAME_MOCK),
    getOffenceByCjsCode: vi.fn().mockReturnValue(of(OPAL_FINES_OFFENCES_REF_DATA_MOCK)),
    getProsecutors: vi.fn().mockReturnValue(of(OPAL_FINES_PROSECUTOR_REF_DATA_MOCK)),
    getProsecutorPrettyName: vi.fn(OpalFines.prototype.getProsecutorPrettyName),
    getResultPrettyName: vi.fn(OpalFines.prototype.getResultPrettyName),
    getMajorCreditorPrettyName: vi.fn(OpalFines.prototype.getMajorCreditorPrettyName),
    postDraftAddAccountPayload: vi.fn().mockReturnValue(of(structuredClone(OPAL_FINES_DRAFT_ADD_ACCOUNT_PAYLOAD_MOCK))),
    putDraftAddAccountPayload: vi.fn().mockReturnValue(of(structuredClone(OPAL_FINES_DRAFT_ADD_ACCOUNT_PAYLOAD_MOCK))),
  };

  const mockDateService = createSpyObj(DateService, ['getFromFormatToFormat', 'calculateAge']);
  const mockUtilsService = createSpyObj(UtilsService, [
    'scrollToTop',
    'upperCaseFirstLetter',
    'formatSortCode',
    'formatAddress',
    'convertToMonetaryString',
    'upperCaseAllLetters',
  ]);

  const mockFinesMacPayloadService = createSpyObj(FinesMacPayloadService, [
    'buildAddAccountPayload',
    'buildReplaceAccountPayload',
    'mapAccountPayload',
    'getDefendantName',
  ]);
  mockFinesMacPayloadService['buildReplaceAccountPayload'].mockReturnValue(structuredClone(REPLACE_ACCOUNT_REQUEST));
  mockFinesMacPayloadService['buildAddAccountPayload'].mockReturnValue(structuredClone(ADD_ACCOUNT_REQUEST));
  mockFinesMacPayloadService['getDefendantName'].mockReturnValue('Test Defendant Name');

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const defaultData: any = {
    localJusticeAreas: OPAL_FINES_LOCAL_JUSTICE_AREA_REF_DATA_MOCK,
    courts: OPAL_FINES_COURT_REF_DATA_MOCK,
    results: OPAL_FINES_RESULTS_REF_DATA_MOCK,
    majorCreditors: OPAL_FINES_MAJOR_CREDITOR_REF_DATA_MOCK,
  };
  if (snapshotData) {
    Object.assign(defaultData, snapshotData);
  }

  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    imports: [FinesMacReviewAccountComponent],
    providers: [
      { provide: OpalFines, useValue: mockOpalFinesService },
      options.useRealPayloadService
        ? FinesMacPayloadService
        : { provide: FinesMacPayloadService, useValue: mockFinesMacPayloadService },
      options.useRealPayloadService ? UtilsService : { provide: UtilsService, useValue: mockUtilsService },
      options.useRealPayloadService ? DateService : { provide: DateService, useValue: mockDateService },
      provideRouter([]),
      provideHttpClient(withInterceptorsFromDi()),
      provideHttpClientTesting(),
      {
        provide: ActivatedRoute,
        useValue: {
          parent: of('manual-account-creation'),
          snapshot: {
            paramMap: {
              get: (key: string) => {
                if (key === 'draftAccountId') return '1';
                return null;
              },
            },
            data: defaultData,
          },
        },
      },
    ],
  }).compileComponents();

  const globalStore = TestBed.inject(GlobalStore);
  globalStore.setFeatureFlags({ [IS_LEGACY_MODE_FEATURE_FLAG]: options.appMode === 'legacy' });
  globalStore.setUserState(OPAL_USER_STATE_MOCK);
  globalStore.setBannerError({
    ...GLOBAL_ERROR_STATE,
  });
  const finesMacStore = TestBed.inject(FinesMacStore);
  finesMacStore.setFinesMacStore(options.finesMacState ?? FINES_MAC_STATE_MOCK);
  const finesDraftStore = TestBed.inject(FinesDraftStore);
  finesDraftStore.setFinesDraftState(FINES_DRAFT_STATE);
  finesDraftStore.setAmend(options.amend ?? false);
  const fixture = TestBed.createComponent(FinesMacReviewAccountComponent);
  const component = fixture.componentInstance;
  fixture.detectChanges();
  return {
    fixture,
    component,
    mockOpalFinesService,
    mockFinesMacPayloadService,
    globalStore,
    mockUtilsService,
    finesMacStore,
    finesDraftStore,
    mockDateService,
  };
}

describe('FinesMacReviewAccountComponent', () => {
  describe('mode-specific prosecutor identifiers in account submission', () => {
    it.each(
      (['legacy', 'opal'] as const).flatMap((appMode) =>
        [FINES_ACCOUNT_TYPES['Fixed Penalty'], FINES_ACCOUNT_TYPES['Conditional Caution']].flatMap((accountType) =>
          [
            { code: '001X', prosecutorId: 1865 },
            { code: '0998', prosecutorId: 1223 },
          ].flatMap(({ code, prosecutorId }) =>
            [false, true].map((amend) => ({
              accountType,
              appMode,
              code,
              prosecutorId,
              originatorId: appMode === 'opal' ? code : String(prosecutorId),
              amend,
              request: amend ? 'resubmitting' : 'submitting',
            })),
          ),
        ),
      ),
    )(
      'should retain $appMode prosecutor identifier $originatorId and account details when $request $accountType',
      ({ accountType, appMode, code, prosecutorId, originatorId, amend }) => {
        const finesMacState = structuredClone(FINES_MAC_PAYLOAD_FINES_MAC_STATE);
        finesMacState.accountDetails.formData.fm_create_account_account_type = accountType;
        finesMacState.courtDetails.formData.fm_court_details_originator_id = originatorId;
        finesMacState.courtDetails.formData.fm_court_details_originator_name = 'Police force';
        const isFixedPenalty = accountType === FINES_ACCOUNT_TYPES['Fixed Penalty'];
        if (isFixedPenalty) {
          finesMacState.originatorType.formData.fm_originator_type_originator_type = 'FP';
          finesMacState.paymentTerms = structuredClone(FINES_MAC_PAYMENT_TERMS_FORM);
        }
        const prosecutor: IOpalFinesProsecutor = {
          ...OPAL_FINES_PROSECUTOR_REF_DATA_MOCK.ref_data[1],
          prosecutor_id: prosecutorId,
          prosecutor_code: code,
        };
        if (appMode === 'opal') {
          delete prosecutor.prosecutor_id;
        } else {
          delete prosecutor.prosecutor_code;
        }
        const prosecutors = { count: 1, ref_data: [prosecutor] };
        const majorCreditors = {
          count: 1,
          refData: [{ ...OPAL_FINES_MAJOR_CREDITOR_REF_DATA_MOCK.refData[0], major_creditor_id: 3999 }],
        };
        const setup = createTestModule(
          { prosecutors, majorCreditors },
          { useRealPayloadService: true, finesMacState, appMode, amend },
        );
        setup.finesDraftStore.setDraftAccountId(42);
        const expectedAccount = structuredClone(
          isFixedPenalty
            ? FINES_MAC_PAYLOAD_ADD_ACCOUNT_FIXED_PENALTY_MOCK.account
            : FINES_MAC_PAYLOAD_ADD_ACCOUNT.account,
        );
        expectedAccount.originator_id = originatorId;
        expectedAccount.originator_name = 'Police force';
        expectedAccount.defendant.parent_guardian = null;

        expect(setup.fixture.nativeElement.textContent).toContain(`Police force (${originatorId})`);

        setup.component.submitForReview();

        if (amend) {
          expect(setup.mockOpalFinesService.putDraftAddAccountPayload).toHaveBeenCalledWith(
            42,
            expect.objectContaining({ account: expectedAccount, account_type: accountType }),
            setup.finesDraftStore.version(),
          );
          expect(setup.mockOpalFinesService.postDraftAddAccountPayload).not.toHaveBeenCalled();
        } else {
          expect(setup.mockOpalFinesService.postDraftAddAccountPayload).toHaveBeenCalledWith(
            expect.objectContaining({ account: expectedAccount, account_type: accountType }),
          );
          expect(setup.mockOpalFinesService.putDraftAddAccountPayload).not.toHaveBeenCalled();
        }
        expect(setup.finesMacStore.courtDetails().formData.fm_court_details_originator_id).toBe(originatorId);
        expect(setup.finesMacStore.courtDetails().formData.fm_court_details_originator_name).toBe('Police force');
      },
    );

    it.each([
      { appMode: 'opal', originatorId: '0998', prosecutorIdentifier: { prosecutor_code: '0998' } },
      { appMode: 'legacy', originatorId: '1865', prosecutorIdentifier: { prosecutor_id: 1865 } },
    ] as const)(
      'should resubmit a rejected Fixed Penalty with the reference name in $appMode mode',
      ({ appMode, originatorId, prosecutorIdentifier }) => {
        const draftAccountId = 1;
        const savedName = 'Example  (0998)';
        const referenceName = 'Example (Northern)';
        const finesMacDraft = structuredClone(FINES_MAC_PAYLOAD_ADD_ACCOUNT_FIXED_PENALTY_MOCK);
        finesMacDraft.draft_account_id = draftAccountId;
        finesMacDraft.account_status = 'Rejected';
        finesMacDraft.version = '"7"';
        finesMacDraft.account.originator_id = originatorId;
        finesMacDraft.account.originator_name = savedName;

        const finesMacState = structuredClone(FINES_MAC_PAYLOAD_FINES_MAC_STATE);
        finesMacState.accountDetails.formData.fm_create_account_account_type = FINES_ACCOUNT_TYPES['Fixed Penalty'];
        finesMacState.originatorType.formData.fm_originator_type_originator_type = 'FP';
        finesMacState.paymentTerms = structuredClone(FINES_MAC_PAYMENT_TERMS_FORM);
        finesMacState.courtDetails.formData.fm_court_details_originator_id = originatorId;
        finesMacState.courtDetails.formData.fm_court_details_originator_name = savedName;

        const prosecutor: IOpalFinesProsecutor = {
          ...prosecutorIdentifier,
          name: referenceName,
          address_line_1: null,
          address_line_2: null,
          address_line_3: null,
          address_line_4: null,
          address_line_5: null,
          postcode: null,
          end_date: null,
        };
        const reviewAccountFetchMap: IFetchMapFinesMacPayload = {
          finesMacState,
          finesMacDraft,
          courts: OPAL_FINES_COURT_REF_DATA_MOCK,
          localJusticeAreas: OPAL_FINES_LOCAL_JUSTICE_AREA_REF_DATA_MOCK,
          majorCreditors: OPAL_FINES_MAJOR_CREDITOR_REF_DATA_MOCK,
          results: OPAL_FINES_RESULTS_REF_DATA_MOCK,
          prosecutors: { count: 1, ref_data: [prosecutor] },
        };
        const setup = createTestModule(
          { reviewAccountFetchMap },
          { useRealPayloadService: true, appMode, amend: true },
        );

        setup.fixture.debugElement.query(By.css('button#submitAccountButton')).nativeElement.click();

        expect(setup.mockOpalFinesService.putDraftAddAccountPayload).toHaveBeenCalledExactlyOnceWith(
          draftAccountId,
          expect.objectContaining({
            account_type: FINES_ACCOUNT_TYPES['Fixed Penalty'],
            account_status: 'Resubmitted',
            account: expect.objectContaining({ originator_id: originatorId, originator_name: referenceName }),
          }),
          '"7"',
        );
        expect(setup.mockOpalFinesService.postDraftAddAccountPayload).not.toHaveBeenCalled();
        expect(setup.mockOpalFinesService.getProsecutors).not.toHaveBeenCalled();
        expect(setup.finesMacStore.courtDetails().formData.fm_court_details_originator_name).toBe(savedName);
        expect(finesMacDraft.account.originator_name).toBe(savedName);
      },
    );
  });

  describe('when snapshot has localJusticeAreas, courts, results, and major creditors only', () => {
    let component: FinesMacReviewAccountComponent;
    let fixture: ComponentFixture<FinesMacReviewAccountComponent>;
    let mockOpalFinesService: Partial<OpalFines>;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let mockFinesMacPayloadService: any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let mockUtilsService: any;
    let finesMacStore: FinesMacStoreType;
    let finesDraftStore: FinesDraftStoreType;
    let globalStore: ReturnType<typeof createTestModule>['globalStore'];

    beforeEach(async () => {
      const setup = createTestModule();
      component = setup.component;
      fixture = setup.fixture;
      mockOpalFinesService = setup.mockOpalFinesService;
      mockFinesMacPayloadService = setup.mockFinesMacPayloadService;
      mockUtilsService = setup.mockUtilsService;
      finesMacStore = setup.finesMacStore;
      finesDraftStore = setup.finesDraftStore;
      globalStore = setup.globalStore;
    });

    it('should create', () => {
      expect(component).toBeTruthy();
    });

    it('should expose release flags as disabled when missing and react when they are enabled', () => {
      expect(component.release1a1_1Enabled()).toBe(false);
      expect(component.release1a1_2Enabled()).toBe(false);
      expect(component.release1a1_3Enabled()).toBe(false);

      globalStore.setFeatureFlags({
        [RELEASE_1A_1_1_FEATURE_FLAG]: true,
        [RELEASE_1A_1_2_FEATURE_FLAG]: true,
        [RELEASE_1A_1_3_FEATURE_FLAG]: true,
      });

      expect(component.release1a1_1Enabled()).toBe(true);
      expect(component.release1a1_2Enabled()).toBe(true);
      expect(component.release1a1_3Enabled()).toBe(true);
    });

    it('should test Employer Details above Defendant Details when defendant is pgToPay', () => {
      const finesMacState = structuredClone(FINES_MAC_STATE_MOCK);
      finesMacState.accountDetails.formData.fm_create_account_defendant_type = FINES_MAC_DEFENDANT_TYPES_KEYS.pgToPay;

      finesMacStore.setFinesMacStore(finesMacState);
      fixture.detectChanges();

      const employerDetails = fixture.nativeElement.querySelector(
        '#employer-details-summary-card-list',
      ) as HTMLElement | null;
      const defendantDetails = fixture.nativeElement.querySelector(
        '#defendant-details-summary-card-list',
      ) as HTMLElement | null;

      expect(employerDetails).toBeTruthy();
      expect(defendantDetails).toBeTruthy();
      if (!employerDetails || !defendantDetails) {
        throw new Error('Expected employer and defendant details sections to render');
      }

      expect(employerDetails.compareDocumentPosition(defendantDetails) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('should enforce current template link semantics for delete account link', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const templateConsts = ((FinesMacReviewAccountComponent as any).ɵcmp?.consts ?? []).filter((entry: unknown) =>
        Array.isArray(entry),
      ) as unknown[][];
      const templateFunction =
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ((FinesMacReviewAccountComponent as any).ɵcmp?.template?.toString() as string | undefined) ?? '';
      const actionLinkConsts = templateConsts.filter(
        (entry) =>
          entry.includes('govuk-link') &&
          entry.includes('govuk-error-colour') &&
          entry.includes('href') &&
          entry.includes('click'),
      );

      expect(actionLinkConsts.length).toBeGreaterThanOrEqual(1);
      actionLinkConsts.forEach((entry) => {
        expect(entry).toContain('govuk-link--no-visited-state');
        expect(entry).toContain('href');
        expect(entry).toContain('');
        expect(entry).not.toContain('tabindex');
      });
      expect(templateFunction).not.toContain('keydown.enter');
      expect(templateFunction).not.toContain('keyup.enter');
    });

    it('should test setReviewAccountStatus when draft state is null', () => {
      finesDraftStore.setFinesDraftState(FINES_DRAFT_STATE);
      component['setReviewAccountStatus']();
      expect(component.reviewAccountStatus).toEqual('');
    });

    it('should test setAccountDetailsStatus when draft state is unknown', () => {
      finesDraftStore.setFinesDraftState({ ...structuredClone(FINES_DRAFT_STATE), account_status: 'Test' });
      component['setReviewAccountStatus']();
      expect(component.reviewAccountStatus).toEqual('');
    });

    it('should call reviewAccountFetchedMappedPayload on ngOnInit', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const reviewAccountFetchedMappedPayloadSpy = vi.spyOn<any, any>(component, 'reviewAccountFetchedMappedPayload');

      component.ngOnInit();

      expect(reviewAccountFetchedMappedPayloadSpy).toHaveBeenCalled();
    });

    it('should handle put request submitPayload failure', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const handleRequestErrorSpy = vi.spyOn<any, any>(component, 'handleRequestError');
      mockOpalFinesService.putDraftAddAccountPayload = vi
        .fn()
        .mockReturnValue(throwError(() => new Error('Something went wrong')));
      component['handlePutRequest'](REPLACE_ACCOUNT_REQUEST);
      expect(mockOpalFinesService.putDraftAddAccountPayload).toHaveBeenCalledWith(
        finesDraftStore.draft_account_id(),
        REPLACE_ACCOUNT_REQUEST,
        finesDraftStore.version(),
      );
      expect(handleRequestErrorSpy).toHaveBeenCalled();
    });

    it('should call router.navigate with submitConfirmation on submitPayload success', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const routerSpy = vi.spyOn<any, any>(component['router'], 'navigate');
      component['submitPayload']();
      expect(routerSpy).toHaveBeenCalledWith([component['finesMacRoutes'].children.submitConfirmation], {
        relativeTo: component['activatedRoute'].parent,
      });
    });

    it('should handle post request submitPayload failure', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const handleRequestErrorSpy = vi.spyOn<any, any>(component, 'handleRequestError');
      mockOpalFinesService.postDraftAddAccountPayload = vi
        .fn()
        .mockReturnValue(throwError(() => new Error('Something went wrong')));
      component['handlePostRequest'](ADD_ACCOUNT_REQUEST);
      expect(handleRequestErrorSpy).toHaveBeenCalled();
    });

    it('should test processPutResponse', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const routerSpy = vi.spyOn<any, any>(component['router'], 'navigate');
      const expectedResult = structuredClone(FINES_MAC_PAYLOAD_ADD_ACCOUNT);
      finesDraftStore.setFragment('review');

      component['processPutResponse'](expectedResult);

      expect(finesDraftStore.bannerMessage()).toEqual(`You have submitted Test Defendant Name's account for review.`);
      expect(finesMacStore.stateChanges()).toBe(false);
      expect(finesMacStore.unsavedChanges()).toBe(false);
      expect(mockFinesMacPayloadService.getDefendantName).toHaveBeenCalledWith(expectedResult);
      expect(routerSpy).toHaveBeenCalledWith([component['createAndManageTabs']], {
        fragment: finesDraftStore.fragment(),
      });
    });

    it('should test processPutResponse when fragment is empty', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const routerSpy = vi.spyOn<any, any>(component['router'], 'navigate');
      const expectedResult = structuredClone(FINES_MAC_PAYLOAD_ADD_ACCOUNT);
      finesDraftStore.setFragment('');

      component['processPutResponse'](expectedResult);

      expect(finesDraftStore.bannerMessage()).toEqual(`You have submitted Test Defendant Name's account for review.`);
      expect(finesMacStore.stateChanges()).toBe(false);
      expect(finesMacStore.unsavedChanges()).toBe(false);
      expect(mockFinesMacPayloadService.getDefendantName).toHaveBeenCalledWith(expectedResult);
      expect(routerSpy).toHaveBeenCalledWith([component['createAndManageTabs']], {});
    });

    it('should test processPostResponse', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const routerSpy = vi.spyOn<any, any>(component['router'], 'navigate');

      component['processPostResponse']();

      expect(routerSpy).toHaveBeenCalledWith([component['finesMacRoutes'].children.submitConfirmation], {
        relativeTo: component['activatedRoute'].parent,
      });
    });

    it('should test preparePutPayload', () => {
      component['preparePutPayload']();
      expect(mockFinesMacPayloadService.buildReplaceAccountPayload).toHaveBeenCalledWith(
        finesMacStore.getFinesMacStore(),
      );
    });

    it('should test preparePostPayload', () => {
      component['preparePostPayload']();
      expect(mockFinesMacPayloadService.buildAddAccountPayload).toHaveBeenCalledWith(finesMacStore.getFinesMacStore());
    });

    it('should test submitPutPayload', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const preparePutPayloadSpy = vi.spyOn<any, any>(component, 'preparePutPayload');
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const handlePutRequestSpy = vi.spyOn<any, any>(component, 'handlePutRequest');

      component['submitPutPayload']();

      expect(preparePutPayloadSpy).toHaveBeenCalled();
      expect(handlePutRequestSpy).toHaveBeenCalled();
    });

    it('should test submitPostPayload', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const preparePostPayloadSpy = vi.spyOn<any, any>(component, 'preparePostPayload');
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const handlePostRequestSpy = vi.spyOn<any, any>(component, 'handlePostRequest');

      component['submitPostPayload']();

      expect(preparePostPayloadSpy).toHaveBeenCalled();
      expect(handlePostRequestSpy).toHaveBeenCalled();
    });

    it('should handle submitPayload success', () => {
      finesDraftStore.setAmend(false);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const routerSpy = vi.spyOn<any, any>(component['router'], 'navigate');

      component['submitPayload']();

      expect(routerSpy).toHaveBeenCalledWith([component['finesMacRoutes'].children.submitConfirmation], {
        relativeTo: component['activatedRoute'].parent,
      });
    });

    it('should call router.navigate with POST', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const routerSpy = vi.spyOn<any, any>(component['router'], 'navigate');
      finesDraftStore.setAmend(false);

      component['submitPayload']();

      expect(routerSpy).toHaveBeenCalledWith([component['finesMacRoutes'].children.submitConfirmation], {
        relativeTo: component['activatedRoute'].parent,
      });
    });

    it('should call router.navigate with PUT', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const routerSpy = vi.spyOn<any, any>(component['router'], 'navigate');
      finesDraftStore.setFragmentAndAmend('review', true);

      component['submitPayload']();

      expect(routerSpy).toHaveBeenCalledWith([component['createAndManageTabs']], {
        fragment: finesDraftStore.fragment(),
      });
    });

    it('should navigate back on navigateBack when isReadOnly is false', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const routerSpy = vi.spyOn<any, any>(component['router'], 'navigate');
      component.isReadOnly = false;

      component.navigateBack();

      expect(routerSpy).toHaveBeenCalledWith([component['finesMacRoutes'].children.accountDetails], {
        relativeTo: component['activatedRoute'].parent,
      });
    });

    it('should navigate back the fixed Penalty Details form when isReadOnly is false, there is no accountType in the store and the account status is not Rejected', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const routerSpy = vi.spyOn<any, any>(component['router'], 'navigate');

      finesDraftStore.setAccountType('');
      finesDraftStore.setAccountStatus('In Progress');
      component.isReadOnly = false;
      component.accountType = 'Fixed Penalty';

      component.navigateBack();

      expect(routerSpy).toHaveBeenCalledWith([component['finesMacRoutes'].children.fixedPenaltyDetails], {
        relativeTo: expect.any(Object),
      });
    });

    it('should navigate back to inputter on navigateBack when isReadOnly is true', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const routerSpy = vi.spyOn<any, any>(component['router'], 'navigate');
      finesDraftStore.setFragment('review');
      finesDraftStore.setViewAllAccounts(false);
      finesDraftStore.setChecker(false);
      component.isReadOnly = true;
      component.navigateBack();
      expect(routerSpy).toHaveBeenCalledWith([component['createAndManageTabs']], {
        fragment: finesDraftStore.fragment(),
      });
    });

    it('should navigate back to inputter on navigateBack when isReadOnly is true and fragment is empty', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const routerSpy = vi.spyOn<any, any>(component['router'], 'navigate');
      finesDraftStore.setFragment('');
      finesDraftStore.setViewAllAccounts(false);
      finesDraftStore.setChecker(false);
      component.isReadOnly = true;
      component.navigateBack();
      expect(routerSpy).toHaveBeenCalledWith([component['createAndManageTabs']], {});
    });

    it('should navigate back to inputter on navigateBack when isReadOnly is true and fragment has value', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const routerSpy = vi.spyOn<any, any>(component['router'], 'navigate');
      finesDraftStore.setFragment('test-fragment');
      finesDraftStore.setViewAllAccounts(false);
      finesDraftStore.setChecker(false);
      component.isReadOnly = true;
      component.navigateBack();
      expect(routerSpy).toHaveBeenCalledWith([component['createAndManageTabs']], { fragment: 'test-fragment' });
    });

    it('should navigate back to view-all-rejected with review fragment on navigateBack when isReadOnly is true and viewAllAccounts is true', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const routerSpy = vi.spyOn<any, any>(component['router'], 'navigate');
      finesDraftStore.setFragment('review');
      finesDraftStore.setViewAllAccounts(true);
      finesDraftStore.setChecker(false);
      component.isReadOnly = true;
      component.navigateBack();
      expect(routerSpy).toHaveBeenCalledWith([component['viewAllAccountsTabs']], {});
    });

    it('should navigate back to in-review on navigateBack when checker is true', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const routerSpy = vi.spyOn<any, any>(component['router'], 'navigate');
      finesDraftStore.setFragment('in-review');
      finesDraftStore.setViewAllAccounts(false);
      finesDraftStore.setChecker(true);
      component.isReadOnly = true;
      component.navigateBack();
      expect(routerSpy).toHaveBeenCalledWith([component['checkAndValidateTabs']], { fragment: 'in-review' });
    });

    it('should navigate back to view-all-rejected without fragment on navigateBack when isReadOnly is true and viewAllAccounts is true', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const routerSpy = vi.spyOn<any, any>(component['router'], 'navigate');
      finesDraftStore.setViewAllAccounts(true);
      component.isReadOnly = true;
      component.navigateBack();
      expect(routerSpy).toHaveBeenCalledWith([component['viewAllAccountsTabs']], {});
    });

    it('should navigate to fixed penalty details when not read-only, accountType is Fixed Penalty and status is not Rejected (late branch)', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const routerSpy = vi.spyOn<any, any>(component['router'], 'navigate');

      // Ensure we do NOT hit the early return branch at the start of navigateBack
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      vi.spyOn<any, any>(component['finesMacStore'], 'getAccountType').mockReturnValue('Some Other Type' as any);

      // Drive execution into the later else-branch under !isReadOnly
      component.isReadOnly = false;
      component.accountType = FINES_ACCOUNT_TYPES['Fixed Penalty'];
      component.accountStatus = 'In Review'; // anything other than 'Rejected'

      component.navigateBack();

      expect(routerSpy).toHaveBeenCalledWith([component['finesMacRoutes'].children.fixedPenaltyDetails], {
        relativeTo: expect.any(Object),
      });
    });

    it('should navigate back to referrer when account type is fixed penalty and account type is "Rejected"', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const routerSpy = vi.spyOn<any, any>(component['router'], 'navigate');
      component.accountStatus = 'Rejected';
      component.accountType = FINES_ACCOUNT_TYPES['Fixed Penalty'];
      component.isReadOnly = false;
      component.navigateBack();

      expect(routerSpy).toHaveBeenCalledWith([component['getBackPath']()], {
        relativeTo: expect.any(Object),
      });
    });

    it('should navigate back to referrer when account type is fixed penalty, status is "Rejected", and fragment has value', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const routerSpy = vi.spyOn<any, any>(component['router'], 'navigate');
      finesDraftStore.setFragment('test-fragment');
      component.accountStatus = 'Rejected';
      component.accountType = FINES_ACCOUNT_TYPES['Fixed Penalty'];
      component.isReadOnly = false;
      component.navigateBack();

      expect(routerSpy).toHaveBeenCalledWith([component['getBackPath']()], {
        relativeTo: component['activatedRoute'].parent,
        fragment: 'test-fragment',
      });
    });

    it('should submit payload on submitForReview', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const submitPayloadSpy = vi.spyOn<any, any>(component, 'submitPayload');

      component.submitForReview();

      expect(submitPayloadSpy).toHaveBeenCalled();
    });

    it('should set deleteFromCheckAccount and navigate without an account ID', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const routerSpy = vi.spyOn<any, any>(component['router'], 'navigate');
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      vi.spyOn<any, any>(component['finesMacStore'], 'setDeleteFromCheckAccount');

      const mockEvent = {
        preventDefault: vi.fn().mockName('Event.preventDefault'),
      } as unknown as Event;

      component.accountId = 0;

      component.handleDeleteAccount(mockEvent);

      expect(component['finesMacStore'].setDeleteFromCheckAccount).toHaveBeenCalledWith(true);
      expect(routerSpy).toHaveBeenCalledWith([component['finesMacRoutes'].children.deleteAccountConfirmation], {
        relativeTo: component['activatedRoute'].parent,
      });
      expect(mockEvent.preventDefault).toHaveBeenCalled();
    });

    it('should call router.navigate with relative route when handleDeleteAccount is called and account id is > 0', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const routerSpy = vi.spyOn<any, any>(component['router'], 'navigate');
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      vi.spyOn<any, any>(component['finesMacStore'], 'setDeleteFromCheckAccount').mockImplementation(() => {});
      const route = component['finesMacRoutes'].children.deleteAccountConfirmation + `/${component.accountId}`;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const mockEvent: any = {
        preventDefault: vi.fn().mockName('Event.preventDefault'),
      };
      component.accountId = 1; // Set accountId to 1 to simulate the condition

      component.handleDeleteAccount(mockEvent);

      expect(routerSpy).toHaveBeenCalledWith([route], { relativeTo: component['activatedRoute'].parent });
      expect(mockEvent.preventDefault).toHaveBeenCalled();
      expect(component['finesMacStore'].setDeleteFromCheckAccount).toHaveBeenCalledWith(true);
    });

    it('should click delete account link and prevent default via the passed template event', () => {
      component.isReadOnly = false;
      finesDraftStore.setDraftAccountId(0);
      fixture.detectChanges();

      const link = fixture.nativeElement.querySelector('a.govuk-link.govuk-error-colour') as HTMLAnchorElement | null;
      expect(link).toBeTruthy();
      if (!link) throw new Error('Delete account link not found');

      expect(link.getAttribute('href')).toBe('');
      expect(link.getAttribute('tabindex')).toBeNull();

      const event = new MouseEvent('click', { bubbles: true, cancelable: true });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const handlerSpy = vi.spyOn<any, any>(component, 'handleDeleteAccount');

      link.dispatchEvent(event);

      expect(handlerSpy).toHaveBeenCalled();
      expect(handlerSpy.mock.calls[0][0]).toBe(event);
      expect(event.defaultPrevented).toBe(true);
    });

    it('should scroll to top and return null on handleRequestError', () => {
      const result = component['handleRequestError']();
      expect(mockUtilsService.scrollToTop).toHaveBeenCalled();
      expect(result).toBeNull();
    });

    it('should route to the account details page when change() is called from a fine account', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const routerSpy = vi.spyOn<any, any>(component['router'], 'navigate');
      component.accountType = FINES_ACCOUNT_TYPES['Fine'];

      component.change();

      expect(routerSpy).toHaveBeenCalledWith([component['finesMacRoutes'].children.accountDetails], {
        relativeTo: component['activatedRoute'].parent,
      });
    });

    it('should route to the passed path when change() is called from a fine account', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const routerSpy = vi.spyOn<any, any>(component['router'], 'navigate');
      const path = component['finesMacRoutes'].children.courtDetails;
      component.accountType = FINES_ACCOUNT_TYPES['Fine'];

      component.change(path);

      expect(routerSpy).toHaveBeenCalledWith([path], {
        relativeTo: component['activatedRoute'].parent,
      });
    });

    it.each(['courtDetails', 'personalDetails', 'companyDetails', 'offenceDetails', 'accountCommentsNotes'] as const)(
      'should route to the %s section of the fixed penalty details form when release-1a-1-2 is enabled',
      (routeKey) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const routerSpy = vi.spyOn<any, any>(component['router'], 'navigate');
        globalStore.setFeatureFlags({ [RELEASE_1A_1_2_FEATURE_FLAG]: true });
        component.accountType = FINES_ACCOUNT_TYPES['Fixed Penalty'];
        const fragment = component['finesMacRoutes'].children[routeKey];

        component.change(fragment);

        expect(routerSpy).toHaveBeenCalledWith([component['finesMacRoutes'].children.fixedPenaltyDetails], {
          relativeTo: expect.any(Object),
          fragment,
        });
      },
    );

    it.each(['courtDetails', 'personalDetails', 'companyDetails', 'offenceDetails', 'accountCommentsNotes'] as const)(
      'should route without a %s fragment when release-1a-1-2 is disabled',
      (routeKey) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const routerSpy = vi.spyOn<any, any>(component['router'], 'navigate');
        globalStore.setFeatureFlags({ [RELEASE_1A_1_2_FEATURE_FLAG]: false });
        component.accountType = FINES_ACCOUNT_TYPES['Fixed Penalty'];

        component.change(component['finesMacRoutes'].children[routeKey]);

        expect(routerSpy).toHaveBeenCalledWith([component['finesMacRoutes'].children.fixedPenaltyDetails], {
          relativeTo: component['activatedRoute'].parent,
        });
      },
    );

    it('should route without a fragment when release-1a-1-2 is missing', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const routerSpy = vi.spyOn<any, any>(component['router'], 'navigate');
      component.accountType = FINES_ACCOUNT_TYPES['Fixed Penalty'];

      component.change(component['finesMacRoutes'].children.offenceDetails);

      expect(routerSpy).toHaveBeenCalledWith([component['finesMacRoutes'].children.fixedPenaltyDetails], {
        relativeTo: component['activatedRoute'].parent,
      });
    });
  });

  describe('when snapshot has localJusticeAreas, courts, results, major creditors and reviewAccountFetchMap', () => {
    let component: FinesMacReviewAccountComponent;

    it('should test reviewAccountFetchedMappedPayload', () => {
      const snapshotData: IFetchMapFinesMacPayload = {
        finesMacState: structuredClone(FINES_MAC_STATE_MOCK),
        finesMacDraft: structuredClone(FINES_MAC_PAYLOAD_ADD_ACCOUNT),
        courts: OPAL_FINES_COURT_REF_DATA_MOCK,
        localJusticeAreas: OPAL_FINES_LOCAL_JUSTICE_AREA_REF_DATA_MOCK,
        majorCreditors: OPAL_FINES_MAJOR_CREDITOR_REF_DATA_MOCK,
        results: OPAL_FINES_RESULTS_REF_DATA_MOCK,
        prosecutors: OPAL_FINES_PROSECUTOR_REF_DATA_MOCK,
      };
      const setup = createTestModule({ reviewAccountFetchMap: snapshotData });
      component = setup.component;
      component['reviewAccountFetchedMappedPayload']();
      expect(component.isReadOnly).toBe(true);
    });

    it('should set correct flags when  reviewAccountFetchedMappedPayload is called for a fixed penalty account', () => {
      const finesMacState = structuredClone(FINES_MAC_STATE_MOCK);
      const finesMacDraft = structuredClone(FINES_MAC_PAYLOAD_ADD_ACCOUNT);
      finesMacState.accountDetails.formData.fm_create_account_account_type = FINES_ACCOUNT_TYPES['Fixed Penalty'];
      finesMacDraft.account_status = 'Rejected';
      const snapshotData: IFetchMapFinesMacPayload = {
        finesMacState,
        finesMacDraft,
        courts: OPAL_FINES_COURT_REF_DATA_MOCK,
        localJusticeAreas: OPAL_FINES_LOCAL_JUSTICE_AREA_REF_DATA_MOCK,
        majorCreditors: OPAL_FINES_MAJOR_CREDITOR_REF_DATA_MOCK,
        results: OPAL_FINES_RESULTS_REF_DATA_MOCK,
        prosecutors: OPAL_FINES_PROSECUTOR_REF_DATA_MOCK,
      };
      const setup = createTestModule({ reviewAccountFetchMap: snapshotData });
      component = setup.component;
      component['finesDraftStore'].setChecker(false);

      component['reviewAccountFetchedMappedPayload']();
      expect(component.isReadOnly).toBe(false);
    });

    it('should leave timelineData unset when the draft store has no timeline data', () => {
      const snapshotData: IFetchMapFinesMacPayload = {
        finesMacState: structuredClone(FINES_MAC_STATE_MOCK),
        finesMacDraft: {
          ...structuredClone(FINES_MAC_PAYLOAD_ADD_ACCOUNT),
          timeline_data: undefined as unknown as typeof FINES_MAC_PAYLOAD_ADD_ACCOUNT.timeline_data,
        },
        courts: OPAL_FINES_COURT_REF_DATA_MOCK,
        localJusticeAreas: OPAL_FINES_LOCAL_JUSTICE_AREA_REF_DATA_MOCK,
        majorCreditors: OPAL_FINES_MAJOR_CREDITOR_REF_DATA_MOCK,
        results: OPAL_FINES_RESULTS_REF_DATA_MOCK,
        prosecutors: OPAL_FINES_PROSECUTOR_REF_DATA_MOCK,
      };
      const setup = createTestModule({ reviewAccountFetchMap: snapshotData });
      component = setup.component;

      component['reviewAccountFetchedMappedPayload']();

      expect(component.showTimeline).toBe(true);
      expect(component.timelineData).toBeUndefined();
    });
  });

  describe('when ActivatedRoute.snapshot is nullish', () => {
    let component: FinesMacReviewAccountComponent;

    beforeEach(() => {
      const setup = createTestModule();
      component = setup.component;

      // force snapshot to be undefined
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      component['activatedRoute'].snapshot = undefined as any;
    });

    it('should return early if snapshot is falsy', () => {
      const result = component['reviewAccountFetchedMappedPayload']();
      expect(result).toBeUndefined(); // no side effects
    });
  });
});

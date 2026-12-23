import { Component, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter, RedirectCommand, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { OPAL_FINES_RESULT_REF_DATA_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-result-ref-data.mock';
import { OPAL_FINES_ACCOUNT_DEFENDANT_ACCOUNT_PARTY_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-account-defendant-account-party.mock';
import { of, Subject, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK } from '../../../fines-acc-defendant-details/mocks/fines-acc-defendant-details-header.mock';
import {
  enforcementActionDeniedResultResolver,
  enforcementActionResultResolver,
} from './enforcement-action-result.resolver';

@Component({ template: '' })
class EnforcementTestPage {
  readonly data = inject(ActivatedRoute).snapshot.data;
}

describe('enforcementActionResultResolver', () => {
  const accountPath = '/fines/account/defendant/77';
  const addPath = `${accountPath}/enforcement/action/add`;
  const resultPath = `${addPath}?resultId=REM`;
  const heading = FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK;
  const result = { ...OPAL_FINES_RESULT_REF_DATA_MOCK, active: true };
  const party = OPAL_FINES_ACCOUNT_DEFENDANT_ACCOUNT_PARTY_MOCK;
  const preferences = party.defendant_account_party.language_preferences!;
  const welsh = preferences.document_language_preference;
  const english = { language_code: 'EN', language_display_name: 'English only' };

  const api = {
    getDefendantAccountHeadingData: vi.fn(),
    getDefendantAccountParty: vi.fn(),
    getResult: vi.fn(),
  };

  beforeEach(() => {
    vi.resetAllMocks();
    api.getDefendantAccountHeadingData.mockReturnValue(of(heading));
    api.getDefendantAccountParty.mockReturnValue(of(party));
    api.getResult.mockReturnValue(of(result));

    TestBed.configureTestingModule({
      providers: [
        { provide: OpalFines, useValue: api },
        provideRouter([
          {
            path: '',
            component: EnforcementTestPage,
          },
          {
            path: 'fines/account/defendant/:accountId',
            children: [
              {
                path: '',
                children: [
                  {
                    path: 'enforcement/action/add',
                    component: EnforcementTestPage,
                    resolve: { enforcementActionAdd: enforcementActionResultResolver },
                  },
                  {
                    path: 'enforcement/action/denied/employment-data',
                    component: EnforcementTestPage,
                    resolve: { enforcementActionResult: enforcementActionDeniedResultResolver },
                  },
                ],
              },
              { path: 'details', component: EnforcementTestPage },
            ],
          },
        ]),
      ],
    });
  });

  it.each([
    { document: welsh, hearing: english, expected: true },
    { document: welsh, hearing: null, expected: true },
    { document: english, hearing: welsh, expected: false },
    { document: null, hearing: welsh, expected: false },
    { document: undefined, hearing: welsh, expected: false },
    { document: {}, hearing: welsh, expected: false },
  ])(
    'requests Welsh=$expected for document preference $document and hearing preference $hearing',
    async ({ document, hearing, expected }) => {
      api.getDefendantAccountParty.mockReturnValue(
        of({
          defendant_account_party: {
            ...party.defendant_account_party,
            language_preferences: { document_language_preference: document, hearing_language_preference: hearing },
          },
        }),
      );

      const harness = await RouterTestingHarness.create();
      const page = await harness.navigateByUrl(resultPath, EnforcementTestPage);

      expect(api.getDefendantAccountHeadingData).toHaveBeenCalledWith(77, { handleErrorsLocally: true });
      expect(api.getDefendantAccountParty).toHaveBeenCalledWith(77, heading.defendant_account_party_id, {
        handleErrorsLocally: true,
        refresh: true,
      });
      expect(api.getResult).toHaveBeenCalledWith('REM', true, { includeWelsh: expected, handleErrorsLocally: true });
      expect(page.data['enforcementActionAdd']).toEqual({ heading, result });
    },
  );

  it('waits for the party response before requesting the result', async () => {
    const partyResponse = new Subject<typeof party>();
    api.getDefendantAccountParty.mockReturnValue(partyResponse);
    const harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl(resultPath, EnforcementTestPage);

    await vi.waitFor(() => expect(api.getDefendantAccountParty).toHaveBeenCalled());
    expect(api.getResult).not.toHaveBeenCalled();
    partyResponse.next(party);
    await navigation;

    expect(api.getResult).toHaveBeenCalledWith('REM', true, { includeWelsh: true, handleErrorsLocally: true });
  });

  it.each([null, undefined])(
    'uses default definitions when language preferences are %s',
    async (languagePreferences) => {
      api.getDefendantAccountParty.mockReturnValue(
        of({
          defendant_account_party: { ...party.defendant_account_party, language_preferences: languagePreferences },
        }),
      );
      const harness = await RouterTestingHarness.create();
      await harness.navigateByUrl(resultPath, EnforcementTestPage);

      expect(api.getResult).toHaveBeenCalledWith('REM', true, { includeWelsh: false, handleErrorsLocally: true });
    },
  );

  it.each(['getDefendantAccountHeadingData', 'getDefendantAccountParty', 'getResult'] as const)(
    'redirects to the current Enforcement tab if %s fails',
    async (request) => {
      api[request].mockReturnValue(throwError(() => new Error('API failure')));
      const harness = await RouterTestingHarness.create();
      await harness.navigateByUrl(resultPath);

      expect(TestBed.inject(Router).url).toBe(`${accountPath}/details#enforcement`);
      if (request !== 'getResult') expect(api.getResult).not.toHaveBeenCalled();
    },
  );

  it('redirects without a result lookup when the party identifier is missing', async () => {
    api.getDefendantAccountHeadingData.mockReturnValue(of({ ...heading, defendant_account_party_id: null }));
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(resultPath);

    expect(TestBed.inject(Router).url).toBe(`${accountPath}/details#enforcement`);
    expect(api.getDefendantAccountParty).not.toHaveBeenCalled();
    expect(api.getResult).not.toHaveBeenCalled();
  });

  it('redirects without a result lookup when the party is missing from the response', async () => {
    api.getDefendantAccountParty.mockReturnValue(of({ defendant_account_party: null }));
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(resultPath);

    expect(TestBed.inject(Router).url).toBe(`${accountPath}/details#enforcement`);
    expect(api.getResult).not.toHaveBeenCalled();
  });

  it('builds an Enforcement redirect from the root when the snapshot has no parent', () => {
    const router = TestBed.inject(Router);
    const redirect = TestBed.runInInjectionContext(() =>
      enforcementActionDeniedResultResolver(router.routerState.snapshot.root, router.routerState.snapshot),
    );

    expect(redirect).toBeInstanceOf(RedirectCommand);
    expect(router.serializeUrl((redirect as RedirectCommand).redirectTo)).toBe('/details#enforcement');
  });

  it('redirects if a result ID is missing', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(addPath);

    expect(TestBed.inject(Router).url).toBe(`${accountPath}/details#enforcement`);
    expect(api.getDefendantAccountHeadingData).not.toHaveBeenCalled();
    expect(api.getResult).not.toHaveBeenCalled();
  });

  it('redirects when the result is inactive', async () => {
    api.getResult.mockReturnValue(of({ ...result, active: false }));
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(resultPath);

    expect(TestBed.inject(Router).url).toBe(`${accountPath}/details#enforcement`);
  });

  it('redirects a malformed account URL before any lookup', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/fines/account/defendant/invalid/enforcement/action/add?resultId=REM');

    expect(TestBed.inject(Router).url).toBe('/');
    expect(api.getDefendantAccountHeadingData).not.toHaveBeenCalled();
    expect(api.getResult).not.toHaveBeenCalled();
  });

  it.each([
    { query: '', resultResponse: of(result) },
    { query: '?resultId=REM', resultResponse: of({ ...result, active: false }) },
    { query: '?resultId=REM', resultResponse: throwError(() => new Error('API failure')) },
  ])(
    'returns to Enforcement when the denied-route result is unavailable ($query)',
    async ({ query, resultResponse }) => {
      api.getResult.mockReturnValue(resultResponse);
      const harness = await RouterTestingHarness.create();
      await harness.navigateByUrl(`${accountPath}/enforcement/action/denied/employment-data${query}`);

      expect(TestBed.inject(Router).url).toBe(`${accountPath}/details#enforcement`);
      expect(api.getDefendantAccountParty).not.toHaveBeenCalled();
    },
  );

  it('uses a result-only lookup for the employment-data denied route', async () => {
    const harness = await RouterTestingHarness.create();
    const page = await harness.navigateByUrl(
      `${accountPath}/enforcement/action/denied/employment-data?resultId=REM`,
      EnforcementTestPage,
    );

    expect(api.getDefendantAccountParty).not.toHaveBeenCalled();
    expect(api.getResult).toHaveBeenCalledWith('REM', true);
    expect(page.data['enforcementActionResult']).toEqual(result);
  });
});

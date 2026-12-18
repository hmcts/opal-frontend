import { HttpClient, HttpErrorResponse, HttpHeaders, HttpResponse, provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter, Router } from '@angular/router';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { of, Subject, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RELEASE_1C_WRITE_OFF_FEATURE_FLAG } from '../../../constants/release-feature-flags.constant';
import { FINES_ACCOUNT_STATE } from '../../constants/fines-acc-state.constant';
import { FinesAccountStore } from '../../stores/fines-acc.store';
import { FINES_ACC_WRITE_OFF_ENTRY_MOCK } from '../mocks/fines-acc-write-off-entry.mock';
import { FinesAccWriteOffAmountComponent } from './fines-acc-write-off-amount.component';

describe('FinesAccWriteOffAmountComponent', () => {
  const accountId = 77;
  const heading = FINES_ACC_WRITE_OFF_ENTRY_MOCK.accountHeading;
  const formData = {
    facc_write_off_reason: 'ADMIN',
    facc_write_off_category: 'JCAM-A',
    facc_write_off_details: 'Test details',
  } as const;
  const codes = [{ category: 'ADMIN', write_off_code_id: 'JCAM-A', reason_description: 'Admin reason' }];

  const api = {
    writeOffImpositions: vi.fn(),
    getDefendantAccountHeadingData: vi.fn(),
    getDefendantAccountImpositionsTabData: vi.fn(),
    clearCache: vi.fn(),
    clearAccountDetailsCache: vi.fn(),
  };

  function create() {
    const fixture = TestBed.createComponent(FinesAccWriteOffAmountComponent);
    fixture.detectChanges();
    return fixture.componentInstance;
  }

  function success() {
    return new HttpResponse<null>({ status: 204, headers: new HttpHeaders({ ETag: '"8"' }) });
  }

  beforeEach(() => {
    vi.resetAllMocks();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideRouter([]),
        { provide: OpalFines, useValue: api },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              data: {
                writeOffAmount: { accountId, type: 'full', heading, version: '"7"', rows: [] },
                writeOffCodes: of(codes),
              },
            },
          },
        },
      ],
    }).overrideComponent(FinesAccWriteOffAmountComponent, { set: { template: '' } });

    const store = TestBed.inject(FinesAccountStore);
    store.setAccountState({ ...FINES_ACCOUNT_STATE, account_id: accountId, base_version: '"7"' });
    store.setWriteOffType('full');
    const global = TestBed.inject(GlobalStore);
    global.setUserState(FINES_ACC_WRITE_OFF_ENTRY_MOCK.userState);
    global.setFeatureFlags({ [RELEASE_1C_WRITE_OFF_FEATURE_FLAG]: true });
    vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
  });

  it('submits once and clears state after a confirmed 204', () => {
    const response = new Subject<HttpResponse<null>>();
    api.writeOffImpositions.mockReturnValue(response);
    const page = create();
    page['submit'](formData);
    page['submit'](formData);
    expect(api.writeOffImpositions).toHaveBeenCalledExactlyOnceWith(
      77,
      '"7"',
      {
        action_type: 'full',
        category: 'ADMIN',
        write_off_code_id: 'JCAM-A',
        write_off_details: 'Test details',
      },
      TestBed.inject(HttpClient),
    );
    response.next(success());
    expect(TestBed.inject(FinesAccountStore).writeOffType()).toBeNull();
    expect(TestBed.inject(FinesAccountStore).base_version()).toBe('"8"');
    expect(TestBed.inject(Router).navigateByUrl).toHaveBeenCalledOnce();
    expect(api.clearAccountDetailsCache).toHaveBeenCalledOnce();
  });

  it('keeps submit locked when a committed return navigation fails', async () => {
    vi.mocked(TestBed.inject(Router).navigateByUrl).mockResolvedValue(false);
    api.writeOffImpositions.mockReturnValue(of(success()));
    const page = create();
    page['submit'](formData);
    await Promise.resolve();
    page['submit'](formData);
    expect(page['phase']()).toBe('committed');
    expect(api.writeOffImpositions).toHaveBeenCalledOnce();
  });

  it('keeps the attempt on the form after generic 422', () => {
    const response = new Subject();
    api.writeOffImpositions.mockReturnValue(response);
    const page = create();
    page['submit'](formData);
    response.error(new HttpErrorResponse({ status: 422 }));
    expect(page['phase']()).toBe('ready');
    expect(page['notice']()).toContain('could not be applied');
    expect(TestBed.inject(FinesAccountStore).writeOffType()).toBe('full');
  });

  it.each([null, '"6"', '"7"'])('reconciles a 204 with unusable version %s', (version) => {
    const headers = version ? new HttpHeaders({ ETag: version }) : new HttpHeaders();
    api.writeOffImpositions.mockReturnValue(of(new HttpResponse({ status: 204, headers })));
    api.getDefendantAccountHeadingData.mockReturnValue(of({ ...heading, version: '"8"' }));
    api.getDefendantAccountImpositionsTabData.mockReturnValue(of({ impositions: [], version: '"8"' }));
    const page = create();

    page['submit'](formData);

    expect(page['phase']()).toBe('blocked');
    expect(TestBed.inject(FinesAccountStore).base_version()).toBe('"7"');
    expect(TestBed.inject(FinesAccountStore).writeOffType()).toBe('full');
    expect(TestBed.inject(Router).navigateByUrl).not.toHaveBeenCalled();
  });

  it.each([
    { failure: 'the fresh ETags do not match', read: of({ impositions: [], version: '"9"' }) },
    { failure: 'the Impositions read fails', read: throwError(() => new HttpErrorResponse({ status: 503 })) },
  ])('clears the cache and retries only the reads when $failure', ({ read }) => {
    const write = new Subject();
    api.writeOffImpositions.mockReturnValue(write);
    api.getDefendantAccountHeadingData.mockReturnValue(of({ ...heading, version: '"8"' }));
    api.getDefendantAccountImpositionsTabData
      .mockReturnValueOnce(read)
      .mockReturnValueOnce(of({ impositions: [], version: '"8"' }));
    const page = create();
    page['submit'](formData);
    write.error(new HttpErrorResponse({ status: 409 }));
    expect(page['phase']()).toBe('refreshFailed');
    expect(api.clearCache.mock.calls).toEqual([
      ['defendantAccountImpositionsCache$'],
      ['defendantAccountImpositionsCache$'],
    ]);

    page['retryRefresh']();

    expect(page['phase']()).toBe('review');
    expect(TestBed.inject(FinesAccountStore).base_version()).toBe('"8"');
    expect(api.clearCache).toHaveBeenCalledTimes(3);
    expect(api.getDefendantAccountImpositionsTabData).toHaveBeenCalledTimes(2);
    expect(api.getDefendantAccountHeadingData).toHaveBeenCalledTimes(2);
    expect(api.writeOffImpositions).toHaveBeenCalledOnce();
  });

  it('closes submission when the refreshed account is no longer eligible', () => {
    const write = new Subject();
    api.writeOffImpositions.mockReturnValue(write);
    api.getDefendantAccountHeadingData.mockReturnValue(of({ ...heading, allow_writeoffs: false, version: '"8"' }));
    api.getDefendantAccountImpositionsTabData.mockReturnValue(of({ impositions: [], version: '"8"' }));
    const page = create();
    page['submit'](formData);
    write.error(new HttpErrorResponse({ status: 409 }));
    expect(page['phase']()).toBe('blocked');
    expect(TestBed.inject(FinesAccountStore).base_version()).toBe('"7"');
    page['submit'](formData);
    expect(api.writeOffImpositions).toHaveBeenCalledOnce();
  });

  it('clears the selection after Cancel returns without posting', async () => {
    const page = create();
    await page['cancel']();
    expect(TestBed.inject(FinesAccountStore).writeOffType()).toBeNull();
    expect(TestBed.inject(Router).navigateByUrl).toHaveBeenCalledOnce();
    expect(api.writeOffImpositions).not.toHaveBeenCalled();
  });

  it.each([409, 408])('reconciles HTTP %s without automatically resubmitting', (status) => {
    const response = new Subject();
    api.writeOffImpositions.mockReturnValue(response);
    api.getDefendantAccountHeadingData.mockReturnValue(of({ ...heading, version: '"8"' }));
    api.getDefendantAccountImpositionsTabData.mockReturnValue(of({ impositions: [], version: '"8"' }));
    const page = create();
    page['submit'](formData);
    response.error(new HttpErrorResponse({ status }));
    expect(api.getDefendantAccountHeadingData).toHaveBeenCalledOnce();
    expect(api.getDefendantAccountImpositionsTabData).toHaveBeenCalledWith(77, TestBed.inject(HttpClient));
    expect(api.clearCache).toHaveBeenCalledExactlyOnceWith('defendantAccountImpositionsCache$');
    expect(api.clearCache.mock.invocationCallOrder[0]).toBeLessThan(
      api.getDefendantAccountImpositionsTabData.mock.invocationCallOrder[0],
    );
    expect(api.writeOffImpositions).toHaveBeenCalledOnce();
    expect(page['phase']()).toBe(status === 409 ? 'review' : 'blocked');
    page['confirmLatestBalances']();
    expect(api.writeOffImpositions).toHaveBeenCalledOnce();
    page['submit'](formData);
    if (status === 409) {
      expect(api.writeOffImpositions).toHaveBeenLastCalledWith(
        77,
        '"8"',
        expect.any(Object),
        TestBed.inject(HttpClient),
      );
    } else {
      expect(api.writeOffImpositions).toHaveBeenCalledOnce();
    }
  });

  it('ignores a late write response after the active account changes', () => {
    const response = new Subject<HttpResponse<null>>();
    api.writeOffImpositions.mockReturnValue(response);
    const page = create();
    page['submit'](formData);
    const store = TestBed.inject(FinesAccountStore);
    store.setAccountState({ ...FINES_ACCOUNT_STATE, account_id: 82 });
    store.setWriteOffType('partial');
    response.next(success());
    expect(store.writeOffType()).toBe('partial');
    expect(TestBed.inject(Router).navigateByUrl).not.toHaveBeenCalled();
  });
});

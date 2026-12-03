import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationInitStatus, TransferState } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ROUTER_CONFIGURATION, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppInitializerService } from '@hmcts/opal-frontend-common/services/app-initializer-service';
import { AppInsightsService } from '@hmcts/opal-frontend-common/services/app-insights-service';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { FINES_PERMISSIONS } from './constants/fines-permissions.constant';
import { RELEASE_1C_WRITE_OFF_FEATURE_FLAG } from './flows/fines/constants/release-feature-flags.constant';
import { FinesAccWriteOffEntryService } from './flows/fines/fines-acc/fines-acc-write-off/fines-acc-write-off-entry.service';
import { MOCK_FINES_ACCOUNT_STATE } from './flows/fines/fines-acc/mocks/fines-acc-state.mock';
import { FinesAccountStore } from './flows/fines/fines-acc/stores/fines-acc.store';
import { OPAL_FINES_PATHS } from './flows/fines/services/opal-fines-service/constants/opal-fines-paths.constant';
import { OpalFines } from './flows/fines/services/opal-fines-service/opal-fines.service';
import { appConfig } from './app.config';

type ProviderRecord = {
  provide?: {
    toString?: () => string;
  };
  useFactory?: () => unknown;
  ɵproviders?: unknown;
};

const findProvider = (value: unknown, matcher: (provider: ProviderRecord) => boolean): ProviderRecord | null => {
  if (Array.isArray(value)) {
    for (const item of value) {
      const match = findProvider(item, matcher);
      if (match) {
        return match;
      }
    }
    return null;
  }

  if (!value || typeof value !== 'object') {
    return null;
  }

  const provider = value as ProviderRecord;
  if (matcher(provider)) {
    return provider;
  }

  if ('ɵproviders' in provider) {
    return findProvider(provider.ɵproviders, matcher);
  }

  return null;
};

describe('appConfig', () => {
  const initializeApp = vi.fn<() => Promise<void>>();
  const hasServerTransferState = vi.spyOn(TransferState.prototype, 'hasKey');
  const logException = vi.fn();
  const accountId = 123;
  const headerUrl = `${OPAL_FINES_PATHS.defendantAccounts}/${accountId}/header-summary`;

  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    initializeApp.mockReset();
    logException.mockReset();
    hasServerTransferState.mockReset();
    hasServerTransferState.mockReturnValue(true);

    TestBed.configureTestingModule({
      providers: [
        ...appConfig.providers,
        provideHttpClientTesting(),
        { provide: AppInsightsService, useValue: { logException } },
        {
          provide: AppInitializerService,
          useValue: { initializeApp },
        },
      ],
    });
  });

  it('should configure router scrolling to reset new navigations to the top', () => {
    const routerScrollerProvider = findProvider(appConfig.providers, (provider) => {
      const providerLabel = provider.provide?.toString?.() ?? '';
      return providerLabel.includes('Router Scroller');
    });

    if (!routerScrollerProvider?.useFactory) {
      throw new Error('Expected appConfig to include the Router Scroller provider.');
    }

    const routerScroller = TestBed.runInInjectionContext(
      () =>
        routerScrollerProvider.useFactory?.() as {
          options: {
            anchorScrolling: string;
            scrollPositionRestoration: string;
          };
        },
    );

    expect(routerScroller.options).toMatchObject({
      anchorScrolling: 'enabled',
      scrollPositionRestoration: 'top',
    });
  });

  it('should preserve the router config used by the app shell', () => {
    const routerConfiguration = TestBed.inject(ROUTER_CONFIGURATION);

    expect(routerConfiguration).toMatchObject({
      canceledNavigationResolution: 'computed',
    });
  });

  it('waits for shared application initialization to complete before bootstrap finishes', async () => {
    let resolveInitialization!: () => void;
    const initializationPromise = new Promise<void>((resolve) => {
      resolveInitialization = resolve;
    });
    initializeApp.mockReturnValue(initializationPromise);

    const applicationInitStatus = TestBed.inject(ApplicationInitStatus);

    expect(initializeApp).toHaveBeenCalledOnce();
    expect(applicationInitStatus.done).toBe(false);

    resolveInitialization();
    await applicationInitStatus.donePromise;

    expect(applicationInitStatus.done).toBe(true);
  });

  it('skips shared application initialization without server transfer state', async () => {
    hasServerTransferState.mockReturnValue(false);

    const applicationInitStatus = TestBed.inject(ApplicationInitStatus);

    await applicationInitStatus.donePromise;

    expect(initializeApp).not.toHaveBeenCalled();
  });

  it.each([
    { status: 403, statusText: 'Forbidden', retriable: false, reads: 1 },
    { status: 503, statusText: 'Service unavailable', retriable: true, reads: 2 },
  ])(
    'closes Write Off entry silently after a $status heading failure',
    async ({ status, statusText, retriable, reads }) => {
      const router = TestBed.inject(Router);
      const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
      const store = TestBed.inject(GlobalStore);
      const setBannerError = vi.spyOn(store, 'setBannerError');
      store.setFeatureFlags({ [RELEASE_1C_WRITE_OFF_FEATURE_FLAG]: true });
      TestBed.inject(FinesAccountStore).setAccountState({ ...MOCK_FINES_ACCOUNT_STATE, account_id: accountId });
      const decision = firstValueFrom(
        TestBed.inject(FinesAccWriteOffEntryService).getDecisionForRoute(
          accountId,
          FINES_PERMISSIONS['search-and-view-accounts'],
        ),
      );
      const http = TestBed.inject(HttpTestingController);

      for (let read = 0; read < reads; read++) {
        http.expectOne(headerUrl).flush({ status, retriable }, { status, statusText });
      }

      expect(await decision).toBe('unavailable');
      expect(navigate).not.toHaveBeenCalled();
      expect(setBannerError).not.toHaveBeenCalled();
      expect(logException).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ status }));
      http.verify();
    },
  );

  it('keeps the global error redirect for the ordinary Account Details heading read', () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const error = vi.fn();
    TestBed.inject(OpalFines).getDefendantAccountHeadingData(accountId).subscribe({ error });
    const http = TestBed.inject(HttpTestingController);

    http.expectOne(headerUrl).flush({ status: 403, retriable: false }, { status: 403, statusText: 'Forbidden' });

    expect(navigate).toHaveBeenCalledExactlyOnceWith(['/error/permission-denied']);
    expect(logException).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ status: 403 }));
    expect(error).toHaveBeenCalledOnce();
    http.verify();
  });
});

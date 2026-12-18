import {
  provideHttpClient,
  withFetch,
  withInterceptors,
  withInterceptorsFromDi,
  withXsrfConfiguration,
} from '@angular/common/http';
import { contentDigestInterceptor } from '@hmcts/opal-frontend-common/interceptors/content-digest';
import { httpErrorInterceptor } from '@hmcts/opal-frontend-common/interceptors/http-error';
import { httpRetryInterceptor } from '@hmcts/opal-frontend-common/interceptors/http-retry';
import { routing as commonPageRouting } from '@hmcts/opal-frontend-common/pages';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { FINES_ROUTING_PATHS } from '@routing/fines/constants/fines-routing-paths.constant';
import { OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-account-defendant-details-impositions.mock';
import { RELEASE_1C_WRITE_OFF_FEATURE_FLAG } from 'src/app/flows/fines/constants/release-feature-flags.constant';
import { FINES_ACC_DEFENDANT_ROUTING_PATHS } from 'src/app/flows/fines/fines-acc/routing/constants/fines-acc-defendant-routing-paths.constant';
import { FINES_ACC_ROUTING_PATHS } from 'src/app/flows/fines/fines-acc/routing/constants/fines-acc-routing-paths.constant';
import { routing } from 'src/app/flows/fines/fines-acc/routing/fines-acc.routes';
import { interceptUserState } from '../../../../CommonIntercepts/auth/AuthIntercepts';
import {
  interceptAtAGlance,
  interceptDefendantHeader,
  interceptImpositions,
} from '../intercept/defendantAccountIntercepts';
import { OPAL_FINES_ACCOUNT_DEFENDANT_AT_A_GLANCE_MOCK } from '../mocks/defendant_details_at_glance_mock';
import {
  buildWriteOffUserState,
  type TWriteOffGrant,
  WRITE_OFF_ACCOUNT_HEADER_MOCK,
} from '../mocks/write-off-entry.mock';
import { setupAccountEnquiryComponent } from './SetupComponent';

export interface IWriteOffEntryOptions {
  grant?: TWriteOffGrant;
  releaseEnabled?: boolean;
  heading?: Partial<Parameters<typeof interceptDefendantHeader>[1]>;
  impositionsETag?: string;
  useAppErrorHandling?: boolean;
  withApplicationPath?: boolean;
}

export const WRITE_OFF_ACCOUNT_PATH_PREFIX = `/${FINES_ROUTING_PATHS.root}/${FINES_ACC_ROUTING_PATHS.root}`;

const ACCOUNT_ETAG = '"write-off-account-v1"';

const appErrorHandling = {
  routerConfig: [...commonPageRouting, ...routing],
  httpClientProvider: provideHttpClient(
    withFetch(),
    withInterceptors([httpErrorInterceptor, contentDigestInterceptor, httpRetryInterceptor]),
    withInterceptorsFromDi(),
    withXsrfConfiguration({ headerName: 'X-XSRF-TOKEN', cookieName: 'XSRF-TOKEN' }),
  ),
};

export function setupWriteOffEntry({
  grant = 'owning',
  releaseEnabled = true,
  heading,
  impositionsETag = ACCOUNT_ETAG,
  useAppErrorHandling = false,
  withApplicationPath = false,
}: IWriteOffEntryOptions = {}): void {
  const accountHeader = { ...structuredClone(WRITE_OFF_ACCOUNT_HEADER_MOCK), ...heading };
  const accountId = accountHeader.defendant_account_id;

  interceptUserState(buildWriteOffUserState(grant));
  interceptDefendantHeader(accountId, accountHeader, ACCOUNT_ETAG);
  interceptImpositions(accountId, OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK, impositionsETag);
  interceptAtAGlance(Number(accountId), OPAL_FINES_ACCOUNT_DEFENDANT_AT_A_GLANCE_MOCK, ACCOUNT_ETAG);
  setupAccountEnquiryComponent({
    accountId,
    fragments: 'impositions',
    ...(useAppErrorHandling ? appErrorHandling : {}),
    ...(withApplicationPath
      ? {
          routerConfig: [{ path: WRITE_OFF_ACCOUNT_PATH_PREFIX.slice(1), children: routing }],
          targetPath: `${WRITE_OFF_ACCOUNT_PATH_PREFIX}/${FINES_ACC_DEFENDANT_ROUTING_PATHS.root}/${accountId}/${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.details}#impositions`,
        }
      : {}),
    globalStoreFactory: () => {
      const store = new GlobalStore();
      store.setFeatureFlags({ [RELEASE_1C_WRITE_OFF_FEATURE_FLAG]: releaseEnabled });
      return store;
    },
  });
}

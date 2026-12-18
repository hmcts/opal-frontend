import { inject } from '@angular/core';
import { RedirectCommand, ResolveFn, Router } from '@angular/router';
import { FINES_PERMISSIONS } from '@constants/fines-permissions.constant';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { map } from 'rxjs';
import { RELEASE_1C_WRITE_OFF_FEATURE_FLAG } from '../../../constants/release-feature-flags.constant';
import { getWriteOffEntryDecision } from '../../fines-acc-write-off/fines-acc-write-off-entry-decision.utils';
import { getWriteOffImpositionsUrl } from '../../fines-acc-write-off/fines-acc-write-off-navigation';
import { FinesAccountStore } from '../../stores/fines-acc.store';

/** Rechecks the current account after the account context and release guards have passed. */
export const finesAccWriteOffEligibilityResolver =
  (expectedDecision: 'allowed' | 'denied'): ResolveFn<true> =>
  (route) => {
    const accountId = Number(route.paramMap.get('accountId'));
    const accountStore = inject(FinesAccountStore);
    const globalStore = inject(GlobalStore);
    const router = inject(Router);
    const returnToImpositions = () => new RedirectCommand(getWriteOffImpositionsUrl(router, accountId));

    return inject(OpalFines)
      .getDefendantAccountHeadingData(accountId)
      .pipe(
        map((heading): true | RedirectCommand => {
          if (heading.defendant_account_id !== String(accountId) || accountStore.account_id() !== accountId) {
            return returnToImpositions();
          }
          if (heading.version === null) {
            return returnToImpositions();
          }

          accountStore.compareVersion(heading.version);
          if (accountStore.hasVersionMismatch()) return returnToImpositions();

          const flags = globalStore.featureFlags() as Record<string, unknown>;
          const decision = getWriteOffEntryDecision({
            heading,
            permissionId: FINES_PERMISSIONS['write-off'],
            releaseEnabled: flags[RELEASE_1C_WRITE_OFF_FEATURE_FLAG] === true,
            businessUnits: globalStore.userState()?.business_unit_users,
          });
          return decision === expectedDecision ? true : returnToImpositions();
        }),
      );
  };

import { inject } from '@angular/core';
import { RedirectCommand, ResolveFn, Router } from '@angular/router';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { catchError, defaultIfEmpty, map, of, switchMap } from 'rxjs';
import { FINES_ACCOUNT_TYPES } from '../../../constants/fines-account-types.constant';
import { IFinesFpuTicket } from '../../interfaces/fines-fpu-ticket.interface';
import { FINES_FPU_TAB_FRAGMENTS } from '../../constants/fines-fpu-tab-fragments.constant';
import { buildFinesFpuUploadErrorParams } from '../../services/utils/fines-fpu-payload-build-upload-error-params.utils';
import { isFinesFpuPublishingFailure } from '../../utils/fines-fpu-publishing-failure.utils';
import { FINES_FPU_UPLOADS_PATH } from '../constants/fines-fpu-uploads-path.constant';

/**
 * Loads a failed fixed penalty in a business unit where the user can publish. When the detail response
 * omits the source, membership in the VPFPO Upload errors list establishes eligibility.
 *
 * @param route - The ticket details route containing the draftAccountId query parameter.
 * @returns The ticket and its ETag, or null after an HTTP failure. Invalid or ineligible selections
 * redirect to Upload errors. A missing ETag redirects to the standard error page.
 */
export const finesFpuTicketResolver: ResolveFn<IFinesFpuTicket | null> = (route) => {
  const opalFines = inject(OpalFines);
  const globalStore = inject(GlobalStore);
  const router = inject(Router);
  const rawId = route.queryParamMap.get('draftAccountId') ?? '';
  const id = Number(rawId);
  const uploadErrors = new RedirectCommand(
    router.createUrlTree([FINES_FPU_UPLOADS_PATH], { fragment: FINES_FPU_TAB_FRAGMENTS.uploadErrors }),
  );
  if (!/^\d+$/u.test(rawId) || !Number.isSafeInteger(id) || id < 1) {
    return uploadErrors;
  }

  return opalFines.getDraftAccountById(id).pipe(
    switchMap((draft) => {
      const filters = buildFinesFpuUploadErrorParams(globalStore.userState());
      if (
        draft.draft_account_id !== id ||
        draft.account_type !== FINES_ACCOUNT_TYPES['Fixed Penalty'] ||
        (draft.source && draft.source !== 'VPFPO') ||
        !isFinesFpuPublishingFailure(draft.account_status) ||
        !filters.businessUnitIds?.includes(draft.business_unit_id ?? -1)
      ) {
        return of(uploadErrors);
      }

      if (!draft.version?.trim()) {
        return of(new RedirectCommand(router.parseUrl('/error/internal-server')));
      }
      const ticket = { ...draft, draft_account_id: id, version: draft.version };
      if (draft.source === 'VPFPO') {
        return of(ticket);
      }
      // GET by ID can omit the source. Reuse the tab's VPFPO-filtered list (also covers direct links).
      return opalFines
        .getDraftAccounts(filters)
        .pipe(
          map(({ summaries }) =>
            summaries.some((summary) => summary.draft_account_id === id) ? ticket : uploadErrors,
          ),
        );
    }),
    // The HTTP interceptor displays the API error. Keep the Back link available for a retriable failure.
    catchError(() => of(null)),
    defaultIfEmpty(null),
  );
};

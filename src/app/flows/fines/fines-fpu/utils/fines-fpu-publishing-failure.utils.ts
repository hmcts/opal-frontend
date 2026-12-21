import { OPAL_FINES_DRAFT_ACCOUNT_STATUSES } from '@services/fines/opal-fines-service/constants/opal-fines-draft-account-statues.constant';

/** Accepts both the display label and the API enum value recorded for a publishing failure. */
export function isFinesFpuPublishingFailure(status?: string | null): boolean {
  return status === OPAL_FINES_DRAFT_ACCOUNT_STATUSES.publishFailed || status === 'PUBLISHING_FAILED';
}

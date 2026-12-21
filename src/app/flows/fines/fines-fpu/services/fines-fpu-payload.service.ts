import { Injectable } from '@angular/core';
import { IOpalUserState } from '@hmcts/opal-frontend-common/services/opal-user-service/interfaces';
import { IOpalFinesDraftAccountParams } from '@services/fines/opal-fines-service/interfaces/opal-fines-draft-account-params.interface';
import { IOpalFinesDraftAccountsResponse } from '@services/fines/opal-fines-service/interfaces/opal-fines-draft-account-data.interface';
import { IFinesFpuBusinessUnit } from '../interfaces/fines-fpu-business-unit.interface';
import { IFinesFpuPublishedAccount } from '../interfaces/fines-fpu-published-account.interface';
import { IFinesFpuPublishedDraftAccount } from '../interfaces/fines-fpu-published-draft-account.interface';
import { buildFinesFpuDraftAccountParams } from './utils/fines-fpu-payload-build-draft-account-params.utils';
import { mapFinesFpuDraftAccountsToBusinessUnits } from './utils/fines-fpu-payload-map-business-units.utils';
import { buildFinesFpuPublishedDraftAccountParams } from './utils/fines-fpu-payload-build-published-draft-account-params.utils';
import { mapFinesFpuPublishedAccounts } from './utils/fines-fpu-payload-map-published-accounts.utils';

@Injectable({
  providedIn: 'root',
})
export class FinesFpuPayloadService {
  /**
   * Builds query parameters for fixed penalties awaiting publication.
   *
   * @param userState - The signed-in user's business unit permissions.
   * @returns The draft account query parameters for eligible business units.
   */
  public buildDraftAccountParams(userState: IOpalUserState): IOpalFinesDraftAccountParams {
    return buildFinesFpuDraftAccountParams(userState);
  }

  /**
   * Maps fixed penalty draft accounts into business unit ticket totals.
   *
   * @param response - Draft accounts returned by the VPFPO query.
   * @param userState - The signed-in user's business unit permissions.
   * @returns Business unit summaries for the To publish table.
   */
  public mapDraftAccountsToBusinessUnits(
    response: IOpalFinesDraftAccountsResponse,
    userState: IOpalUserState,
  ): IFinesFpuBusinessUnit[] {
    return mapFinesFpuDraftAccountsToBusinessUnits(response, userState);
  }

  /**
   * Builds the query for VPFPO draft accounts published on a single day.
   *
   * @param userState - Business unit memberships used to check Publish Fixed Penalty permission.
   * @param publicationDay - The UTC publication date in YYYY-MM-DD format.
   * @returns Published draft account filters for that date and the eligible business units.
   */
  public buildPublishedDraftAccountParams(
    userState: IOpalUserState,
    publicationDay: string,
  ): IOpalFinesDraftAccountParams {
    return buildFinesFpuPublishedDraftAccountParams(userState, publicationDay);
  }

  /**
   * Prepares the Published table from the draft account query results.
   *
   * @param summaries - Published VPFPO draft account summaries returned by the API.
   * @returns One row per summary, in the order returned by the API.
   */
  public mapPublishedDraftAccounts(summaries: IFinesFpuPublishedDraftAccount[]): IFinesFpuPublishedAccount[] {
    return mapFinesFpuPublishedAccounts(summaries);
  }
}

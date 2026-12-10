import { IOpalFinesLocalJusticeAreaRefData } from '@services/fines/opal-fines-service/interfaces/opal-fines-local-justice-area-ref-data.interface';
import { IOpalFinesProsecutorRefData } from '@services/fines/opal-fines-service/interfaces/opal-fines-prosecutor-ref-data.interface';
import { IFinesMacFixedPenaltyDetailsStoreState } from '../../../../fines-mac-fixed-penalty-details/interfaces/fines-mac-fixed-penalty-details-store-state.interface';
import { IFinesMacPayloadAccountAccountInitial } from '../../interfaces/fines-mac-payload-account-initial.interface';
import { IFinesMacPayloadAcountFixedPenaltyDetails } from '../interfaces/fines-mac-payload-fixed-penalty-details-state.interface';

export interface IFinesMacFixedPenaltyOriginatorReferenceData {
  prosecutors: IOpalFinesProsecutorRefData;
  localJusticeAreas: IOpalFinesLocalJusticeAreaRefData;
}

/**
 * Builds the fixed penalty details payload for fines MAC based on the provided state object.
 *
 * @param fixedPenaltyDetails - The state object containing fixed penalty details.
 * @returns The fixed penalty details payload section for fines MAC.
 */
export const finesMacPayloadBuildAccountFixedPenalty = (
  fixedPenaltyDetails: IFinesMacFixedPenaltyDetailsStoreState,
): IFinesMacPayloadAcountFixedPenaltyDetails => {
  const {
    fm_offence_details_notice_number: notice_number,
    fm_offence_details_date_nto_issued: date_of_issue,
    fm_offence_details_vehicle_registration_number: fp_registration_number,
    fm_offence_details_nto_nth: notice_to_owner_hirer,
    fm_offence_details_place_of_offence: place_of_offence,
    fm_offence_details_time_of_offence: time_of_issue,
    fm_offence_details_driving_licence_number: fp_driving_licence_number,
  } = fixedPenaltyDetails;

  return {
    notice_number,
    date_of_issue,
    time_of_issue,
    fp_registration_number,
    notice_to_owner_hirer,
    place_of_offence,
    fp_driving_licence_number,
  };
};

/**
 * Restores a prosecutor reference name when a saved draft contains the old autocomplete label or its stripped form.
 */
export const finesMacPayloadBuildAccountFixedPenaltyOriginatorName = (
  {
    originator_id: originatorId,
    originator_name: storedName,
  }: Pick<IFinesMacPayloadAccountAccountInitial, 'originator_id' | 'originator_name'>,
  { prosecutors, localJusticeAreas }: IFinesMacFixedPenaltyOriginatorReferenceData,
  isLegacyMode: boolean,
  stripFirstParenthesesBlock: (name: string) => string,
): string | null => {
  if (originatorId === null || !storedName) {
    return storedName;
  }

  const numericId = Number(originatorId);
  // A saved draft may use a local justice area that shares the prosecutor's identifier.
  if (localJusticeAreas.refData.some((area) => area.local_justice_area_id === numericId)) {
    return storedName;
  }

  const code = String(originatorId);
  const prosecutor = prosecutors.ref_data.find((item) =>
    isLegacyMode ? item.prosecutor_id === numericId : item.prosecutor_code === code,
  );
  if (!prosecutor) {
    return storedName;
  }

  const displayName = `${prosecutor.name} (${prosecutor.prosecutor_code ?? prosecutor.prosecutor_id})`;
  if (storedName === displayName || storedName === stripFirstParenthesesBlock(displayName)) {
    return prosecutor.name;
  }
  return storedName;
};

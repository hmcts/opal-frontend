import {
  finesMacPayloadBuildAccountFixedPenalty,
  finesMacPayloadBuildAccountFixedPenaltyOriginatorName,
  IFinesMacFixedPenaltyOriginatorReferenceData,
} from './fines-mac-payload-build-account-fixed-penalty.utils';
import { OPAL_FINES_LOCAL_JUSTICE_AREA_REF_DATA_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-local-justice-area-ref-data.mock';
import { OPAL_FINES_PROSECUTOR_REF_DATA_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-prosecutor-ref-data.mock';
import { IFinesMacFixedPenaltyDetailsStoreState } from '../../../../fines-mac-fixed-penalty-details/interfaces/fines-mac-fixed-penalty-details-store-state.interface';
import { FINES_MAC_FIXED_PENALTY_DETAILS_STORE_STATE_MOCK } from '../../../../fines-mac-fixed-penalty-details/mocks/fines-mac-fixed-penalty-details-store-state.mock';
import { FINES_MAC_PAYLOAD_FIXED_PENALTY_DETAILS_STATE_MOCK } from '../mocks/state/fines-mac-payload-fixed-penalty-details-state.mock';
import { describe, expect, it, vi } from 'vitest';

describe('finesMacPayloadBuildFixedPenaltyDetails', () => {
  it('should map all fields from state to payload', () => {
    const fixedPenaltyDetailsMock: IFinesMacFixedPenaltyDetailsStoreState =
      FINES_MAC_FIXED_PENALTY_DETAILS_STORE_STATE_MOCK;
    const fixedPenaltyDetailsPayloadMock: IFinesMacFixedPenaltyDetailsStoreState =
      FINES_MAC_PAYLOAD_FIXED_PENALTY_DETAILS_STATE_MOCK;

    const result = finesMacPayloadBuildAccountFixedPenalty(fixedPenaltyDetailsMock);

    expect(result).toEqual({
      notice_number: fixedPenaltyDetailsPayloadMock.fm_offence_details_notice_number,
      date_of_issue: fixedPenaltyDetailsPayloadMock.fm_offence_details_date_nto_issued,
      fp_registration_number: fixedPenaltyDetailsPayloadMock.fm_offence_details_vehicle_registration_number,
      notice_to_owner_hirer: fixedPenaltyDetailsPayloadMock.fm_offence_details_nto_nth,
      place_of_offence: fixedPenaltyDetailsPayloadMock.fm_offence_details_place_of_offence,
      time_of_issue: fixedPenaltyDetailsPayloadMock.fm_offence_details_time_of_offence,
      fp_driving_licence_number: fixedPenaltyDetailsPayloadMock.fm_offence_details_driving_licence_number,
    });
  });
});

describe('finesMacPayloadBuildAccountFixedPenaltyOriginatorName', () => {
  const name = 'Example (Northern)';
  const displayName = 'Example (Northern) (0998)';
  const prosecutor = { ...OPAL_FINES_PROSECUTOR_REF_DATA_MOCK.ref_data[0], name, prosecutor_code: '0998' };
  const localJusticeArea = {
    ...OPAL_FINES_LOCAL_JUSTICE_AREA_REF_DATA_MOCK.refData[0],
    local_justice_area_id: 998,
  };
  const referenceData: IFinesMacFixedPenaltyOriginatorReferenceData = {
    prosecutors: { count: 1, ref_data: [prosecutor] },
    localJusticeAreas: { count: 0, refData: [] },
  };

  it('should restore the name after the old transformation removed its first parenthesised group', () => {
    const savedName = 'Example  (0998)';
    const stripFirstParenthesesBlock = vi.fn<(label: string) => string>().mockReturnValue(savedName);

    const result = finesMacPayloadBuildAccountFixedPenaltyOriginatorName(
      { originator_id: '0998', originator_name: savedName },
      referenceData,
      false,
      stripFirstParenthesesBlock,
    );

    expect(result).toBe(name);
    expect(stripFirstParenthesesBlock).toHaveBeenCalledExactlyOnceWith(displayName);
  });

  it.each([
    { scenario: 'the saved label has a leading-zero Opal code' },
    {
      scenario: 'the saved label has an alphanumeric Opal code',
      originatorId: '001X',
      savedName: 'Example (Northern) (001X)',
      prosecutorEntry: { ...prosecutor, prosecutor_code: '001X' },
    },
    {
      scenario: 'the numeric Legacy ID matches and the label has a code',
      originatorId: '01865',
      isLegacyMode: true,
    },
    {
      scenario: 'the label uses the Legacy ID because the prosecutor has no code',
      originatorId: '11865',
      savedName: 'Example (Northern) (11865)',
      isLegacyMode: true,
      prosecutorEntry: { ...prosecutor, prosecutor_id: 11865, prosecutor_code: undefined },
    },
    {
      scenario: 'the Legacy response has only an ID and the saved label has an old alphanumeric code',
      originatorId: '1865',
      savedName: 'Example (Northern) (001X)',
      isLegacyMode: true,
      prosecutorEntry: { ...prosecutor, prosecutor_code: undefined },
    },
  ])(
    'should return the exact reference name when $scenario',
    ({ originatorId = '0998', savedName = displayName, isLegacyMode = false, prosecutorEntry = prosecutor }) => {
      const result = finesMacPayloadBuildAccountFixedPenaltyOriginatorName(
        { originator_id: originatorId, originator_name: savedName },
        { ...referenceData, prosecutors: { count: 1, ref_data: [prosecutorEntry] } },
        isLegacyMode,
        (label) => label,
      );

      expect(result).toBe(name);
    },
  );

  it.each([
    { scenario: 'the saved name is already correct', savedName: name },
    { scenario: 'the Opal code differs by a leading zero', originatorId: '998' },
    { scenario: 'the suffix differs from the known Opal code', savedName: 'Example (Northern) (001X)' },
    { scenario: 'only the Legacy identifier matches in Opal mode', originatorId: '1865' },
    { scenario: 'only the Opal code matches in Legacy mode', isLegacyMode: true },
    {
      scenario: 'the suffix differs from a code still supplied in Legacy reference data',
      originatorId: '1865',
      savedName: 'Example (Northern) (001X)',
      isLegacyMode: true,
    },
    {
      scenario: 'the historical Legacy label has a different authority name',
      originatorId: '1865',
      savedName: 'Other (Northern) (0998)',
      isLegacyMode: true,
      prosecutors: { count: 1, ref_data: [{ ...prosecutor, prosecutor_code: undefined }] },
    },
    {
      scenario: 'the historical Legacy label is also a local justice area reference name for the same ID',
      originatorId: '1865',
      isLegacyMode: true,
      prosecutors: { count: 1, ref_data: [{ ...prosecutor, prosecutor_code: undefined }] },
      localJusticeAreas: {
        count: 1,
        refData: [{ ...localJusticeArea, local_justice_area_id: 1865, name: displayName }],
      },
    },
    { scenario: 'the prosecutor reference is missing', prosecutors: { count: 0, ref_data: [] } },
    {
      scenario: 'the prosecutor label is also the local justice area reference name',
      localJusticeAreas: { count: 1, refData: [{ ...localJusticeArea, name: displayName }] },
    },
    {
      scenario: 'the prosecutor and local justice area display labels are identical',
      originatorId: '998',
      savedName: 'Example (Northern) (998)',
      prosecutors: { count: 1, ref_data: [{ ...prosecutor, prosecutor_code: '998' }] },
      localJusticeAreas: { count: 1, refData: [{ ...localJusticeArea, name }] },
    },
    { scenario: 'the saved name belongs to a different authority with the same code', savedName: 'Other (0998)' },
    { scenario: 'the saved name is absent', savedName: null },
    { scenario: 'the saved ID is absent', originatorId: null },
  ])(
    'should preserve the saved value when $scenario',
    ({
      originatorId = '0998',
      savedName = displayName,
      isLegacyMode = false,
      prosecutors = referenceData.prosecutors,
      localJusticeAreas = referenceData.localJusticeAreas,
    }) => {
      const result = finesMacPayloadBuildAccountFixedPenaltyOriginatorName(
        { originator_id: originatorId, originator_name: savedName },
        { prosecutors, localJusticeAreas },
        isLegacyMode,
        (label) => label,
      );

      expect(result).toBe(savedName);
    },
  );
});

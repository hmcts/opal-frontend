import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FinesMacReviewAccountCourtDetailsComponent } from './fines-mac-review-account-court-details.component';
import { OPAL_FINES_COURT_PRETTY_NAME_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-court-pretty-name.mock';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { FINES_MAC_COURT_DETAILS_STATE_MOCK } from '../../fines-mac-court-details/mocks/fines-mac-court-details-state.mock';
import { OPAL_FINES_COURT_REF_DATA_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-court-ref-data.mock';
import { OPAL_FINES_LOCAL_JUSTICE_AREA_PRETTY_NAME_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-local-justice-area-pretty-name.mock';
import { OPAL_FINES_LOCAL_JUSTICE_AREA_REF_DATA_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-local-justice-area-ref-data.mock';
import { OPAL_FINES_PROSECUTOR_REF_DATA_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-prosecutor-ref-data.mock';
import { OPAL_FINES_PROSECUTOR_PRETTY_NAME_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-prosecutor-pretty-name.mock';
import { FINES_ACCOUNT_TYPES } from '../../../constants/fines-account-types.constant';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { GlobalStoreType } from '@hmcts/opal-frontend-common/stores/global/types';
import { IS_LEGACY_MODE_FEATURE_FLAG } from '../../../constants/environment-feature-flags.constant';
import { IOpalFinesProsecutor } from '@services/fines/opal-fines-service/interfaces/opal-fines-prosecutor.interface';

describe('FinesMacReviewAccountCourtDetailsComponent', () => {
  let component: FinesMacReviewAccountCourtDetailsComponent;
  let fixture: ComponentFixture<FinesMacReviewAccountCourtDetailsComponent>;
  let mockOpalFinesService: Partial<OpalFines>;
  let globalStore: GlobalStoreType;
  const prosecutorAccountTypes = [FINES_ACCOUNT_TYPES['Fixed Penalty'], FINES_ACCOUNT_TYPES['Conditional Caution']];

  beforeEach(async () => {
    mockOpalFinesService = {
      getCourtPrettyName: vi.fn().mockReturnValue(OPAL_FINES_COURT_PRETTY_NAME_MOCK),
      getLocalJusticeAreaPrettyName: vi.fn().mockReturnValue(OPAL_FINES_LOCAL_JUSTICE_AREA_PRETTY_NAME_MOCK),
      getProsecutorPrettyName: vi.fn().mockReturnValue(OPAL_FINES_PROSECUTOR_PRETTY_NAME_MOCK),
    };

    await TestBed.configureTestingModule({
      imports: [FinesMacReviewAccountCourtDetailsComponent],
      providers: [
        { provide: OpalFines, useValue: mockOpalFinesService },
        provideRouter([]),
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: {
            parent: of('manual-account-creation'),
          },
        },
      ],
    }).compileComponents();

    globalStore = TestBed.inject(GlobalStore);
    globalStore.setFeatureFlags({ [IS_LEGACY_MODE_FEATURE_FLAG]: false });
    fixture = TestBed.createComponent(FinesMacReviewAccountCourtDetailsComponent);
    component = fixture.componentInstance;

    component.courtDetails = structuredClone(FINES_MAC_COURT_DETAILS_STATE_MOCK);
    component.localJusticeAreasData = structuredClone(OPAL_FINES_LOCAL_JUSTICE_AREA_REF_DATA_MOCK);
    component.enforcementCourtsData = structuredClone(OPAL_FINES_COURT_REF_DATA_MOCK);
    component.prosecutorsData = structuredClone(OPAL_FINES_PROSECUTOR_REF_DATA_MOCK);
    component.release1a1_1Enabled = true;
  });

  it('should create', () => {
    fixture.detectChanges();

    expect(component).toBeTruthy();
  });

  it('should retrieve and set enforcement court details on init', () => {
    component['getEnforcementCourt']();

    expect(mockOpalFinesService.getCourtPrettyName).toHaveBeenCalled();
    expect(component.enforcementCourt).toBe(OPAL_FINES_COURT_PRETTY_NAME_MOCK);
  });

  it('should retrieve and set sending court details on init', () => {
    component.sendingCourt = component['getSendingCourt']('9985');

    expect(mockOpalFinesService.getLocalJusticeAreaPrettyName).toHaveBeenCalled();
    expect(component.sendingCourt).toBe(OPAL_FINES_LOCAL_JUSTICE_AREA_PRETTY_NAME_MOCK);
  });

  it('should emit change court details event', () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn<any, any>(component.emitChangeCourtDetails, 'emit');

    component.changeCourtDetails();

    expect(component.emitChangeCourtDetails.emit).toHaveBeenCalled();
  });

  it('should call getCourtDetailsData on init', () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn<any, any>(component, 'getCourtDetailsData');

    component.ngOnInit();

    expect(component['getCourtDetailsData']).toHaveBeenCalled();
  });

  it('should get prosecutors prettyname from getProsecutor if its code is found', () => {
    component.courtDetails.fm_court_details_originator_id = '998';

    expect(component['getProsecutor']()).toBe('Police force (101)');
  });

  it.each(['001X', '0998'])('should review a prosecutor using code %s', (code) => {
    const prosecutor = { ...component.prosecutorsData.ref_data[0], prosecutor_code: code };
    delete prosecutor.prosecutor_id;
    component.prosecutorsData = { count: 1, ref_data: [prosecutor] };
    component.courtDetails.fm_court_details_originator_id = code;
    component.accountType = FINES_ACCOUNT_TYPES['Fixed Penalty'];

    fixture.detectChanges();

    expect(mockOpalFinesService.getProsecutorPrettyName).toHaveBeenCalledWith(prosecutor);
    expect(component.issuingAuthority).toBe(OPAL_FINES_PROSECUTOR_PRETTY_NAME_MOCK);
  });

  it('should select the matching prosecutor when codes differ only by leading zeros', () => {
    const prosecutor = { ...component.prosecutorsData.ref_data[0], prosecutor_code: '0998' };
    const otherProsecutor = { ...component.prosecutorsData.ref_data[1], prosecutor_code: '998' };
    component.prosecutorsData = { count: 2, ref_data: [otherProsecutor, prosecutor] };
    component.courtDetails.fm_court_details_originator_id = '0998';

    expect(component['getProsecutor']()).toBe(OPAL_FINES_PROSECUTOR_PRETTY_NAME_MOCK);
    expect(mockOpalFinesService.getProsecutorPrettyName).toHaveBeenCalledWith(prosecutor);
  });

  it('should not match a prosecutor code with different leading zeros', () => {
    component.prosecutorsData = {
      count: 1,
      ref_data: [{ ...component.prosecutorsData.ref_data[0], prosecutor_code: '998' }],
    };
    component.courtDetails.fm_court_details_originator_id = '0998';

    expect(component['getProsecutor']()).toBeNull();
    expect(mockOpalFinesService.getProsecutorPrettyName).not.toHaveBeenCalled();
  });

  it.each(
    prosecutorAccountTypes.flatMap((accountType) =>
      [
        { originatorId: '1865', flagValue: true },
        { originatorId: '01865', flagValue: true },
        { originatorId: '1865', flagValue: undefined },
        { originatorId: '1865', flagValue: null },
      ].map((scenario) => ({ accountType, ...scenario })),
    ),
  )(
    'should review an ID-only Legacy prosecutor for $accountType with ID $originatorId when is-legacy-mode is $flagValue',
    ({ accountType, originatorId, flagValue }) => {
      globalStore.setFeatureFlags(flagValue === undefined ? {} : { [IS_LEGACY_MODE_FEATURE_FLAG]: flagValue });
      const prosecutor = { ...component.prosecutorsData.ref_data[0] };
      delete prosecutor.prosecutor_code;
      component.prosecutorsData = { count: 1, ref_data: [prosecutor] };
      component.courtDetails.fm_court_details_originator_id = originatorId;
      component.courtDetails.fm_court_details_originator_name = null;
      component.accountType = accountType;
      vi.spyOn(mockOpalFinesService, 'getProsecutorPrettyName').mockImplementation(
        OpalFines.prototype.getProsecutorPrettyName,
      );

      fixture.detectChanges();

      expect(mockOpalFinesService.getProsecutorPrettyName).toHaveBeenCalledWith(prosecutor);
      expect(fixture.nativeElement.textContent).toContain('Central ticket office (1865)');
    },
  );

  it.each(
    prosecutorAccountTypes.flatMap((accountType) => ['legacy', 'opal'].map((appMode) => ({ accountType, appMode }))),
  )(
    'should select the $appMode identifier when prosecutor IDs and codes conflict for $accountType',
    ({ accountType, appMode }) => {
      globalStore.setFeatureFlags({ [IS_LEGACY_MODE_FEATURE_FLAG]: appMode === 'legacy' });
      const prosecutors = [
        { ...component.prosecutorsData.ref_data[0], prosecutor_id: 1865, prosecutor_code: '998' },
        { ...component.prosecutorsData.ref_data[1], prosecutor_id: 998, prosecutor_code: '1865' },
      ];
      component.prosecutorsData = { count: 2, ref_data: prosecutors };
      component.courtDetails.fm_court_details_originator_id = '1865';
      component.courtDetails.fm_court_details_originator_name = null;
      component.accountType = accountType;

      fixture.detectChanges();

      expect(mockOpalFinesService.getProsecutorPrettyName).toHaveBeenCalledWith(
        prosecutors[appMode === 'legacy' ? 0 : 1],
      );
      expect(
        accountType === FINES_ACCOUNT_TYPES['Fixed Penalty'] ? component.issuingAuthority : component.sendingCourt,
      ).toBe(OPAL_FINES_PROSECUTOR_PRETTY_NAME_MOCK);
      expect(component.courtDetails.fm_court_details_originator_id).toBe('1865');
    },
  );

  it.each(['legacy', 'opal'])('should not use the other identifier when the %s identifier is absent', (appMode) => {
    globalStore.setFeatureFlags({ [IS_LEGACY_MODE_FEATURE_FLAG]: appMode === 'legacy' });
    const prosecutor: IOpalFinesProsecutor = {
      ...component.prosecutorsData.ref_data[0],
      prosecutor_id: 1865,
      prosecutor_code: '1865',
    };
    if (appMode === 'legacy') {
      delete prosecutor.prosecutor_id;
    } else {
      delete prosecutor.prosecutor_code;
    }
    component.prosecutorsData = { count: 1, ref_data: [prosecutor] };
    component.courtDetails.fm_court_details_originator_id = '1865';

    expect(component['getProsecutor']()).toBeNull();
    expect(mockOpalFinesService.getProsecutorPrettyName).not.toHaveBeenCalled();
  });

  it.each([false, 'unknown', 'OPAL', '', 'true', 'legacy', 'opal', 1])(
    'should retain Opal code matching when is-legacy-mode is %s',
    (isLegacyMode) => {
      globalStore.setFeatureFlags({ [IS_LEGACY_MODE_FEATURE_FLAG]: isLegacyMode });
      const prosecutor = { ...component.prosecutorsData.ref_data[0] };
      delete prosecutor.prosecutor_id;
      component.prosecutorsData = { count: 1, ref_data: [prosecutor] };
      component.courtDetails.fm_court_details_originator_id = '998';
      component.courtDetails.fm_court_details_originator_name = null;
      component.accountType = FINES_ACCOUNT_TYPES['Fixed Penalty'];
      vi.spyOn(mockOpalFinesService, 'getProsecutorPrettyName').mockImplementation(
        OpalFines.prototype.getProsecutorPrettyName,
      );

      fixture.detectChanges();

      expect(mockOpalFinesService.getProsecutorPrettyName).toHaveBeenCalledWith(prosecutor);
      expect(fixture.nativeElement.textContent).toContain('Central ticket office (998)');
    },
  );

  it.each(
    prosecutorAccountTypes.flatMap((accountType) =>
      ['legacy', 'opal'].flatMap((appMode) =>
        [true, false].map((storedProsecutorName) => ({ accountType, appMode, storedProsecutorName })),
      ),
    ),
  )(
    'should disambiguate $appMode $accountType originators using the stored prosecutor name: $storedProsecutorName',
    ({ accountType, appMode, storedProsecutorName }) => {
      globalStore.setFeatureFlags({ [IS_LEGACY_MODE_FEATURE_FLAG]: appMode === 'legacy' });
      const localJusticeArea = component.localJusticeAreasData.refData[0];
      const prosecutor = {
        ...component.prosecutorsData.ref_data[0],
        prosecutor_id: appMode === 'legacy' ? localJusticeArea.local_justice_area_id : 1865,
        prosecutor_code: appMode === 'opal' ? localJusticeArea.local_justice_area_id.toString() : '998',
      };
      component.prosecutorsData = { count: 1, ref_data: [prosecutor] };
      component.courtDetails.fm_court_details_originator_id = localJusticeArea.local_justice_area_id.toString();
      component.courtDetails.fm_court_details_originator_name = storedProsecutorName
        ? prosecutor.name
        : localJusticeArea.name;
      component.accountType = accountType;

      fixture.detectChanges();

      if (storedProsecutorName) {
        expect(mockOpalFinesService.getProsecutorPrettyName).toHaveBeenCalledWith(prosecutor);
        expect(mockOpalFinesService.getLocalJusticeAreaPrettyName).not.toHaveBeenCalled();
        expect(
          accountType === FINES_ACCOUNT_TYPES['Fixed Penalty'] ? component.issuingAuthority : component.sendingCourt,
        ).toBe(OPAL_FINES_PROSECUTOR_PRETTY_NAME_MOCK);
      } else {
        expect(mockOpalFinesService.getLocalJusticeAreaPrettyName).toHaveBeenCalledWith(localJusticeArea);
        expect(mockOpalFinesService.getProsecutorPrettyName).not.toHaveBeenCalled();
        expect(
          accountType === FINES_ACCOUNT_TYPES['Fixed Penalty'] ? component.issuingAuthority : component.sendingCourt,
        ).toBe(OPAL_FINES_LOCAL_JUSTICE_AREA_PRETTY_NAME_MOCK);
      }
    },
  );

  it('should get court data and set issuingAuthority from getCourtDetailsData for a fixed penalty account when issuing authority is a prosecutor', () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn<any, any>(component, 'getEnforcementCourt').mockImplementation(() => {});
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn<any, any>(component, 'getProsecutor');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn<any, any>(component, 'getSendingCourt');
    component.courtDetails.fm_court_details_originator_id = '998';
    component.accountType = FINES_ACCOUNT_TYPES['Fixed Penalty'];

    component['getCourtDetailsData']();

    expect(component['getProsecutor']).toHaveBeenCalled();
    expect(component['getSendingCourt']).toHaveBeenCalledTimes(0);
    expect(component.issuingAuthority).toBe('Police force (101)');
  });

  it('should keep an LJA-backed fixed penalty draft visible when release-1a-1-1 is enabled', () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn<any, any>(component, 'getEnforcementCourt').mockImplementation(() => {});
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn<any, any>(component, 'getProsecutor');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn<any, any>(component, 'getSendingCourt');
    component.courtDetails.fm_court_details_originator_id = '9985';
    component.accountType = FINES_ACCOUNT_TYPES['Fixed Penalty'];

    component['getCourtDetailsData']();

    expect(component['getProsecutor']).toHaveBeenCalled();
    expect(component['getSendingCourt']).toHaveBeenCalledWith('9985');
    expect(component.issuingAuthority).toBe('Asylum & Immigration Tribunal (9985)');
  });

  it('should use prosecutor data first for a fixed penalty account when release-1a-1-1 is disabled', () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn<any, any>(component, 'getEnforcementCourt').mockImplementation(() => {});
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn<any, any>(component, 'getProsecutor');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn<any, any>(component, 'getSendingCourt');
    component.release1a1_1Enabled = false;
    component.courtDetails.fm_court_details_originator_id = '998';
    component.accountType = FINES_ACCOUNT_TYPES['Fixed Penalty'];

    component['getCourtDetailsData']();

    expect(component['getProsecutor']).toHaveBeenCalledTimes(1);
    expect(component['getSendingCourt']).not.toHaveBeenCalled();
    expect(component.issuingAuthority).toBe('Police force (101)');
  });

  it('should fall back to local justice area data for a fixed penalty account when release-1a-1-1 is disabled', () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn<any, any>(component, 'getEnforcementCourt').mockImplementation(() => {});
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn<any, any>(component, 'getProsecutor');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn<any, any>(component, 'getSendingCourt');
    component.release1a1_1Enabled = false;
    component.courtDetails.fm_court_details_originator_id = '9985';
    component.accountType = FINES_ACCOUNT_TYPES['Fixed Penalty'];

    component['getCourtDetailsData']();

    expect(component['getProsecutor']).toHaveBeenCalledTimes(1);
    expect(component['getSendingCourt']).toHaveBeenCalledWith('9985');
    expect(component.issuingAuthority).toBe('Asylum & Immigration Tribunal (9985)');
  });

  it('should use the stored LJA name when a fixed penalty originator ID overlaps with a prosecutor', () => {
    const localJusticeArea = component.localJusticeAreasData.refData[0];
    component.prosecutorsData.ref_data.push({
      ...component.prosecutorsData.ref_data[0],
      prosecutor_code: localJusticeArea.local_justice_area_id.toString(),
      name: 'Unrelated prosecutor',
    });
    component.courtDetails.fm_court_details_originator_id = localJusticeArea.local_justice_area_id.toString();
    component.courtDetails.fm_court_details_originator_name = localJusticeArea.name;
    component.accountType = FINES_ACCOUNT_TYPES['Fixed Penalty'];
    vi.clearAllMocks();

    component['getCourtDetailsData']();

    expect(mockOpalFinesService.getLocalJusticeAreaPrettyName).toHaveBeenCalledWith(localJusticeArea);
    expect(mockOpalFinesService.getProsecutorPrettyName).not.toHaveBeenCalled();
    expect(component.issuingAuthority).toBe(OPAL_FINES_LOCAL_JUSTICE_AREA_PRETTY_NAME_MOCK);
  });

  it('should use the stored originator name when neither reference dataset contains a fixed penalty originator', () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn<any, any>(component, 'getEnforcementCourt').mockImplementation(() => {});
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn<any, any>(component, 'getProsecutor').mockReturnValue(null);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn<any, any>(component, 'getSendingCourt').mockReturnValue(null);
    component.courtDetails.fm_court_details_originator_id = '9999';
    component.courtDetails.fm_court_details_originator_name = 'Persisted issuing authority';
    component.accountType = FINES_ACCOUNT_TYPES['Fixed Penalty'];

    component['getCourtDetailsData']();

    expect(component.issuingAuthority).toBe('Persisted issuing authority');
  });

  it('should use prosecutor data for a conditional caution sending police force', () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn<any, any>(component, 'getEnforcementCourt').mockImplementation(() => {});
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn<any, any>(component, 'getProsecutor');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn<any, any>(component, 'getSendingCourt');
    component.courtDetails.fm_court_details_originator_id = '998';
    component.accountType = FINES_ACCOUNT_TYPES['Conditional Caution'];

    component['getCourtDetailsData']();

    expect(component['getProsecutor']).toHaveBeenCalledTimes(1);
    expect(component['getSendingCourt']).not.toHaveBeenCalled();
    expect(component.sendingCourt).toBe('Police force (101)');
  });

  it('should use local justice area data for a conditional caution when release-1a-1-1 is disabled', () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn<any, any>(component, 'getEnforcementCourt').mockImplementation(() => {});
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn<any, any>(component, 'getProsecutor');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn<any, any>(component, 'getSendingCourt');
    component.release1a1_1Enabled = false;
    component.courtDetails.fm_court_details_originator_id = '9985';
    component.accountType = FINES_ACCOUNT_TYPES['Conditional Caution'];

    component['getCourtDetailsData']();

    expect(component['getProsecutor']).not.toHaveBeenCalled();
    expect(component['getSendingCourt']).toHaveBeenCalledWith('9985');
    expect(component.sendingCourt).toBe('Asylum & Immigration Tribunal (9985)');
  });

  it('should keep an LJA-backed conditional caution draft visible when release-1a-1-1 is enabled', () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn<any, any>(component, 'getEnforcementCourt').mockImplementation(() => {});
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn<any, any>(component, 'getProsecutor');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn<any, any>(component, 'getSendingCourt');
    component.courtDetails.fm_court_details_originator_id = '9985';
    component.accountType = FINES_ACCOUNT_TYPES['Conditional Caution'];

    component['getCourtDetailsData']();

    expect(component['getProsecutor']).toHaveBeenCalledTimes(1);
    expect(component['getSendingCourt']).toHaveBeenCalledWith('9985');
    expect(component.sendingCourt).toBe('Asylum & Immigration Tribunal (9985)');
  });

  it('should keep a prosecutor-backed conditional caution draft visible when release-1a-1-1 is disabled', () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn<any, any>(component, 'getEnforcementCourt').mockImplementation(() => {});
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn<any, any>(component, 'getProsecutor');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn<any, any>(component, 'getSendingCourt');
    component.release1a1_1Enabled = false;
    component.courtDetails.fm_court_details_originator_id = '998';
    component.accountType = FINES_ACCOUNT_TYPES['Conditional Caution'];

    component['getCourtDetailsData']();

    expect(component['getSendingCourt']).toHaveBeenCalledWith('998');
    expect(component['getProsecutor']).toHaveBeenCalledTimes(1);
    expect(component.sendingCourt).toBe('Police force (101)');
  });

  it('should use the stored prosecutor name when a conditional caution originator ID overlaps with an LJA', () => {
    const prosecutor = { ...component.prosecutorsData.ref_data[0], prosecutor_code: '998' };
    component.localJusticeAreasData.refData.push({
      ...component.localJusticeAreasData.refData[0],
      local_justice_area_id: Number(prosecutor.prosecutor_code),
      name: 'Unrelated court',
    });
    component.release1a1_1Enabled = false;
    component.courtDetails.fm_court_details_originator_id = prosecutor.prosecutor_code;
    component.courtDetails.fm_court_details_originator_name = prosecutor.name;
    component.accountType = FINES_ACCOUNT_TYPES['Conditional Caution'];
    vi.clearAllMocks();

    component['getCourtDetailsData']();

    expect(mockOpalFinesService.getProsecutorPrettyName).toHaveBeenCalledWith(prosecutor);
    expect(mockOpalFinesService.getLocalJusticeAreaPrettyName).not.toHaveBeenCalled();
    expect(component.sendingCourt).toBe(OPAL_FINES_PROSECUTOR_PRETTY_NAME_MOCK);
  });

  it('should use the stored LJA name when a conditional caution originator ID overlaps with a prosecutor', () => {
    const localJusticeArea = component.localJusticeAreasData.refData[0];
    component.prosecutorsData.ref_data.push({
      ...component.prosecutorsData.ref_data[0],
      prosecutor_code: localJusticeArea.local_justice_area_id.toString(),
      name: 'Unrelated prosecutor',
    });
    component.courtDetails.fm_court_details_originator_id = localJusticeArea.local_justice_area_id.toString();
    component.courtDetails.fm_court_details_originator_name = localJusticeArea.name;
    component.accountType = FINES_ACCOUNT_TYPES['Conditional Caution'];
    vi.clearAllMocks();

    component['getCourtDetailsData']();

    expect(mockOpalFinesService.getLocalJusticeAreaPrettyName).toHaveBeenCalledWith(localJusticeArea);
    expect(mockOpalFinesService.getProsecutorPrettyName).not.toHaveBeenCalled();
    expect(component.sendingCourt).toBe(OPAL_FINES_LOCAL_JUSTICE_AREA_PRETTY_NAME_MOCK);
  });

  it('should retain flag-based lookup order when an overlapping originator ID does not match the stored name', () => {
    const prosecutor = { ...component.prosecutorsData.ref_data[0], prosecutor_code: '998' };
    component.localJusticeAreasData.refData.push({
      ...component.localJusticeAreasData.refData[0],
      local_justice_area_id: Number(prosecutor.prosecutor_code),
      name: 'Unrelated court',
    });
    component.release1a1_1Enabled = false;
    component.courtDetails.fm_court_details_originator_id = prosecutor.prosecutor_code;
    component.courtDetails.fm_court_details_originator_name = 'Unknown originator';
    component.accountType = FINES_ACCOUNT_TYPES['Conditional Caution'];
    vi.clearAllMocks();

    component['getCourtDetailsData']();

    expect(mockOpalFinesService.getLocalJusticeAreaPrettyName).toHaveBeenCalled();
    expect(mockOpalFinesService.getProsecutorPrettyName).not.toHaveBeenCalled();
    expect(component.sendingCourt).toBe(OPAL_FINES_LOCAL_JUSTICE_AREA_PRETTY_NAME_MOCK);
  });

  it('should retain flag-based lookup when an originator name has not been stored', () => {
    component.courtDetails.fm_court_details_originator_id = '998';
    component.courtDetails.fm_court_details_originator_name = null;
    component.accountType = FINES_ACCOUNT_TYPES['Conditional Caution'];
    vi.clearAllMocks();

    component['getCourtDetailsData']();

    expect(mockOpalFinesService.getProsecutorPrettyName).toHaveBeenCalled();
    expect(mockOpalFinesService.getLocalJusticeAreaPrettyName).not.toHaveBeenCalled();
    expect(component.sendingCourt).toBe(OPAL_FINES_PROSECUTOR_PRETTY_NAME_MOCK);
  });

  it('should use the stored originator name when neither reference dataset contains a conditional caution originator', () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn<any, any>(component, 'getEnforcementCourt').mockImplementation(() => {});
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn<any, any>(component, 'getProsecutor').mockReturnValue(null);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn<any, any>(component, 'getSendingCourt').mockReturnValue(null);
    component.courtDetails.fm_court_details_originator_id = '9999';
    component.courtDetails.fm_court_details_originator_name = 'Persisted originator';
    component.accountType = FINES_ACCOUNT_TYPES['Conditional Caution'];

    component['getCourtDetailsData']();

    expect(component.sendingCourt).toBe('Persisted originator');
  });

  it('should use the stored originator name for a conditional caution when release-1a-1-1 is disabled and neither reference dataset contains the originator', () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn<any, any>(component, 'getEnforcementCourt').mockImplementation(() => {});
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn<any, any>(component, 'getSendingCourt').mockReturnValue(null);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn<any, any>(component, 'getProsecutor').mockReturnValue(null);
    component.release1a1_1Enabled = false;
    component.courtDetails.fm_court_details_originator_id = '9999';
    component.courtDetails.fm_court_details_originator_name = 'Persisted originator';
    component.accountType = FINES_ACCOUNT_TYPES['Conditional Caution'];

    component['getCourtDetailsData']();

    expect(component['getSendingCourt']).toHaveBeenCalledWith('9999');
    expect(component['getProsecutor']).toHaveBeenCalledTimes(1);
    expect(component.sendingCourt).toBe('Persisted originator');
  });

  it('should get court data and set sendingCourt from getCourtDetailsData for a non-fixed penalty account', () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn<any, any>(component, 'getEnforcementCourt').mockImplementation(() => {});
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn<any, any>(component, 'getProsecutor');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn<any, any>(component, 'getSendingCourt');
    component.courtDetails.fm_court_details_originator_id = '9985';
    component.accountType = FINES_ACCOUNT_TYPES['Fine'];

    component['getCourtDetailsData']();

    expect(component['getProsecutor']).toHaveBeenCalledTimes(0);
    expect(component['getSendingCourt']).toHaveBeenCalledTimes(1);
    expect(component.sendingCourt).toBe('Asylum & Immigration Tribunal (9985)');
  });

  it('should set card title based on account type', () => {
    component.accountType = FINES_ACCOUNT_TYPES['Fixed Penalty'];
    expect(component.cardTitle).toBe('Issuing authority and court details');

    component.accountType = FINES_ACCOUNT_TYPES['Fine'];
    expect(component.cardTitle).toBe('Court details');

    component.accountType = FINES_ACCOUNT_TYPES['Conditional Caution'];
    expect(component.cardTitle).toBe('Police and court details');
  });
});

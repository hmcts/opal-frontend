import { TestBed } from '@angular/core/testing';
import { FINES_PERMISSIONS } from '@constants/fines-permissions.constant';
import { IOpalUserState } from '@hmcts/opal-frontend-common/services/opal-user-service/interfaces';
import { OPAL_USER_STATE_MOCK } from '@hmcts/opal-frontend-common/services/opal-user-service/mocks';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { beforeEach, describe, expect, it } from 'vitest';
import { RELEASE_1C_WRITE_OFF_FEATURE_FLAG } from '../../constants/release-feature-flags.constant';
import { IOpalFinesAccountDefendantDetailsHeader } from '../fines-acc-defendant-details/interfaces/fines-acc-defendant-details-header.interface';
import { FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK } from '../fines-acc-defendant-details/mocks/fines-acc-defendant-details-header.mock';
import { FinesAccWriteOffEntryService } from './fines-acc-write-off-entry.service';

describe('FinesAccWriteOffEntryService', () => {
  const ownerId = 77;
  const otherBusinessUnitId = 78;
  const permissionId = FINES_PERMISSIONS['search-and-view-accounts'];
  const eligibleHeading: IOpalFinesAccountDefendantDetailsHeader = {
    ...FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK,
    allow_writeoffs: true,
    payment_state_summary: {
      ...FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK.payment_state_summary,
      account_balance: -15,
    },
    business_unit_summary: {
      ...FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK.business_unit_summary,
      business_unit_id: String(ownerId),
    },
  };
  let service: FinesAccWriteOffEntryService;
  let userState: IOpalUserState | undefined;
  let flags: Record<string, boolean>;

  function setGrants(...businessUnitIds: number[]): void {
    userState = {
      ...OPAL_USER_STATE_MOCK,
      business_unit_users: businessUnitIds.map((businessUnitId) => ({
        business_unit_id: businessUnitId,
        business_unit_user_id: String(businessUnitId),
        permissions: [{ permission_id: permissionId, permission_name: 'Search and View Accounts' }],
      })),
    };
  }

  beforeEach(() => {
    flags = { [RELEASE_1C_WRITE_OFF_FEATURE_FLAG]: true };
    setGrants(ownerId);
    TestBed.configureTestingModule({
      providers: [{ provide: GlobalStore, useValue: { featureFlags: () => flags, userState: () => userState } }],
    });
    service = TestBed.inject(FinesAccWriteOffEntryService);
  });

  it('gives the owning business unit grant precedence', () => {
    setGrants(otherBusinessUnitId);
    expect(service.getDecision(eligibleHeading, permissionId)).toBe('denied');

    setGrants(otherBusinessUnitId, ownerId);
    expect(service.getDecision(eligibleHeading, permissionId)).toBe('allowed');
  });

  it('requires an explicit permission in User State', () => {
    setGrants(otherBusinessUnitId, ownerId);
    userState!.business_unit_users[0].permissions = [{ permission_id: permissionId + 1, permission_name: 'Other' }];
    userState!.business_unit_users[1].permissions = [];
    expect(service.getDecision(eligibleHeading, permissionId)).toBe('unavailable');

    setGrants();
    expect(service.getDecision(eligibleHeading, permissionId)).toBe('unavailable');

    userState = undefined;
    expect(service.getDecision(eligibleHeading, permissionId)).toBe('unavailable');
  });

  it.each([undefined, 0, Number.NaN])('closes entry for an unconfirmed permission ID %s', (unknownPermission) => {
    expect(service.getDecision(eligibleHeading, unknownPermission)).toBe('unavailable');
  });

  it.each([false, undefined])('closes entry with release flag %s', (flag) => {
    flags = flag === undefined ? {} : { [RELEASE_1C_WRITE_OFF_FEATURE_FLAG]: flag };
    expect(service.getDecision(eligibleHeading, permissionId)).toBe('unavailable');
  });

  it.each([false, undefined])('closes entry when the heading eligibility is %s', (allow_writeoffs) => {
    expect(service.getDecision({ ...eligibleHeading, allow_writeoffs }, permissionId)).toBe('unavailable');
  });

  it.each(['0', ' ', 'unknown'])('closes entry for the invalid owning business unit %j', (business_unit_id) => {
    const heading = {
      ...eligibleHeading,
      business_unit_summary: { ...eligibleHeading.business_unit_summary, business_unit_id },
    };
    expect(service.getDecision(heading, permissionId)).toBe('unavailable');
  });

  it.each(['account_status_reference', 'payment_state_summary', 'business_unit_summary'] as const)(
    'closes entry when the response omits %s',
    (key) => {
      const heading: Partial<IOpalFinesAccountDefendantDetailsHeader> = { ...eligibleHeading };
      delete heading[key];
      expect(service.getDecision(heading as IOpalFinesAccountDefendantDetailsHeader, permissionId)).toBe('unavailable');
    },
  );

  it.each([0, 1, Number.NaN])('closes entry for the balance %s', (account_balance) => {
    const heading = {
      ...eligibleHeading,
      payment_state_summary: { ...eligibleHeading.payment_state_summary, account_balance },
    };
    expect(service.getDecision(heading, permissionId)).toBe('unavailable');
  });

  it.each(['CS', 'WO', 'TA', 'TO'])('closes entry for the restricted status %s', (account_status_code) => {
    const heading = {
      ...eligibleHeading,
      account_status_reference: { ...eligibleHeading.account_status_reference, account_status_code },
    };
    expect(service.getDecision(heading, permissionId)).toBe('unavailable');
  });

  it('only exempts TS from the status restriction', () => {
    const heading = {
      ...eligibleHeading,
      account_status_reference: { ...eligibleHeading.account_status_reference, account_status_code: 'TS' },
    };
    expect(service.getDecision(heading, permissionId)).toBe('allowed');

    setGrants(otherBusinessUnitId);
    expect(service.getDecision(heading, permissionId)).toBe('denied');

    heading.payment_state_summary = { ...heading.payment_state_summary, account_balance: 0 };
    expect(service.getDecision(heading, permissionId)).toBe('unavailable');
  });
});

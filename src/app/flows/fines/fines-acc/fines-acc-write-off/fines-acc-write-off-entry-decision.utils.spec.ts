import { FINES_PERMISSIONS } from '@constants/fines-permissions.constant';
import { type IOpalUserBusinessUnitUser } from '@hmcts/opal-frontend-common/services/opal-user-service/interfaces';
import { describe, expect, it } from 'vitest';
import { type IOpalFinesAccountDefendantDetailsHeader } from '../fines-acc-defendant-details/interfaces/fines-acc-defendant-details-header.interface';
import { FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK } from '../fines-acc-defendant-details/mocks/fines-acc-defendant-details-header.mock';
import { getWriteOffEntryDecision } from './fines-acc-write-off-entry-decision.utils';

describe('getWriteOffEntryDecision', () => {
  const ownerId = 77;
  const otherBusinessUnitId = 78;
  const permissionId = FINES_PERMISSIONS['write-off'];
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
  function grantForBusinessUnit(businessUnitId: number): IOpalUserBusinessUnitUser {
    return {
      business_unit_id: businessUnitId,
      business_unit_user_id: String(businessUnitId),
      permissions: [{ permission_id: permissionId, permission_name: 'Write Off' }],
    };
  }

  const owningGrant = grantForBusinessUnit(ownerId);
  const otherGrant = grantForBusinessUnit(otherBusinessUnitId);
  const eligibleEntry = {
    heading: eligibleHeading,
    permissionId,
    releaseEnabled: true,
    businessUnits: [owningGrant],
  };

  it('gives the owning business unit grant precedence', () => {
    expect(getWriteOffEntryDecision({ ...eligibleEntry, businessUnits: [otherGrant] })).toBe('denied');
    expect(getWriteOffEntryDecision({ ...eligibleEntry, businessUnits: [otherGrant, owningGrant] })).toBe('allowed');
  });

  it('requires an explicit Write Off grant', () => {
    const businessUnits = [
      { ...otherGrant, permissions: [{ permission_id: permissionId + 1, permission_name: 'Other' }] },
      { ...owningGrant, permissions: [] },
    ];

    expect(getWriteOffEntryDecision({ ...eligibleEntry, businessUnits })).toBe('unavailable');
    expect(getWriteOffEntryDecision({ ...eligibleEntry, businessUnits: [] })).toBe('unavailable');
    expect(getWriteOffEntryDecision({ ...eligibleEntry, businessUnits: undefined })).toBe('unavailable');
  });

  it.each([undefined, 0, Number.NaN])('closes entry for an unconfirmed permission ID %s', (unknownPermission) => {
    expect(getWriteOffEntryDecision({ ...eligibleEntry, permissionId: unknownPermission })).toBe('unavailable');
  });

  it('closes entry when the release flag is disabled', () => {
    expect(getWriteOffEntryDecision({ ...eligibleEntry, releaseEnabled: false })).toBe('unavailable');
  });

  it.each([false, undefined])('closes entry when the heading eligibility is %s', (allow_writeoffs) => {
    expect(getWriteOffEntryDecision({ ...eligibleEntry, heading: { ...eligibleHeading, allow_writeoffs } })).toBe(
      'unavailable',
    );
  });

  it.each(['0', ' ', 'unknown'])('closes entry for the invalid owning business unit %j', (business_unit_id) => {
    const heading = {
      ...eligibleHeading,
      business_unit_summary: { ...eligibleHeading.business_unit_summary, business_unit_id },
    };
    expect(getWriteOffEntryDecision({ ...eligibleEntry, heading })).toBe('unavailable');
  });

  it.each(['account_status_reference', 'payment_state_summary', 'business_unit_summary'] as const)(
    'closes entry when the response omits %s',
    (key) => {
      const heading: Partial<IOpalFinesAccountDefendantDetailsHeader> = { ...eligibleHeading };
      delete heading[key];
      expect(
        getWriteOffEntryDecision({ ...eligibleEntry, heading: heading as IOpalFinesAccountDefendantDetailsHeader }),
      ).toBe('unavailable');
    },
  );

  it.each([0, 1, Number.NaN])('closes entry for the balance %s', (account_balance) => {
    const heading = {
      ...eligibleHeading,
      payment_state_summary: { ...eligibleHeading.payment_state_summary, account_balance },
    };
    expect(getWriteOffEntryDecision({ ...eligibleEntry, heading })).toBe('unavailable');
  });

  it.each(['CS', 'WO', 'TA', 'TO'])('closes entry for the restricted status %s', (account_status_code) => {
    const heading = {
      ...eligibleHeading,
      account_status_reference: { ...eligibleHeading.account_status_reference, account_status_code },
    };
    expect(getWriteOffEntryDecision({ ...eligibleEntry, heading })).toBe('unavailable');
  });

  it('only exempts TS from the status restriction', () => {
    const heading = {
      ...eligibleHeading,
      account_status_reference: { ...eligibleHeading.account_status_reference, account_status_code: 'TS' },
    };
    const transferredAccount = { ...eligibleEntry, heading };

    expect(getWriteOffEntryDecision(transferredAccount)).toBe('allowed');
    expect(getWriteOffEntryDecision({ ...transferredAccount, businessUnits: [otherGrant] })).toBe('denied');
    expect(
      getWriteOffEntryDecision({
        ...transferredAccount,
        businessUnits: [otherGrant],
        heading: { ...heading, payment_state_summary: { ...heading.payment_state_summary, account_balance: 0 } },
      }),
    ).toBe('unavailable');
  });
});

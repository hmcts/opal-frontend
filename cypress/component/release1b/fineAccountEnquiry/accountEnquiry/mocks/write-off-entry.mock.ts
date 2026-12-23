import { USER_STATE_MOCK_PERMISSION_BU77 } from '../../../../CommonIntercepts/CommonUserState.mocks';
import { DEFENDANT_HEADER_MOCK } from './defendant_details_mock';

const WRITE_OFF_GRANT = { permission_id: 29, permission_name: 'Write Off' };

export type TWriteOffGrant = 'owning' | 'other' | 'none';

export const WRITE_OFF_ACCOUNT_HEADER_MOCK = {
  ...DEFENDANT_HEADER_MOCK,
  allow_writeoffs: true,
  payment_state_summary: { ...DEFENDANT_HEADER_MOCK.payment_state_summary, account_balance: -15 },
};

export const WRITE_OFF_HEADING_NOT_FOUND_MOCK = {
  title: 'Entity Not Found',
  status: 404,
  detail: 'The requested entity could not be found',
  retriable: false,
};

export const buildWriteOffUserState = (grant: TWriteOffGrant) => {
  const userState = structuredClone(USER_STATE_MOCK_PERMISSION_BU77);

  if (grant === 'owning') {
    userState.business_unit_users[0].permissions.push(WRITE_OFF_GRANT);
  }
  if (grant === 'other') {
    userState.business_unit_users.push({
      business_unit_id: 78,
      business_unit_user_id: 'write-off-test-other-unit',
      permissions: [WRITE_OFF_GRANT],
    });
  }

  return userState;
};

import { FINES_PERMISSIONS } from '@constants/fines-permissions.constant';
import { OPAL_USER_STATE_MOCK } from '@hmcts/opal-frontend-common/services/opal-user-service/mocks';
import { FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK } from '../../fines-acc-defendant-details/mocks/fines-acc-defendant-details-header.mock';

const accountHeading = {
  ...FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK,
  allow_writeoffs: true,
  payment_state_summary: { ...FINES_ACC_DEFENDANT_DETAILS_HEADER_MOCK.payment_state_summary, account_balance: -10 },
  version: '"7"',
};

export const FINES_ACC_WRITE_OFF_ENTRY_MOCK = {
  accountHeading,
  userState: {
    ...OPAL_USER_STATE_MOCK,
    business_unit_users: [
      {
        business_unit_id: Number(accountHeading.business_unit_summary.business_unit_id),
        business_unit_user_id: '1',
        permissions: [{ permission_id: FINES_PERMISSIONS['write-off'], permission_name: 'Write Off' }],
      },
    ],
  },
};

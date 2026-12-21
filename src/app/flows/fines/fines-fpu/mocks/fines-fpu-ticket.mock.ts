import { FINES_MAC_PAYLOAD_ADD_ACCOUNT_FIXED_PENALTY_MOCK } from '../../fines-mac/services/fines-mac-payload/mocks/fines-mac-payload-add-account-fixed-penalty.mock';
import { IFinesFpuTicket } from '../interfaces/fines-fpu-ticket.interface';

/** Failed VPFPO ticket as returned by GET, with all labels present in the snapshot. */
export const FINES_FPU_TICKET_MOCK = {
  ...FINES_MAC_PAYLOAD_ADD_ACCOUNT_FIXED_PENALTY_MOCK,
  draft_account_id: 102,
  business_unit_id: 78,
  account_status: 'Publishing Failed',
  status_message: 'Duplicate ticket',
  account_status_date: '2026-05-05T09:00:00Z',
  account_snapshot: {
    defendant_name: 'EXAMPLE, Alex',
    business_unit_name: 'Example unit',
    date_of_birth: '',
    created_date: '2026-05-05',
    account_type: 'Fixed Penalty',
    submitted_by: '',
    submitted_by_name: '',
  },
  account: {
    ...FINES_MAC_PAYLOAD_ADD_ACCOUNT_FIXED_PENALTY_MOCK.account,
    enforcement_court_id: null,
    offences: [],
    defendant: {
      ...FINES_MAC_PAYLOAD_ADD_ACCOUNT_FIXED_PENALTY_MOCK.account.defendant,
      title: 'Mr',
      forenames: 'Alex',
      surname: 'Example',
    },
  },
  timeline_data: [
    { status: 'Publishing Failed', status_date: '2026-05-05', username: 'System', reason_text: 'Duplicate ticket' },
  ],
  version: '"1"',
} satisfies IFinesFpuTicket;

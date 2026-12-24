import { IOpalFinesUpdateMinorCreditorAccountPayload } from '../interfaces/opal-fines-update-minor-creditor-account-payload.interface';

export const OPAL_FINES_MINOR_CREDITOR_UPDATE_PAYLOAD_MOCK: IOpalFinesUpdateMinorCreditorAccountPayload = {
  party_details: {
    party_id: '99000000000900',
    organisation_flag: true,
    organisation_details: {
      organisation_name: 'Minor Creditor Test Ltd',
      organisation_aliases: null,
    },
    individual_details: null,
  },
  address: {
    address_line_1: '10 Swift Lane',
    address_line_2: null,
    address_line_3: null,
    address_line_4: null,
    address_line_5: null,
    postcode: 'RG1 1ET',
  },
  payment: {
    account_name: 'Test Account',
    sort_code: '112233',
    account_number: '12345678',
    account_reference: 'REF',
  },
  pay_by_bacs: { pay_by_bacs: true },
};

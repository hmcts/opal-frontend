export const FINES_SUSPENSE_ITEM_HISTORY_DETAILS_MOCK = {
  payment: {
    received_from: 'Defendant',
    payment_method: 'CT',
    payment_source: { payment_source: 'ALLPAY' },
    payment_reference: 'Payment reference',
  },
  payer: {
    payer_type: 'Individual',
    defendant_details: null,
    payer_name: 'Mr John Smith',
    payer_address: '12 High Street, Town',
  },
  party: {
    organisation_flag: false,
    organisation_details: null,
    individual_details: { title: 'Mr', forenames: 'John', surname: 'Smith' },
  },
  address: {
    address_line_1: '12 High Street',
    address_line_2: 'Town',
    address_line_3: null,
    address_line_4: null,
    address_line_5: null,
    postcode: 'AA1 1AA',
  },
  creditor: {
    creditor_account_id: 123,
    creditor_account_type_reference: { creditor_account_type: 'MN', creditor_account_display_name: 'Minor Creditor' },
    major_creditor_name: null,
    minor_creditor_organisation_flag: false,
    individual_name: { forenames: 'John', surname: 'Smith' },
    company_name: null,
  },
} as const;

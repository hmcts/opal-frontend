import { describe, expect, it } from 'vitest';
import { OpalFinesSuspenseItemHistoryDetails } from '@services/fines/opal-fines-service/types/opal-fines-suspense-item-history-details.type';
import { OPAL_FINES_SOURCE_MAPPINGS_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-source-mappings.mock';
import { FINES_SUSPENSE_ITEM_HISTORY_MOCK } from '../mocks/fines-suspense-item-history.mock';
import { FINES_SUSPENSE_ITEM_HISTORY_DETAILS_MOCK as DATA } from '../mocks/fines-suspense-item-history-details.mock';
import { TestBed } from '@angular/core/testing';
import { FinesSuspenseItemHistoryDetailsService } from './fines-suspense-item-history-details.service';

const format = (details: OpalFinesSuspenseItemHistoryDetails | null, code = 'UN') =>
  TestBed.inject(FinesSuspenseItemHistoryDetailsService).formatTransactionDetails(
    {
      ...FINES_SUSPENSE_ITEM_HISTORY_MOCK.suspense_transactions[0],
      transaction_type: { transaction_type_code: code, transaction_type_display_name: 'Returned type' },
      details,
    },
    OPAL_FINES_SOURCE_MAPPINGS_MOCK,
  );

describe('FinesSuspenseItemHistoryDetailsService', () => {
  it('formats manual payer details in the specified order with source display names', () => {
    expect(format({ payment_details: DATA.payment, payer_details: DATA.payer }, 'OF')).toBe(
      'Manual payment | Received from: Defendant | Method: CT | Source: allpay | Reference: Payment reference | Payer: Individual | Mr John Smith | 12 High Street, Town',
    );
  });

  it.each(['OF', 'FA', 'MS'])('supports the manual payer description for %s', (code) => {
    expect(
      format(
        {
          payment_details: DATA.payment,
          payer_details: { ...DATA.payer, payer_type: 'Organisation', payer_name: 'Acme Ltd' },
        },
        code,
      ),
    ).toContain('Payer: Company | Acme Ltd');
  });

  it.each(['PO', 'CQ'] as const)('shows a reference but no source for payment method %s', (payment_method) => {
    expect(
      format({ payment_details: { ...DATA.payment, payment_method }, relevant_details: 'Investigate payer' }),
    ).toBe(
      `Manual payment | Received from: Defendant | Method: ${payment_method} | Reference: Payment reference | Investigate payer`,
    );
  });

  it('omits source and reference for cash and displays Third Party using the specified wording', () => {
    expect(
      format({
        payment_details: { ...DATA.payment, payment_method: 'NC', received_from: 'Third Party' },
        relevant_details: null,
      }),
    ).toBe('Manual payment | Received from: 3rd party | Method: NC');
  });

  it('allows nullable manual payment information without printing null or empty separators', () => {
    expect(
      format(
        {
          payment_details: { ...DATA.payment, received_from: null, payment_source: null, payment_reference: null },
          payer_details: null,
        },
        'OF',
      ),
    ).toBe('Manual payment | Method: CT');
  });

  it.each(['CF', 'OC'])('includes the court fee code and Applicant for %s', (code) => {
    expect(
      format(
        {
          court_fee_code: 'C04.1',
          payment_details: { ...DATA.payment, received_from: 'Applicant' },
          payer_details: DATA.payer,
        },
        code,
      ),
    ).toBe(
      'Manual payment | Court fee code: C04.1 | Received from: Applicant | Method: CT | Source: allpay | Reference: Payment reference | Payer: Individual | Mr John Smith | 12 High Street, Town',
    );
  });

  it('uses linked defendant name and address when the payer is a defendant', () => {
    expect(
      format(
        {
          payment_details: DATA.payment,
          payer_details: {
            ...DATA.payer,
            payer_name: null,
            payer_address: null,
            defendant_details: {
              party_details: {
                ...DATA.party,
                party_id: '1',
                individual_details: {
                  ...DATA.party.individual_details,
                  date_of_birth: null,
                  age: null,
                  national_insurance_number: null,
                  individual_aliases: null,
                },
              },
              address: DATA.address,
            },
          },
        },
        'OF',
      ),
    ).toContain('Payer: Individual | Mr John Smith | 12 High Street, Town, AA1 1AA');
  });

  it('formats an organisation payer linked to a defendant without individual details', () => {
    expect(
      format(
        {
          payment_details: DATA.payment,
          payer_details: {
            ...DATA.payer,
            payer_type: 'Organisation',
            defendant_details: {
              party_details: {
                party_id: '1',
                organisation_flag: true,
                organisation_details: { organisation_name: 'Acme Ltd', organisation_aliases: null },
              },
              address: DATA.address,
            },
          },
        },
        'OF',
      ),
    ).toContain('Payer: Company | Acme Ltd | 12 High Street, Town, AA1 1AA');
  });

  it('preserves the entered originator reference for an unidentified auto payment', () => {
    expect(format({ originator_reference: '0012345AS', defendant_account_number: 123, payment_source: 'DWP' })).toBe(
      'Auto payment | Account number: 0012345AS | Source: DWP/AEA',
    );
  });

  it('uses the returned defendant account number for a fines overpayment', () => {
    expect(
      format(
        {
          originator_reference: 'Ignored original reference',
          defendant_account_number: 123,
          payment_source: 'NATWEST',
        },
        'OF',
      ),
    ).toBe('Auto payment | Account number: 123 | Source: NatWest');
  });

  it('does not invent values for nullable auto payment fields and retains an unmapped source code', () => {
    expect(format({ originator_reference: null, defendant_account_number: null, payment_source: null })).toBe(
      'Auto payment',
    );
    expect(format({ originator_reference: '', defendant_account_number: null, payment_source: 'NEW_SOURCE' })).toBe(
      'Auto payment | Source: NEW_SOURCE',
    );
  });

  it.each(['XF', 'RP'])('formats a defendant transfer or repayment for %s', (code) => {
    expect(format({ defendant_account_number: 123, defendant_name: DATA.party }, code)).toBe(
      'Defendant: 123 | Mr John Smith',
    );
    expect(
      format(
        {
          defendant_account_number: 123,
          defendant_name: {
            ...DATA.party,
            organisation_flag: true,
            organisation_details: { organisation_name: 'Acme Ltd' },
          },
        },
        code,
      ),
    ).toBe('Defendant: 123 | Acme Ltd');
  });

  it('handles nullable party-name parts without printing placeholders', () => {
    expect(
      format(
        {
          defendant_account_number: 123,
          defendant_name: { ...DATA.party, individual_details: { title: null, forenames: null, surname: 'Smith' } },
        },
        'XF',
      ),
    ).toBe('Defendant: 123 | Smith');
    expect(
      format({ defendant_account_number: 123, defendant_name: { ...DATA.party, individual_details: null } }, 'XF'),
    ).toBe('Defendant: 123');
    expect(
      format({ defendant_account_number: 123, defendant_name: { ...DATA.party, organisation_flag: true } }, 'XF'),
    ).toBe('Defendant: 123');
  });

  it.each(['Pay by Cheque', 'Pay by BACS'] as const)(
    'formats individual third-party repayment by %s',
    (creditor_payment_method) => {
      expect(
        format(
          {
            creditor_account_number: '25000083L',
            creditor_summary: DATA.creditor,
            creditor_address: DATA.address,
            creditor_payment_method,
          },
          'RP',
        ),
      ).toBe(
        `Creditor type: Individual | John Smith | 12 High Street, Town, AA1 1AA | ${creditor_payment_method === 'Pay by Cheque' ? 'Pay by cheque' : 'Pay by BACS'} | Minor creditor: 25000083L`,
      );
    },
  );

  it('omits empty address lines without leaving extra commas', () => {
    expect(
      format(
        {
          creditor_account_number: '25000083L',
          creditor_summary: DATA.creditor,
          creditor_address: {
            ...DATA.address,
            address_line_2: '',
            address_line_3: '   ',
          },
          creditor_payment_method: 'Pay by BACS',
        },
        'RP',
      ),
    ).toBe(
      'Creditor type: Individual | John Smith | 12 High Street, AA1 1AA | Pay by BACS | Minor creditor: 25000083L',
    );
  });

  it('formats organisation creditor details', () => {
    expect(
      format(
        {
          creditor_account_number: '25000083L',
          creditor_summary: {
            ...DATA.creditor,
            minor_creditor_organisation_flag: true,
            company_name: { organisation_name: 'Acme Ltd' },
          },
          creditor_address: DATA.address,
          creditor_payment_method: 'Pay by BACS',
        },
        'RP',
      ),
    ).toContain('Creditor type: Company | Acme Ltd | 12 High Street, Town, AA1 1AA');
  });

  it('handles nullable creditor names and major creditor names', () => {
    const repay = {
      creditor_account_number: '25000083L',
      creditor_summary: DATA.creditor,
      creditor_address: DATA.address,
      creditor_payment_method: 'Pay by BACS' as const,
    };
    expect(format({ ...repay, creditor_summary: { ...DATA.creditor, individual_name: null } }, 'RP')).toContain(
      'Creditor type: Individual | 12 High Street',
    );
    expect(
      format({ ...repay, creditor_summary: { ...DATA.creditor, minor_creditor_organisation_flag: true } }, 'RP'),
    ).toContain('Creditor type: Company | 12 High Street');
    expect(
      format(
        {
          ...repay,
          creditor_summary: {
            ...DATA.creditor,
            minor_creditor_organisation_flag: null,
            major_creditor_name: 'Major creditor',
          },
        },
        'RP',
      ),
    ).toContain('Major creditor | 12 High Street');
  });

  it('formats adjustments with the defendant, imposition and creditor details', () => {
    expect(
      format(
        {
          defendant_account_number: 123,
          defendant_name: DATA.party,
          imposition_id: 456,
          creditor_summary: DATA.creditor,
          creditor_address: DATA.address,
        },
        'IN',
      ),
    ).toBe(
      'Defendant: 123 | Mr John Smith | Imposition: 456 | Creditor type: Individual | John Smith | 12 High Street, Town, AA1 1AA',
    );
  });

  it('preserves a supplied reversal description and handles an empty one', () => {
    expect(format({ reversal_description: 'Dishonoured cheque' }, 'RV')).toBe('Dishonoured cheque');
    expect(format({ reversal_description: '' }, 'RV')).toBeNull();
  });

  it.each(['CC', 'FB', 'DQ', 'XP'])('does not invent a Details formatter for %s', (code) => {
    expect(format({ reversal_description: 'Ignored' }, code)).toBeNull();
  });

  it('returns no description when transaction Details are null', () => {
    expect(format(null)).toBeNull();
  });

  it('leaves unsupported creditor-only Details unformatted', () => {
    expect(
      format(
        { creditor_account_number: '25000083L', creditor_summary: DATA.creditor, creditor_address: DATA.address },
        'OTHER',
      ),
    ).toBeNull();
  });
});

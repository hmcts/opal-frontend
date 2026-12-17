import { describe, expect, it } from 'vitest';
import {
  HistoryTransformationService,
  THistoryDetailsRawItem,
} from '@hmcts/opal-frontend-common/services/history-transformation-service';
import { UtilsService } from '@hmcts/opal-frontend-common/services/utils-service';
import { OPAL_FINES_SOURCE_MAPPINGS_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-source-mappings.mock';
import { FINES_SUSPENSE_ITEM_HISTORY_MOCK } from '../mocks/fines-suspense-item-history.mock';
import { FINES_SUSPENSE_ITEM_HISTORY_DETAILS_MOCK as DATA } from '../mocks/fines-suspense-item-history-details.mock';
import { TestBed } from '@angular/core/testing';
import { mapSuspenseHistory } from './fines-suspense-item-history.utils';

const format = (details: unknown, code = 'UN') => {
  const [row] = mapSuspenseHistory(
    {
      suspense_transactions: [
        {
          ...FINES_SUSPENSE_ITEM_HISTORY_MOCK.suspense_transactions[0],
          transaction_type: { transaction_type_code: code, transaction_type_display_name: 'Returned type' },
          details,
        },
      ],
    },
    OPAL_FINES_SOURCE_MAPPINGS_MOCK,
    TestBed.inject(HistoryTransformationService),
    TestBed.inject(UtilsService),
  );
  return row.details === null ? null : row.Details;
};

describe('suspense history details transformation', () => {
  it('formats backend manual payer details without a defendant link in the specified order', () => {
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

  it('allows nullable manual information and an omitted payment source from the backend', () => {
    const details: THistoryDetailsRawItem = JSON.parse(`{
      "payment_details": { "received_from": null, "payment_method": "CT", "payment_reference": null },
      "payer_details": null
    }`);

    expect(format(details, 'OF')).toBe('Manual payment | Method: CT');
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

  it('keeps a named payer when the backend returns a null payer address', () => {
    expect(
      format(
        {
          payment_details: DATA.payment,
          payer_details: { ...DATA.payer, payer_address: null },
        },
        'OF',
      ),
    ).toBe(
      'Manual payment | Received from: Defendant | Method: CT | Source: allpay | Reference: Payment reference | Payer: Individual | Mr John Smith',
    );
  });

  it('preserves the entered originator reference for an unidentified auto payment', () => {
    expect(format({ originator_reference: '0012345AS', payment_source: 'DWP' })).toBe(
      'Auto payment | Account number: 0012345AS | Source: DWP/AEA',
    );
  });

  it('uses the returned defendant account number for a fines overpayment', () => {
    expect(
      format(
        {
          defendant_account_number: 123,
          payment_source: 'NATWEST',
        },
        'OF',
      ),
    ).toBe('Auto payment | Account number: 123 | Source: NatWest');
  });

  it('allows a null auto payment source and retains an unmapped source code', () => {
    expect(format({ originator_reference: '0012345AS', payment_source: null })).toBe(
      'Auto payment | Account number: 0012345AS',
    );
    expect(format({ originator_reference: '0012345AS', payment_source: 'NEW_SOURCE' })).toBe(
      'Auto payment | Account number: 0012345AS | Source: NEW_SOURCE',
    );
  });

  it('preserves the backend zero account number for an auto overpayment with a null source', () => {
    expect(format({ defendant_account_number: 0, payment_source: null }, 'OF')).toBe(
      'Auto payment | Account number: 0',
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
            party_id: DATA.party.party_id,
            organisation_flag: true,
            organisation_details: { organisation_name: 'Acme Ltd' },
          },
        },
        code,
      ),
    ).toBe('Defendant: 123 | Acme Ltd');
  });

  it('handles nullable individual-name parts without printing placeholders', () => {
    expect(
      format(
        {
          defendant_account_number: 123,
          defendant_name: { ...DATA.party, individual_details: { title: null, forenames: null, surname: 'Smith' } },
        },
        'XF',
      ),
    ).toBe('Defendant: 123 | Smith');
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

  it.each([
    [
      'unused creditor address fields are omitted',
      { address_line_1: '12 High Street', postcode: 'AA1 1AA' },
      '12 High Street, AA1 1AA',
    ],
    ['only the creditor postcode is returned', { postcode: 'AA1 1AA' }, 'AA1 1AA'],
  ])('formats the backend response when %s', (_, address, expectedAddress) => {
    const details: THistoryDetailsRawItem = JSON.parse(`{
      "creditor_account_number": "25000083L",
      "creditor_summary": {
        "creditor_account_id": 123,
        "creditor_account_type_reference": {
          "creditor_account_type": "MN", "creditor_account_display_name": "Minor Creditor"
        },
        "major_creditor_name": null,
        "minor_creditor_organisation_flag": false,
        "individual_name": { "forenames": "John", "surname": "Smith" },
        "company_name": null
      },
      "creditor_address": ${JSON.stringify(address)},
      "creditor_payment_method": "Pay by BACS"
    }`);

    expect(format(details, 'RP')).toBe(
      `Creditor type: Individual | John Smith | ${expectedAddress} | Pay by BACS | Minor creditor: 25000083L`,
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

  it('keeps the transfer-to-HMCTS/Other exclusion', () => {
    expect(format({ reversal_description: 'Ignored' }, 'XP')).toBeNull();
  });

  it.each(['Dishonoured Cheque', 'Dishonoured payment'])(
    'preserves the returned reversal description "%s"',
    (description) => {
      expect(format({ reversal_description: description }, 'DQ')).toBe(description);
    },
  );

  it('returns no description when transaction Details are null', () => {
    expect(format(null)).toBeNull();
  });

  it.each(['CC', 'FB'])('formats individual creditor Details for %s', (code) => {
    expect(
      format(
        { creditor_account_number: '25000083L', creditor_summary: DATA.creditor, creditor_address: DATA.address },
        code,
      ),
    ).toBe('Creditor type: Individual | John Smith | 12 High Street, Town, AA1 1AA | Minor creditor: 25000083L');
  });

  it.each(['CC', 'FB'])('formats organisation creditor Details for %s', (code) => {
    expect(
      format(
        {
          creditor_account_number: '25000083L',
          creditor_summary: {
            ...DATA.creditor,
            minor_creditor_organisation_flag: true,
            individual_name: null,
            company_name: { organisation_name: 'Example Creditor Ltd' },
          },
          creditor_address: DATA.address,
        },
        code,
      ),
    ).toBe('Creditor type: Company | Example Creditor Ltd | 12 High Street, Town, AA1 1AA | Minor creditor: 25000083L');
  });

  it.each([
    ['MJ', 'Major Creditor', 'Example Major Creditor', 'Example Major Creditor | '],
    ['CF', 'Central Fund', null, ''],
  ] as const)('formats %s creditor Details using the generic account label', (type, displayName, name, prefix) => {
    expect(
      format(
        {
          creditor_account_number: 'EXAMPLE-ACCOUNT',
          creditor_summary: {
            ...DATA.creditor,
            creditor_account_type_reference: {
              creditor_account_type: type,
              creditor_account_display_name: displayName,
            },
            major_creditor_name: name,
            minor_creditor_organisation_flag: null,
            individual_name: null,
            company_name: null,
          },
          creditor_address: DATA.address,
        },
        'FB',
      ),
    ).toBe(`${prefix}12 High Street, Town, AA1 1AA | Account number: EXAMPLE-ACCOUNT`);
  });
  it.each(['XP', 'RV', 'DQ', 'UN'])('keeps absent details empty for the known event %s', (code) => {
    expect(format(null, code)).toBeNull();
  });

  it.each([
    [{ reversal_description: 'Returned explanation' }, 'Returned explanation'],
    [{ relevant_details: 'Investigate this entry' }, 'Investigate this entry'],
    [{ unfamiliar: { nested: 'Not a display field' } }, 'Returned type'],
    [{ reversal_description: { nested: 'Unknown structure' } }, 'Returned type'],
    [{ reversal_description: '   ', relevant_details: '' }, 'Returned type'],
    [null, 'Returned type'],
  ])('falls back for an unknown event with details %j', (details, expected) => {
    expect(format(details, 'NEW')).toBe(expected);
  });

  it('uses the event name for an unfamiliar layout of a known event', () => {
    expect(format({ new_layout: { value: 'unrecognised' } }, 'RP')).toBe('Returned type');
  });

  it('omits missing nested values while preserving zero account and imposition identifiers', () => {
    expect(
      format(
        {
          defendant_account_number: 0,
          defendant_name: null,
          imposition_id: 0,
          creditor_summary: null,
          creditor_address: null,
        },
        'IN',
      ),
    ).toBe('Defendant: 0 | Imposition: 0');
  });
  it('uses the event name when a known transaction returns scalar details', () => {
    expect(format('Unstructured response', 'RP')).toBe('Returned type');
  });
});

import { describe, expect, it } from 'vitest';
import { IFinesFpuPublishedDraftAccount } from '../../interfaces/fines-fpu-published-draft-account.interface';
import { FINES_FPU_PAYLOAD_DRAFT_ACCOUNT_SUMMARY_MOCK } from '../mocks/fines-fpu-payload.mock';
import { mapFinesFpuPublishedAccounts } from './fines-fpu-payload-map-published-accounts.utils';

const publishedDraft: IFinesFpuPublishedDraftAccount = {
  ...FINES_FPU_PAYLOAD_DRAFT_ACCOUNT_SUMMARY_MOCK,
  draft_account_id: 83,
  account_id: 103,
  account_number: 'TEST0103',
  account_status: 'Published',
  account_snapshot: {
    ...FINES_FPU_PAYLOAD_DRAFT_ACCOUNT_SUMMARY_MOCK.account_snapshot,
    defendant_name: 'Example, Alex',
    ticket_number: 'TEST-FP-083',
    defendant_type: 'pgToPay',
    date_of_birth: '2001-03-04',
    address_line_1: 'Test Building',
    business_unit_name: 'East Example',
    amount_imposed: 0,
  },
};

describe('mapFinesFpuPublishedAccounts', () => {
  it('maps the published account link, displayed fields and a zero amount', () => {
    expect(mapFinesFpuPublishedAccounts([publishedDraft])).toEqual([
      {
        draftAccountId: 83,
        Account: 'TEST0103',
        accountRoute: '/fines/account/defendant/103/details',
        Name: 'EXAMPLE, Alex',
        'Ticket number': 'TEST-FP-083',
        Defendant: 'Adult or youth with parent or guardian to pay',
        'Date of birth': '2001-03-04',
        'Address line 1': 'Test Building',
        'Business unit': 'East Example',
        Imposed: 0,
      },
    ]);
  });

  it('maps missing account and snapshot data to null display fields', () => {
    const draft = { ...publishedDraft, account_id: null, account_number: undefined, account_snapshot: null };

    expect(mapFinesFpuPublishedAccounts([draft])).toEqual([
      {
        draftAccountId: 83,
        Account: null,
        accountRoute: null,
        Name: null,
        'Ticket number': null,
        Defendant: null,
        'Date of birth': null,
        'Address line 1': null,
        'Business unit': null,
        Imposed: null,
      },
    ]);
  });

  it.each(['Adult', 'Youth', 'Additional defendant type', 'constructor'])(
    'preserves the returned defendant type %s',
    (type) => {
      const draft = {
        ...publishedDraft,
        account_snapshot: {
          ...FINES_FPU_PAYLOAD_DRAFT_ACCOUNT_SUMMARY_MOCK.account_snapshot,
          defendant_type: type,
        },
      };

      expect(mapFinesFpuPublishedAccounts([draft])[0].Defendant).toBe(type);
    },
  );

  it('formats the surname in an individual snapshot with a DOB and no defendant type', () => {
    const draft = {
      ...publishedDraft,
      account_snapshot: {
        ...FINES_FPU_PAYLOAD_DRAFT_ACCOUNT_SUMMARY_MOCK.account_snapshot,
        defendant_name: 'Example, Alex',
        date_of_birth: '2000-02-12',
      },
    };

    expect(mapFinesFpuPublishedAccounts([draft])[0].Name).toBe('EXAMPLE, Alex');
  });

  it.each(['company', undefined])(
    'preserves company account names with commas when the type is %s',
    (defendantType) => {
      const draft = {
        ...publishedDraft,
        account_snapshot: {
          ...FINES_FPU_PAYLOAD_DRAFT_ACCOUNT_SUMMARY_MOCK.account_snapshot,
          defendant_type: defendantType,
          defendant_name: 'Example, Services Ltd',
        },
      };

      expect(mapFinesFpuPublishedAccounts([draft])[0].Name).toBe('Example, Services Ltd');
    },
  );
});

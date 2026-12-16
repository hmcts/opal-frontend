import { IOpalFinesDraftAccountsSummary } from '@services/fines/opal-fines-service/interfaces/opal-fines-draft-accounts-summary.interface';

export interface IFinesFpuPublishedDraftAccount extends Omit<
  IOpalFinesDraftAccountsSummary,
  'account_snapshot' | 'account_number'
> {
  account_number?: string | null;
  account_snapshot?:
    | (IOpalFinesDraftAccountsSummary['account_snapshot'] & {
        ticket_number?: string | null;
        defendant_type?: string | null;
        address_line_1?: string | null;
        amount_imposed?: number | null;
      })
    | null;
}

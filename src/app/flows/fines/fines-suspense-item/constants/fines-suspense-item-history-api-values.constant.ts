const referenceMethods: readonly string[] = ['PO', 'CQ', 'CT'];

export const FINES_SUSPENSE_ITEM_HISTORY_API_VALUES = {
  types: { transferOther: 'XP' },
  transactionTypes: [
    'OF',
    'FA',
    'MS',
    'UN',
    'CF',
    'OC',
    'XF',
    'XP',
    'RP',
    'RV',
    'DQ',
    'IN',
    'CC',
    'FB',
  ] as readonly string[],
  historyItemTypes: { transaction: 'transaction', note: 'note' },
  methods: { creditTransfer: 'CT', withReference: referenceMethods },
  receivedFrom: { thirdParty: 'Third Party' },
  payer: { organisation: 'Organisation' },
  paymentMethod: { cheque: 'Pay by Cheque' },
} as const;

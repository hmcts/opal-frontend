const excludedTypes: readonly string[] = ['CC', 'FB', 'DQ'];
const referenceMethods: readonly string[] = ['PO', 'CQ', 'CT'];

export const FINES_SUSPENSE_ITEM_HISTORY_API_VALUES = {
  excludedTypes,
  types: { unidentified: 'UN', transferOther: 'XP' },
  methods: { creditTransfer: 'CT', withReference: referenceMethods },
  receivedFrom: { thirdParty: 'Third Party' },
  payer: { organisation: 'Organisation' },
  paymentMethod: { cheque: 'Pay by Cheque' },
} as const;

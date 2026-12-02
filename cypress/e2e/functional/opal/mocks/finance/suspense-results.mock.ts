/** Observed summary contract: HTTP 200 with null fields means no matching item. */
export const SUSPENSE_RESULTS_MOCK = {
  emptySummary: {
    balance: null,
    business_unit_details: null,
    created_date: null,
    suspense_item_id: null,
    suspense_item_number: null,
    suspense_item_type: null,
  },
  permittedLookups: ['73/987654321', '73/987654322'],
} as const;

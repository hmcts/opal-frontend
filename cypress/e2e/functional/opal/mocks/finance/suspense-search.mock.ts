/** Synthetic HTTP responses, independent of manually inserted local database records. */
interface SuspenseSummaryFixture {
  balance: string;
  business_unit_details: { business_unit_id: number; business_unit_name: string };
  created_date: string;
  suspense_item_id: number;
  suspense_item_number: string;
  suspense_item_type: { item_type: string; item_type_display_name: string };
}

const buildSummary = (
  businessUnitId: number,
  businessUnitName: string,
  reference: string,
  itemId: number,
  balance: string,
): SuspenseSummaryFixture => ({
  balance,
  business_unit_details: { business_unit_id: businessUnitId, business_unit_name: businessUnitName },
  created_date: '2026-12-01T10:00:00',
  suspense_item_id: itemId,
  suspense_item_number: reference,
  suspense_item_type: { item_type: 'UN', item_type_display_name: 'Unidentified' },
});

export const SUSPENSE_SEARCH_SUMMARIES: Readonly<Record<string, SuspenseSummaryFixture>> = {
  '26/1234': buildSummary(26, 'Hertfordshire', '1234', 1001, '150.00'),
  '47/1234': buildSummary(47, 'Bristol', '1234', 1002, '175.00'),
  '73/1234': buildSummary(73, 'West London', '1234', 1003, '125.00'),
  '77/1234': buildSummary(77, 'Camberwell Green', '1234', 1004, '375.00'),
  '77/1234567': buildSummary(77, 'Camberwell Green', '1234567', 1005, '250.00'),
};

const historyById = Object.fromEntries(
  Object.values(SUSPENSE_SEARCH_SUMMARIES).map(
    (summary) =>
      [
        summary.suspense_item_id,
        {
          business_unit_id: summary.business_unit_details.business_unit_id,
          suspense_item_id: summary.suspense_item_id,
          suspense_transactions: [],
          suspense_notes: [],
        },
      ] as const,
  ),
);

export const SUSPENSE_SEARCH_RESULTS_MOCK = {
  historyById,
  sourceMappings: [],
};

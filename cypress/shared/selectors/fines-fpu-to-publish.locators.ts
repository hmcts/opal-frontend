export const FinesFpuToPublishLocators = {
  heading: 'h2',
  table: 'table',
  rows: 'table tbody tr',
  selectAll: '#fines-fpu-select-business-units',
  businessUnitCheckbox: (businessUnitId: number): string => `#fines-fpu-business-unit-${businessUnitId}`,
  businessUnitName: (businessUnitId: number): string => `#fines-fpu-business-unit-name-${businessUnitId}`,
  businessUnitTicketCount: (businessUnitId: number): string =>
    `#fines-fpu-business-unit-ticket-count-${businessUnitId}`,
} as const;

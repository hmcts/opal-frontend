/**
 * Checks the creation schema shared by banking-interface flag-on and flag-off journeys.
 * Feature-flag behaviour itself is covered by the payload service and component tests.
 * @param body - Captured draft account creation request body.
 */
export function assertDraftAccountCreateContract(body: Record<string, unknown>): void {
  const { source, ...payload } = body;

  expect(payload).to.have.all.keys('business_unit_id', 'account', 'account_type', 'account_status', 'status_message');
  // Release 1C banking interfaces adds source; earlier releases omit it entirely.
  if ('source' in body) {
    expect(source).to.equal('MAC');
  }
  expect(body).not.to.have.property('source_reference');
}

import { afterEach, chai, describe, expect, it, vi } from 'vitest';
import { AccountDetailsConsolidatedAccountsActions } from './details.consolidated-accounts.actions';

vi.mock('../../../../../support/utils/log.helper', () => ({ createScopedLogger: () => vi.fn() }));
vi.mock('../../../../../support/utils/screenshot', () => ({ captureUatTechnicalEvidenceScreenshot: vi.fn() }));

/**
 * Models command results so routing tests can distinguish returned rows from displayed row order.
 * @param accounts - Child records returned for the parent account.
 * @param displayedNumber - First account number rendered in the table.
 * @returns Spies for intercepted reads and route assertions.
 */
function setupCommands(accounts: Array<{ account_id: number; account_number: string }>, displayedNumber: string) {
  const selected = accounts.find((account) => account.account_number === displayedNumber);
  const link = { attr: () => `/fines/account/defendant/${selected?.account_id}/details#at-a-glance` };
  const ui = { should: vi.fn(), and: vi.fn(), invoke: vi.fn(), click: vi.fn() };
  ui.should.mockReturnValue(ui);
  ui.click.mockReturnValue(ui);
  ui.and.mockImplementation((assertion: unknown) => {
    if (typeof assertion === 'function') assertion(link);
    return ui;
  });
  ui.invoke.mockImplementation((method: string) =>
    method === 'text' ? { then: (callback: (text: string) => void) => callback(displayedNumber) } : ui,
  );
  const locationAssertion = vi.fn();
  const intercept = vi.fn().mockReturnValue({ as: vi.fn() });
  vi.stubGlobal('expect', chai.expect);
  vi.stubGlobal('cy', {
    get: vi.fn((selector: string) =>
      selector === '@loadedConsolidatedAccounts'
        ? { then: (callback: (rows: typeof accounts) => void) => callback(accounts) }
        : ui,
    ),
    wrap: vi.fn().mockReturnValue({ as: vi.fn() }),
    intercept,
    location: vi.fn().mockReturnValue({ should: locationAssertion }),
    wait: vi.fn().mockReturnValue({ its: () => ({ should: vi.fn() }) }),
  });
  return { intercept, locationAssertion };
}

describe('consolidated child account selection', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('opens the first displayed live child even when the response order differs', () => {
    const { intercept, locationAssertion } = setupCommands(
      [
        { account_id: 101, account_number: '26000061C' },
        { account_id: 102, account_number: '26000060B' },
      ],
      '26000060B',
    );

    new AccountDetailsConsolidatedAccountsActions().openFirstChildAtAGlance();

    expect(intercept).toHaveBeenCalledWith('GET', '**/defendant-accounts/102/header-summary');
    expect(intercept).toHaveBeenCalledWith('GET', '**/defendant-accounts/102/at-a-glance');
    expect(locationAssertion).toHaveBeenCalledWith('eq', '/fines/account/defendant/102/details');
    expect(locationAssertion).toHaveBeenCalledWith('eq', '#at-a-glance');
  });

  it('continues opening the existing controlled child record', () => {
    const { locationAssertion } = setupCommands(
      [{ account_id: 99000000990002, account_number: '99009902C' }],
      '99009902C',
    );

    new AccountDetailsConsolidatedAccountsActions().openFirstChildAtAGlance();

    expect(locationAssertion).toHaveBeenCalledWith('eq', '/fines/account/defendant/99000000990002/details');
  });

  it('rejects a displayed child that was not returned for the parent', () => {
    const { intercept } = setupCommands([{ account_id: 102, account_number: '26000060B' }], 'OTHER');

    expect(() => new AccountDetailsConsolidatedAccountsActions().openFirstChildAtAGlance()).toThrow(
      'The first displayed child account was not returned by the consolidated accounts API.',
    );
    expect(intercept).not.toHaveBeenCalled();
  });

  it('rejects a different child from the captured pre-prod account', () => {
    setupCommands([{ account_id: 101, account_number: '26000061C' }], '26000061C');

    expect(() => new AccountDetailsConsolidatedAccountsActions().assertChildAccountNumbers(['26000060B'])).toThrow();
  });
});

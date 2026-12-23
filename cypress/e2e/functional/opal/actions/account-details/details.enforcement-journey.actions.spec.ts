import { afterEach, chai, describe, expect, it, vi } from 'vitest';
import { EnforcementJourneyActions } from './details.enforcement-journey.actions';
import { ACCOUNT_ENQUIRY_ENFORCEMENT_STATUS_ELEMENTS as ENF } from '../../../../../shared/selectors/account-enquiry/account.enquiry.enforcement.locators';

/**
 * Models live reads separately from navigation so persistence requires history loaded after reload.
 * @param historyItems Persisted history returned by the application's tab read.
 * @param historyStatus HTTP status returned by the history endpoint.
 * @returns Recorded command ordering for navigation and live reads.
 */
function setupCommands(
  historyItems: Array<{ type: string; details: { noteText?: string } | null }> = [],
  historyStatus = 200,
) {
  const events: string[] = [];
  const chain = {
    should: vi.fn().mockImplementation(() => chain),
    and: vi.fn().mockImplementation(() => chain),
    click: vi.fn(() => {
      events.push('click');
      return chain;
    }),
    its: vi.fn().mockImplementation(() => chain),
  };
  vi.stubGlobal('expect', chai.expect);
  vi.stubGlobal('cy', {
    get: vi.fn((selector: string) => {
      events.push(`get:${selector}`);
      return selector === '@enforcementJourneyAccountId'
        ? { then: (callback: (id: string) => void) => callback('123') }
        : chain;
    }),
    intercept: vi.fn((_method: string, path: string) => {
      events.push(`intercept:${path}`);
      return { as: vi.fn() };
    }),
    visit: vi.fn(),
    wait: vi.fn((alias: string) => {
      events.push(`wait:${alias}`);
      return {
        ...chain,
        then: (callback: (value: unknown) => void) =>
          callback({
            response: {
              statusCode: alias === '@liveRemovalNoteRead' ? historyStatus : 200,
              body: {
                historyItems,
                defendant_account_id: '123',
                business_unit_summary: {
                  business_unit_id: 36,
                  business_unit_code: '0113',
                  business_unit_name: 'LCIS (South + Mid Glamorgan)',
                },
              },
            },
          }),
      };
    }),
    reload: vi.fn(() => events.push('reload')),
    contains: vi.fn().mockReturnValue(chain),
  });
  return { events };
}

describe('live enforcement journey readiness and note persistence', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('waits for enforcement data before checking the overview', () => {
    const { events } = setupCommands();

    new EnforcementJourneyActions().openAccount();

    expect(events.indexOf('wait:@liveEnforcementOpen')).toBeLessThan(
      events.indexOf(`get:${ENF.enforcementOverviewList}`),
    );
    expect(cy.intercept).toHaveBeenCalledWith('GET', '/opal-fines-service/defendant-accounts/123/enforcement-status');
  });

  it('reloads outside history and observes the normal tab read before checking the persisted note', () => {
    const { events } = setupCommands([{ type: 'Note', details: { noteText: 'Hold no longer required' } }]);

    new EnforcementJourneyActions().assertReloadedRemovalNote('Hold no longer required');
    const reload = events.indexOf('reload');
    const observer = events.indexOf('intercept:/opal-fines-service/defendant-accounts/123/history*');
    expect(events.indexOf(`get:${ENF.tabName}`)).toBeLessThan(reload);
    expect(observer).toBeGreaterThan(reload);
    expect(observer).toBeLessThan(events.lastIndexOf('click'));
    expect(events.indexOf('wait:@liveRemovalNoteRead')).toBeGreaterThan(events.lastIndexOf('click'));
    expect(cy.contains).toHaveBeenCalledWith(expect.any(String), 'Hold no longer required');
  });

  it('rejects a blocked tab read instead of treating it as missing note data', () => {
    setupCommands([], 403);

    expect(() => new EnforcementJourneyActions().assertReloadedRemovalNote('Hold no longer required')).toThrow(
      'fresh history read through the reloaded History and notes tab',
    );
    expect(cy.contains).not.toHaveBeenCalled();
  });

  it.each([
    { historyItems: [] },
    { historyItems: [{ type: 'Note', details: { noteText: 'Different reason' } }] },
    { historyItems: [{ type: 'Enforcement', details: { noteText: 'Hold no longer required' } }] },
  ])('rejects a persisted history response without the expected removal note: %j', ({ historyItems }) => {
    setupCommands(historyItems);

    expect(() => new EnforcementJourneyActions().assertReloadedRemovalNote('Hold no longer required')).toThrow(
      'saved removal note',
    );
    expect(cy.contains).not.toHaveBeenCalled();
  });
});

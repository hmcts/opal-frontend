import { afterEach, describe, expect, it, vi } from 'vitest';
import { createDraftAndSetStatus } from './draft-account.api';
import { performLogin, restoreLoginSession } from '../login.actions';

vi.mock('../../../../../support/e2e', () => ({ isLegacy: false }));
vi.mock('../../../../../support/utils/log.helper', () => ({ createScopedLogger: () => vi.fn() }));
vi.mock('../login.actions', () => ({ performLogin: vi.fn(), restoreLoginSession: vi.fn() }));

/**
 * Wraps a fixture result with the alias operation used by the draft actions.
 * @param value - Value resolved by the Cypress command.
 * @returns A promise that resolves to the same value when aliased.
 */
function wrapped<T>(value: T) {
  const resolved = Promise.resolve(value);
  return Object.assign(resolved, { as: () => resolved });
}

describe('draft seed identity', () => {
  afterEach(() => {
    vi.resetAllMocks();
    vi.unstubAllGlobals();
  });

  it.each([36, 77])('reads the submitter once and uses the publishing membership for unit %i', async (unit) => {
    let user = 'submitter';
    const usersRead: string[] = [];
    vi.mocked(restoreLoginSession).mockImplementation((email) => {
      user = email;
    });
    vi.stubGlobal('Cypress', { env: vi.fn() });
    vi.stubGlobal('expect', expect);
    const request = vi.fn(({ method, url, body, headers }) => {
      if (url === '/api/user-state') {
        usersRead.push(user);
        return wrapped({
          status: 200,
          body: {
            username: user,
            business_unit_users: [36, 77].map((id) => ({
              business_unit_id: id,
              business_unit_user_id: `${user}-${id}`,
            })),
          },
        });
      }
      if (method === 'POST') {
        expect(body.submitted_by).toBe(`submitter-${unit}`);
        return wrapped({ status: 201, body: { draft_account_id: 1 } });
      }
      if (method === 'GET') {
        return wrapped({ status: 200, body: { business_unit_id: unit, version: '1' }, headers: { etag: '"1"' } });
      }
      expect(method).toBe('PATCH');
      expect(body.validated_by).toBe(`checker-${unit}`);
      expect(headers['If-Match']).toBe('"1"');
      return wrapped({ status: 200, body: {}, headers: { etag: '"2"' } });
    });
    vi.stubGlobal('cy', {
      request,
      fixture: () => wrapped({ business_unit_id: unit }),
      log: vi.fn(),
      wait: () => wrapped(undefined),
      wrap: wrapped,
      then: (callback: () => void) => Promise.resolve().then(callback),
    });
    await (createDraftAndSetStatus(
      'adultOrYouthOnly',
      'Publishing Pending',
      {},
      'checker',
    ) as unknown as Promise<void>);
    expect(usersRead).toEqual(['submitter', 'checker']);
    expect(restoreLoginSession).toHaveBeenCalledExactlyOnceWith('checker');
    expect(performLogin).toHaveBeenCalledExactlyOnceWith('submitter');
    expect(request).toHaveBeenCalledTimes(5);
  });
});

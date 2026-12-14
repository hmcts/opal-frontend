import { afterEach, describe, expect, it, vi } from 'vitest';
import { resolvePoliceForceReference } from './police-force-reference';

describe('police-force reference values', () => {
  afterEach(() => vi.unstubAllGlobals());

  it.each([true, 'true', ' LEGACY ', '1'])('uses the legacy reference code when LEGACY_ENABLED is %s', (enabled) => {
    vi.stubGlobal('Cypress', { env: vi.fn().mockReturnValue(enabled) });

    expect(resolvePoliceForceReference('{cumbriaPoliceForce}')).toBe('Cumbria Central Ticket Office (2)');
  });

  it.each([false, 'false', undefined])('uses the Opal reference code when LEGACY_ENABLED is %s', (enabled) => {
    vi.stubGlobal('Cypress', { env: vi.fn().mockReturnValue(enabled) });

    expect(resolvePoliceForceReference('{cumbriaPoliceForce}')).toBe('Cumbria Central Ticket Office (003)');
  });

  it('preserves literal values without reading the account mode', () => {
    const env = vi.fn();
    vi.stubGlobal('Cypress', { env });

    expect(resolvePoliceForceReference('Another police force (123)')).toBe('Another police force (123)');
    expect(env).not.toHaveBeenCalled();
  });
});

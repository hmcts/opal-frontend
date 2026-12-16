/**
 * Resolves the Cumbria police-force placeholder using the runner's selected account mode.
 * @param value - Feature value, which may contain `{cumbriaPoliceForce}`.
 * @returns The full police-force label, including the mode-specific code.
 */
export function resolvePoliceForceReference(value: string): string {
  if (!value.includes('{cumbriaPoliceForce}')) return value;

  const legacyEnabled = String(Cypress.env('LEGACY_ENABLED') ?? '')
    .trim()
    .toLowerCase();
  const code = ['true', 'legacy', '1'].includes(legacyEnabled) ? '2' : '003';
  return value.replaceAll('{cumbriaPoliceForce}', `Cumbria Central Ticket Office (${code})`);
}

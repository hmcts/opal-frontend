// Support and feature files run in separate bundles. Share only the public identifier.
const loginKey = 'opalFixtureLogin';

export function setFixtureLogin(value: string | string[] | undefined): void {
  Cypress.expose(loginKey, typeof value === 'string' && value.trim() ? value : null);
}

export function fixtureLoginHeader(base: string, path: string, method: string): string | undefined {
  const activeLogin: string | null = Cypress.expose(loginKey);
  if (!activeLogin || !['POST', 'PUT', 'PATCH', 'DELETE'].includes(method.toUpperCase())) return undefined;
  const target = new URL(path, base);
  if (target.origin !== new URL(base).origin) return undefined;
  const service = target.pathname.split('/')[1];
  return ['opal-user-service', 'opal-fines-service', 'opal-file-handling-service'].includes(service)
    ? activeLogin
    : undefined;
}

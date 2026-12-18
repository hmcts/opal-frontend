/**
 * @file login.actions.ts
 * @description
 * Cypress **Action module** for performing login in the HMCTS Opal application.
 * Handles both local/PR environment authentication and Microsoft SSO login,
 * using Cypress session caching for performance optimization.
 */

import { setFixtureLogin } from '../../../../support/fixture-login';
import { LoginLocators as L } from '../../../../shared/selectors/login.locators';
import { createScopedLogger } from '../../../../support/utils/log.helper';
import { isLocalOrPrEnvironment } from './auth-environment.actions';
import { readSignedInUserEmail, requestLoggedInUserState } from './user-state.actions';

const log = createScopedLogger('LoginActions');
const AUTHENTICATED_ENDPOINT = '/sso/authenticated';
const DEFAULT_LANDING_PATH = '/';
export const SEARCH_LANDING_PATH = '/fines/dashboard/search';
const SEARCH_BUSINESS_UNITS_ENDPOINT = '/opal-fines-service/business-units';

interface IPerformLoginOptions {
  landingPath?: string;
  validateSearchLandingDependencies?: boolean;
}

/**
 * Requests an endpoint expected to return 200 for a valid authenticated session.
 *
 * @param endpoint - Endpoint path to validate.
 * @returns Cypress response chainable.
 */
function requestEndpointOk(endpoint: string): Cypress.Chainable<Cypress.Response<unknown>> {
  return cy
    .request({
      method: 'GET',
      url: endpoint,
      retryOnStatusCodeFailure: true,
    })
    .then((response) => {
      expect(response.status, `GET ${endpoint}`).to.eq(200);
      return response;
    });
}

/**
 * Validates the frontend authenticated endpoint used by the common UI auth guard.
 *
 * @returns Cypress response chainable.
 */
function assertSessionAuthenticated(): Cypress.Chainable<Cypress.Response<unknown>> {
  log('assert', 'Validating restored session via authenticated endpoint');
  return requestEndpointOk(AUTHENTICATED_ENDPOINT);
}

/**
 * Validates the API dependency required by the Search landing route resolver.
 *
 * @returns Cypress response chainable.
 */
function assertSearchLandingDependenciesAvailable(): Cypress.Chainable<Cypress.Response<unknown>> {
  log('assert', 'Validating Search landing dependencies');
  return requestEndpointOk(SEARCH_BUSINESS_UNITS_ENDPOINT);
}

/**
 * Restores or creates a validated session for authenticated API requests.
 * @param email - Identity whose session Cypress should restore.
 * @param validateSearchLandingDependencies - Whether to check business-unit availability during session validation.
 */
export function restoreLoginSession(email: string, validateSearchLandingDependencies = false): void {
  const password = Cypress.env('CYPRESS_TEST_PASSWORD') || '';

  log('action', 'Logging in', { email });

  cy.then(() => setFixtureLogin(undefined));
  cy.session(
    email,
    () => {
      cy.visit('/');

      cy.location('href').then((href) => {
        const isLocalOrPR = isLocalOrPrEnvironment();

        if (isLocalOrPR) {
          // Local / PR environment login (form-based)
          log('navigate', 'Detected Local/PR environment → using form-based login', { href });

          cy.wait(50);
          cy.get(L.usernameInput).type(email, { delay: 0 });
          cy.get(L.submitBtn).click();

          log('assert', 'Verifying login success (Local/PR)');
          assertSignOutLinkVisible();
          log('done', 'Login successful (Local/PR)', { email });
        } else {
          // Microsoft SSO login
          log('navigate', 'Detected non-local environment → using Microsoft SSO', { href });

          cy.origin('https://login.microsoftonline.com', { args: { email, password } }, ({ email, password }) => {
            cy.wait(500);

            // Email step
            cy.get('input[type="email"]', { timeout: 12_000 }).type(email, { delay: 0 });
            cy.get('input[type="submit"]').click();

            // Password step (never log password)
            cy.get('input[type="password"]', { timeout: 12_000 }).type(password, { log: false, delay: 0 });
            cy.get('input[type="submit"]').click();

            // “Stay signed in?” prompt
            cy.get('#idBtn_Back', { timeout: 12_000 }).click();
          });

          log('assert', 'Verifying login success (SSO)');
          assertSignOutLinkVisible();
          log('done', 'Login successful (SSO)', { email });
        }
      });
    },
    {
      cacheAcrossSpecs: true,
      validate() {
        setFixtureLogin(undefined);
        log('assert', 'Validating restored session via signed-in user API', { email });

        let loginHeader: string | string[] | undefined;
        assertSessionAuthenticated()
          .then((response) => {
            expect(response.body).to.eq(true);
            loginHeader = response.headers['x-opal-login'];
            return captureSignedInUserEmail();
          })
          .then((signedInEmail) => {
            expect(signedInEmail.trim().toLowerCase()).to.eq(email.trim().toLowerCase());
          })
          .then(() => {
            if (validateSearchLandingDependencies) {
              return assertSearchLandingDependenciesAvailable();
            }

            return undefined;
          })
          .then(() => {
            setFixtureLogin(loginHeader);
            log('done', 'Session validation succeeded', { email });
          });
      },
    },
  );
}

/**
 * Performs a validated login and opens the requested landing page.
 * @param email - Identity to sign in.
 * @param options - Landing path and optional Search dependency checks.
 */
export function performLogin(email: string, options: IPerformLoginOptions = {}): void {
  restoreLoginSession(email, options.validateSearchLandingDependencies);
  const landingPath = options.landingPath ?? DEFAULT_LANDING_PATH;
  log('navigate', `Navigating to ${landingPath} after session setup`);
  cy.visit(landingPath);
}

/**
 * Performs the interactive login journey without asserting a successful authenticated shell.
 *
 * @param email - The email address of the user to log in.
 * @param landingPath - The protected path to open before starting sign-in.
 */
export function performLoginWithoutShellAssertions(email: string, landingPath: string = DEFAULT_LANDING_PATH): void {
  const password = Cypress.env('CYPRESS_TEST_PASSWORD') || '';

  cy.then(() => setFixtureLogin(undefined));
  log('action', 'Logging in without post-authenticated shell assertions', { email, landingPath });
  cy.visit(landingPath);

  cy.location('href').then((href) => {
    const isLocalOrPR = isLocalOrPrEnvironment();

    if (isLocalOrPR) {
      log('navigate', 'Detected Local/PR environment → using form-based login without shell assertions', {
        href,
        landingPath,
      });

      cy.wait(50);
      cy.get(L.usernameInput).type(email, { delay: 0 });
      cy.get(L.submitBtn).click();
      return;
    }

    log('navigate', 'Detected non-local environment → using Microsoft SSO without shell assertions', {
      href,
      landingPath,
    });

    cy.origin('https://login.microsoftonline.com', { args: { email, password } }, ({ email, password }) => {
      cy.wait(500);

      cy.get('input[type="email"]', { timeout: 12_000 }).type(email, { delay: 0 });
      cy.get('input[type="submit"]').click();

      cy.get('input[type="password"]', { timeout: 12_000 }).type(password, { log: false, delay: 0 });
      cy.get('input[type="submit"]').click();

      cy.get('#idBtn_Back', { timeout: 12_000 }).click();
    });
  });
}

/**
 * Requests the frontend authenticated endpoint and asserts the returned status code.
 *
 * @param expectedStatus - HTTP status expected from `/sso/authenticated`.
 */
export function assertAuthenticatedEndpointStatus(expectedStatus: number): void {
  log('assert', 'Validating authenticated endpoint status', { expectedStatus });
  cy.request({
    method: 'GET',
    url: AUTHENTICATED_ENDPOINT,
    failOnStatusCode: false,
    retryOnStatusCodeFailure: false,
  }).then((response) => {
    expect(response.status, `GET ${AUTHENTICATED_ENDPOINT}`).to.eq(expectedStatus);
  });
}

/**
 * Performs login and opens the default Fines Search landing page.
 *
 * @param email - The email address of the user to log in.
 */
export function performLoginAndLandOnSearch(email: string): void {
  performLogin(email, { landingPath: SEARCH_LANDING_PATH, validateSearchLandingDependencies: true });
}

/**
 * Asserts the "Sign out" link is visible in the global header.
 */
export function assertSignOutLinkVisible(): void {
  log('assert', 'Verifying sign out link is visible');
  cy.contains(L.signOutLink, /^Sign out$/, { timeout: 10_000 }).should('be.visible');
  log('done', 'Sign out link is visible');
}

/**
 * Captures the signed-in user's email from the global header via API.
 *
 * @returns Cypress.Chainable<string> - The email of the currently signed-in user.
 */
export function captureSignedInUserEmail(): Cypress.Chainable<string> {
  log('action', 'Capturing signed-in user email from global header');
  return requestLoggedInUserState().then(readSignedInUserEmail);
}

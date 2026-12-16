/** Test-only publisher for an LJA that can be selected by the browser journey. */
export interface CreatedLja {
  code: string;
  name: string;
}

const finesServiceUrl = Cypress.env('OPAL_FINES_SERVICE_URL') || 'http://localhost:4550';
const userServiceUrl = Cypress.env('OPAL_USER_SERVICE_URL') || 'http://localhost:4555';
const testUser = 'opal-test@dev.platform.hmcts.net';

const getTestToken = (): Cypress.Chainable<string> =>
  cy
    .request<{ access_token: string }>({
      method: 'GET',
      url: `${userServiceUrl}/testing-support/token/user`,
      headers: { Accept: '*/*', 'X-User-Email': testUser },
      log: false,
    })
    .then(({ status, body }) => {
      expect(status, 'test user token response').to.eq(200);
      if (typeof body.access_token !== 'string' || !body.access_token) {
        throw new Error('The test user token endpoint returned no access token');
      }
      return body.access_token;
    });

const waitForPublishedLja = (code: string, name: string, token: string, attempts = 60): Cypress.Chainable<void> =>
  cy
    .request({
      url: `${finesServiceUrl}/local-justice-areas/${code}`,
      headers: { Authorization: `Bearer ${token}` },
      failOnStatusCode: false,
      log: false,
    })
    .then((response) => {
      if (response.status === 200 && response.body?.name === name) return;
      if (attempts <= 1) throw new Error(`LJA ${code} was not published with name ${name}`);
      return cy.wait(1000, { log: false }).then(() => waitForPublishedLja(code, name, token, attempts - 1));
    });

/** Publishes a unique LJA record and waits until the production API exposes it. */
export const createLjaReferenceData = (): Cypress.Chainable<CreatedLja> => {
  const code = `${Math.floor(Math.random() * 9000) + 1000}`;
  const name = `Cypress LJA ${Date.now()}`;
  const message = {
    header: {
      message_id: crypto.randomUUID(),
      message_type: 'ReferenceData',
      data_product: 'LJA',
      operation: 'PUBLISH',
      source_system: 'Semarchy',
      created_date_time: new Date().toISOString(),
      release_package_id: 1,
      record_count: 1,
    },
    payload: {
      records: [
        {
          lja_code: code,
          lja_name: name,
          lja_type: 'CRWCRT',
          start_date: new Date().toISOString().slice(0, 10),
          end_date: null,
          publishing_status: 'Active',
          cja_code: '41',
          addresses: [
            {
              address_type: 'Court Address',
              address_line_1: 'Cypress LJA Test Court',
              address_line_2: 'Cypress LJA Test Court Address 2',
              address_line_3: 'Cypress LJA Test Court Address 3',
              address_line_4: 'Cypress LJA Test Court Address 4',
              address_line_5: null,
              postcode: 'NE1 2BB',
            },
            {
              address_type: 'Financial Office Address',
              address_line_1: 'Cypress Test Office',
              address_line_2: null,
              address_line_3: null,
              address_line_4: null,
              address_line_5: null,
              postcode: 'NE1 2BB',
            },
          ],
          contact_information: [],
        },
      ],
    },
  };

  return getTestToken().then((token) =>
    cy
      .request({
        url: `${finesServiceUrl}/local-justice-areas/${code}`,
        headers: { Authorization: `Bearer ${token}` },
        failOnStatusCode: false,
        log: false,
      })
      .then((existing) => {
        if (existing.status !== 404) throw new Error(`Generated LJA code ${code} is already in use`);
        return cy.request({
          method: 'POST',
          url: `${finesServiceUrl}/testing-support/ref-data/topic?triggerPull=true`,
          headers: { Authorization: `Bearer ${token}` },
          body: message,
          failOnStatusCode: false,
          log: false,
        });
      })
      .then((response) => {
        expect(response.status, `reference data publish response: ${JSON.stringify(response.body)}`).to.eq(202);
        return waitForPublishedLja(code, name, token).then(() => ({ code, name }));
      }),
  );
};

/** Deletes the scenario-owned LJA after the dependent draft account has been created. */
export const deleteLjaReferenceData = (lja: CreatedLja): Cypress.Chainable<unknown> =>
  getTestToken().then((token) =>
    cy.request({
      method: 'DELETE',
      url: `${finesServiceUrl}/testing-support/ref-data/LJA/${lja.code}`,
      headers: { Authorization: `Bearer ${token}` },
      failOnStatusCode: false,
      log: false,
    }),
  );

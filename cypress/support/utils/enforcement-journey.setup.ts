import { createDraftAndSetStatus } from '../../e2e/functional/opal/actions/draft-account/draft-account.api';
import { pathForAccount } from '../draftAccounts';
import { applyUniqPlaceholder } from './stringUtils';

type PublishedDraft = {
  account_status: string;
  account_id: number | null;
};
type CourtReference = { court_id: number; business_unit_id: number };
type CreditorReference = {
  business_unit_id: number;
  major_creditor_id: number | null;
  prosecution_service: boolean;
};

/**
 * Waits for the asynchronous publisher before opening or deleting this scenario's account.
 * @param draftId Created draft to poll.
 * @param attempts Remaining bounded polling attempts.
 * @returns The latest draft response once publishing has finished.
 */
function readPublishedDraft(draftId: number, attempts = 30): Cypress.Chainable<Cypress.Response<PublishedDraft>> {
  return cy.request<PublishedDraft>(pathForAccount(draftId)).then((response) => {
    if (response.body.account_status === 'Publishing Pending' && attempts > 1) {
      return cy.wait(1_000, { log: false }).then(() => readPublishedDraft(draftId, attempts - 1));
    }
    return cy.wrap(response, { log: false });
  });
}

/**
 * Creates independent Welsh-BU data through the supported draft submission and approval APIs.
 * @param precondition Required eligibility, language or hold state.
 */
export function createEnforcementJourneyAccount(precondition: 'eligible' | 'bilingual' | 'held'): void {
  cy.request<{ refData: CourtReference[] }>('/opal-fines-service/courts?business_unit=36').then(({ body }) => {
    const court = body.refData.find((item) => item.business_unit_id === 36);
    expect(court, 'BU 36 court reference data').to.exist;

    cy.request<{ refData: CreditorReference[] }>('/opal-fines-service/major-creditors?businessUnit=36').then(
      ({ body: creditors }) => {
        const creditor = creditors.refData.find(
          (item) => item.business_unit_id === 36 && item.major_creditor_id !== null && !item.prosecution_service,
        );
        expect(creditor, 'BU 36 major creditor reference data').to.exist;

        createDraftAndSetStatus(
          'adultOrYouthOnly',
          'Publishing Pending',
          {
            business_unit_id: 36,
            submitted_by_name: null,
            account: {
              enforcement_court_id: court!.court_id,
              prosecutor_case_reference: applyUniqPlaceholder('ENF{uniqUpper}'),
              collection_order_made: false,
              collection_order_made_today: false,
              payment_card_request: false,
              defendant: {
                forenames: 'Test',
                surname: applyUniqPlaceholder('Enforcement{uniq}'),
                dob: '1990-01-01',
                national_insurance_number: null,
                debtor_detail: {
                  document_language: precondition === 'bilingual' ? 'CY' : 'EN',
                  hearing_language: precondition === 'bilingual' ? 'CY' : 'EN',
                },
              },
              offences: [
                {
                  date_of_sentence: '2025-05-15',
                  imposing_court_id: court!.court_id,
                  offence_id: 33369,
                  impositions: [
                    {
                      result_id: 'FCOST',
                      amount_imposed: 125,
                      amount_paid: 0,
                      major_creditor_id: creditor!.major_creditor_id,
                      minor_creditor: null,
                    },
                  ],
                },
              ],
              payment_terms: {
                payment_terms_type_code: 'B',
                effective_date: '2025-05-30',
                enforcements:
                  precondition === 'held'
                    ? [
                        {
                          result_id: 'NOENF',
                          enforcement_result_responses: [{ parameter_name: 'reason', response: 'Test hold' }],
                        },
                      ]
                    : null,
              },
            },
          },
          'opal-test-8@dev.platform.hmcts.net',
          'opal-test-8@dev.platform.hmcts.net',
          { waitForSearchIndex: false },
        );
      },
    );
  });

  cy.get<number>('@lastCreatedDraftId').then((draftId) => {
    readPublishedDraft(draftId).then(({ body }) => {
      expect(body.account_status, 'draft published successfully').to.eq('Published');
      expect(Number(body.account_id), 'published defendant account ID').to.be.greaterThan(0);
      cy.wrap(String(body.account_id), { log: false }).as('enforcementJourneyAccountId');
    });
  });
}

/**
 * Runs in a tagged Cucumber After hook, including after failed setup or assertions.
 * The shared creator records the draft ID immediately after POST, before approval can fail.
 * Delete the published account and associated data before its draft; surface cleanup failures.
 */
export function cleanupEnforcementJourneyAccount(): void {
  const draftId = Number(Cypress.env('lastDraftAccountId'));
  if (!draftId) return;

  readPublishedDraft(draftId).then(({ body }) => {
    expect(body.account_status, 'publisher must finish before cleanup').not.to.eq('Publishing Pending');
    if (body.account_id) {
      cy.request({
        method: 'DELETE',
        url: `/opal-fines-service/testing-support/defendant-accounts/${body.account_id}`,
        failOnStatusCode: false,
      })
        .its('status')
        .should('be.oneOf', [200, 204, 404]);
    }
    cy.request(pathForAccount(draftId)).then(({ headers }) => {
      cy.request({
        method: 'DELETE',
        url: pathForAccount(draftId),
        headers: { 'If-Match': headers['etag'] },
        failOnStatusCode: false,
      })
        .its('status')
        .should('be.oneOf', [200, 204]);
    });
  });
}

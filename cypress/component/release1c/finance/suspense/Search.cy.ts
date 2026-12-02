import { FinesSuspenseItemStore } from 'src/app/flows/fines/fines-suspense-item/stores/fines-suspense-item.store';
import { SuspenseSearchLocators as L } from '../../../../shared/selectors/suspense-search.locators';
import { SEARCH_COPY } from './constants/search.constant';
import { INVALID_REFERENCES, SINGLE_SEARCH_BUSINESS_UNIT, VALID_REFERENCES } from './mocks/search.mock';
import { setupSuspenseSearch } from './setup/SetupComponent';

const STORY_TAG = '@JIRA-STORY:PO-9763';
const EPIC_TAG = '@JIRA-EPIC:PO-9026';
const buildTags = (...tags: string[]): string[] => [
  STORY_TAG,
  EPIC_TAG,
  '@JIRA-LABEL:suspense',
  '@R1CFinancialMovements',
  ...tags,
];

const selectBusinessUnit = (name: string): void => {
  cy.get(L.businessUnit).clear().type(name);
  cy.get(L.businessUnitOptions).contains('[role="option"]', name).click();
  cy.get(L.businessUnit).should('have.value', name);
};

const assertSummaryRequest = (businessUnitId: number, reference: string): void => {
  cy.wait('@summary')
    .its('request.url')
    .should((url) => {
      expect(new URL(String(url)).pathname).to.equal(
        `/opal-fines-service/suspense-accounts/${businessUnitId}/suspense-items/${reference}/summary`,
      );
    });
};

const expectNoLookup = (): void => {
  cy.get('@summary.all').should('have.length', 0);
};

const assertReferenceError = (message: string): void => {
  cy.get(L.errorSummary).should('be.visible').and('contain.text', message);
  cy.get(L.referenceError).should('be.visible').and('contain.text', message);
  expectNoLookup();
};

describe('Suspense item search', () => {
  it('AC1, AC3. should render the multi-BU search controls', { tags: buildTags() }, () => {
    setupSuspenseSearch();
    cy.get(L.heading).should('have.text', SEARCH_COPY.heading);
    cy.get(L.businessUnit).should('be.visible').and('have.value', '');
    cy.get(L.reference).should('be.visible').and('have.value', '');
    cy.get(L.continueButton).should('have.text', 'Continue');
    cy.get(L.singleBusinessUnit).should('not.exist');
    expectNoLookup();
  });

  it('AC3. should filter supplied BU options and select with the keyboard', { tags: buildTags() }, () => {
    setupSuspenseSearch();
    cy.get(L.businessUnit).type('West');
    cy.get(L.businessUnitOptions).should('contain.text', 'West London').and('not.contain.text', 'Camberwell Green');
    cy.get(L.businessUnit).type('{downarrow}{enter}');
    cy.get(L.businessUnit).should('have.value', 'West London');
    cy.get('@suspenseStore').should((store) => {
      expect((store as InstanceType<typeof FinesSuspenseItemStore>).selectedBusinessUnitId()).to.equal(73);
    });
  });

  it('AC4, AC7. should display and automatically submit the sole BU', { tags: buildTags() }, () => {
    setupSuspenseSearch({ businessUnits: SINGLE_SEARCH_BUSINESS_UNIT });
    cy.get(L.singleBusinessUnit).should('contain.text', 'West London');
    cy.get(L.businessUnit).should('not.exist');
    cy.get(L.reference).type('1234');
    cy.get(L.continueButton).click();
    cy.wait('@summary')
      .its('request.url')
      .should('match', /\/suspense-accounts\/73\/suspense-items\/1234\/summary$/);
  });

  it('AC5, AC10f. should restore a retained BU with an empty reference on arrival', { tags: buildTags() }, () => {
    // Component arrival evidence only; results-page return navigation belongs to PO-9764/PO-9765.
    setupSuspenseSearch({ retainedBusinessUnitId: 77 });
    cy.get(L.businessUnit).should('have.value', 'Camberwell Green');
    cy.get(L.reference).should('have.value', '');
  });

  it('AC8. should show both required errors and focus their linked fields', { tags: buildTags() }, () => {
    setupSuspenseSearch();
    cy.get(L.continueButton).click();
    cy.get(L.errorSummaryHeading).should('have.text', SEARCH_COPY.summary);
    cy.get(L.errorSummary).find('li').should('have.length', 2);
    cy.get(L.businessUnitError).should('contain.text', SEARCH_COPY.businessUnitRequired);
    assertReferenceError(SEARCH_COPY.referenceRequired);
    cy.contains(L.errorSummaryLinks, SEARCH_COPY.businessUnitRequired).click();
    cy.get(L.businessUnit).should('be.focused');
    cy.contains(L.errorSummaryLinks, SEARCH_COPY.referenceRequired).click();
    cy.get(L.reference).should('be.focused');
  });

  VALID_REFERENCES.forEach(({ name, input, expected }) => {
    it(`AC6, AC7. should submit ${name} as the exact normalised text`, { tags: buildTags() }, () => {
      setupSuspenseSearch({ businessUnits: SINGLE_SEARCH_BUSINESS_UNIT });
      cy.get(L.reference).type(input);
      cy.get(L.continueButton).click();
      assertSummaryRequest(73, expected);
      cy.get(L.reference).should('have.value', expected);
      cy.get(L.errorSummary).should('not.exist');
    });
  });

  INVALID_REFERENCES.forEach(({ name, input, error, normalised }) => {
    it(`AC6, AC8. should reject ${name} without a lookup`, { tags: buildTags() }, () => {
      setupSuspenseSearch({ businessUnits: SINGLE_SEARCH_BUSINESS_UNIT });
      cy.get(L.reference).type(input);
      cy.get(L.continueButton).click();
      cy.get(L.reference).should('have.value', normalised);
      assertReferenceError(error === 'required' ? SEARCH_COPY.referenceRequired : SEARCH_COPY.referenceLength);
    });
  });

  it('AC3, AC8. should invalidate a selected BU replaced by unmatched text', { tags: buildTags() }, () => {
    setupSuspenseSearch();
    selectBusinessUnit('West London');
    cy.get(L.businessUnit).clear().type('QA Invalid BU');
    cy.get(L.reference).type('1234');
    cy.get(L.continueButton).click();
    cy.get(L.errorSummary).should('contain.text', SEARCH_COPY.businessUnitRequired);
    cy.get(L.businessUnitError).should('contain.text', SEARCH_COPY.businessUnitRequired);
    cy.get('@suspenseStore').should((store) => {
      expect((store as InstanceType<typeof FinesSuspenseItemStore>).selectedBusinessUnitId()).to.be.null;
    });
    expectNoLookup();
  });

  it('AC3, AC7. should use the changed BU for the same reference', { tags: buildTags() }, () => {
    setupSuspenseSearch();
    selectBusinessUnit('West London');
    cy.get(L.reference).type('1234');
    cy.get(L.continueButton).click();
    assertSummaryRequest(73, '1234');
    selectBusinessUnit('Camberwell Green');
    cy.get(L.continueButton).click();
    assertSummaryRequest(77, '1234');
  });

  it('AC5, AC7. should allow successive references without selecting the BU again', { tags: buildTags() }, () => {
    setupSuspenseSearch();
    selectBusinessUnit('West London');
    cy.get(L.reference).type('1234');
    cy.get(L.continueButton).click();
    assertSummaryRequest(73, '1234');
    cy.get(L.reference).clear().type('123456789012345678');
    cy.get(L.continueButton).click();
    assertSummaryRequest(73, '123456789012345678');
    cy.get(L.businessUnit).should('have.value', 'West London');
  });

  it(
    'AC8, AC9. should focus the reference from the summary and submit its correction by keyboard',
    { tags: buildTags() },
    () => {
      setupSuspenseSearch({ businessUnits: SINGLE_SEARCH_BUSINESS_UNIT });
      cy.get(L.continueButton).click();
      assertReferenceError(SEARCH_COPY.referenceRequired);
      cy.contains(L.errorSummaryLinks, SEARCH_COPY.referenceRequired).focus();
      cy.press(Cypress.Keyboard.Keys.ENTER);
      cy.get(L.reference).should('be.focused').type('1234');
      cy.press(Cypress.Keyboard.Keys.TAB);
      cy.get(L.continueButton).should('be.focused').type('{enter}');
      assertSummaryRequest(73, '1234');
      cy.get(L.errorSummary).should('not.exist');
    },
  );

  it('AC7. should allow another lookup after a summary service failure', { tags: buildTags() }, () => {
    setupSuspenseSearch({ businessUnits: SINGLE_SEARCH_BUSINESS_UNIT });
    cy.intercept(
      { method: 'GET', url: '**/suspense-accounts/*/suspense-items/*/summary', times: 1 },
      {
        statusCode: 500,
      },
    ).as('failedSummary');
    cy.get(L.reference).type('1234');
    cy.get(L.continueButton).click();
    cy.wait('@failedSummary').its('response.statusCode').should('eq', 500);
    cy.get(L.reference).should('have.value', '1234');
    cy.get(L.continueButton).click();
    cy.wait('@summary').its('response.statusCode').should('eq', 200);
  });

  [
    { name: 'single BU', businessUnits: SINGLE_SEARCH_BUSINESS_UNIT },
    { name: 'multiple BUs', businessUnits: undefined },
  ].forEach(({ name, businessUnits }) => {
    it(
      `AC9, AC11. should have no axe violations with ${name}, initially and with validation errors`,
      { tags: buildTags() },
      () => {
        setupSuspenseSearch({ businessUnits });
        cy.injectAxe();
        cy.checkA11y();
        cy.get(L.continueButton).click();
        cy.get(L.errorSummary).should('be.visible');
        cy.checkA11y();
      },
    );
  });
});

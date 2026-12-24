import { FINES_API_ROUTING_PATHS } from 'src/app/flows/fines/fines-api/routing/constants/fines-api-routing-paths.constant';
import { FINES_ROUTING_PATHS } from 'src/app/flows/fines/routing/constants/fines-routing-paths.constant';
import { AutomaticCashInputLocators as Api } from '../../../shared/selectors/automatic-cash-input.locators';
import { AutomaticCashInputSummaryLocators as Summary } from '../../../shared/selectors/automatic-cash-input-summary.locators';
import {
  emptyTillSummaryResponse,
  fileSummaryResponse,
  SUMMARY_ERROR_CASES,
  SUMMARY_SOURCE_CASES,
  tillSummaryResponse,
} from '../../../shared/mocks/automatic-cash-input-summary.mock';
import { setupAutomaticCashInputSummary } from './setup/SetupAutomaticCashInputSummary';

const buildTags = (): string[] => [
  '@JIRA-STORY:PO-2589',
  '@JIRA-EPIC:PO-2468',
  '@JIRA-LABEL:auto-payments-processing-files',
  '@R1CFinancialMovements',
];

const summaryPath = (child: string): string =>
  ['', FINES_ROUTING_PATHS.root, FINES_API_ROUTING_PATHS.root, child].join('/');

const assertField = (label: string, value: string): void => {
  cy.contains(Summary.definition, new RegExp(`^${Cypress._.escapeRegExp(label)}$`))
    .next(Summary.definitionValue)
    .should(($value) => expect($value.text().trim()).to.equal(value));
};

const assertTable = (
  section: string,
  rows: string[][],
  headings = ['Type', 'Number', 'Value'],
  suspenseTotal?: string,
): void => {
  cy.get(section).within(() => {
    cy.get(Summary.tableHeaders).should(($headers) => {
      expect([...$headers].map((header) => header.textContent?.trim())).to.deep.equal(headings);
    });
    cy.get(Summary.tableRows)
      .should('have.length', rows.length)
      .each(($row, index) => {
        cy.wrap($row)
          .find(Summary.tableCells)
          .should(($cells) => {
            expect([...$cells].map((cell) => cell.textContent?.trim())).to.deep.equal(rows[index]);
          });
      });
    if (suspenseTotal !== undefined) {
      cy.get(Summary.tableTotal)
        .find(Summary.tableCells)
        .should(($cells) => {
          expect([...$cells].map((cell) => cell.textContent?.trim())).to.deep.equal([
            'Total value to be written to suspense',
            suspenseTotal,
          ]);
        });
    }
  });
};

const assertBankDetails = (heading: string, fields: Record<string, string>): void => {
  cy.contains(Summary.bankHeading, heading)
    .should('be.visible')
    .next(Summary.definitionList)
    .within(() => {
      cy.get(Summary.definition).should('have.length', Object.keys(fields).length);
      Object.entries(fields).forEach(([label, value]) => assertField(label, value));
    });
};

const assertEmpty = (section: string): void => {
  cy.get(section).within(() => {
    cy.get(Summary.emptyMessage).should('have.text', 'No records found.');
    cy.get('table').should('not.exist');
    cy.contains('Total value to be written to suspense').should('not.exist');
  });
};

describe('Automatic Cash Input - Till/File Summary (PO-2589)', () => {
  SUMMARY_SOURCE_CASES.forEach(({ code, label }) => {
    it(`AC3. should display the ${label} source label and supplied processing outcomes`, { tags: buildTags() }, () => {
      setupAutomaticCashInputSummary({ ...tillSummaryResponse(), source: code });
      cy.get(Summary.report).within(() => assertField('Source', label));
      // Enforcement classification, including DWP override inhibits, belongs to the processing service.
      cy.get(Summary.enforcement).find(Summary.tableRows).should('have.length', 2);
    });
  });

  it(
    'AC1, AC1b, AC3, AC4. should open the selected till using its interface job and display its metadata',
    { tags: buildTags() },
    () => {
      setupAutomaticCashInputSummary(tillSummaryResponse());

      cy.get('@financeRouter')
        .its('url')
        .should('eq', `${summaryPath(FINES_API_ROUTING_PATHS.children.tillSummary)}/2001`);
      cy.get('@processedSummary.all').should('have.length', 1);
      cy.get(Summary.heading).should(($heading) => expect($heading.text().trim()).to.equal('Till42'));
      cy.get(Summary.caption).should('have.text', 'Till');
      cy.get(Summary.report).within(() => {
        assertField('File name', 'synthetic-payments.dat');
        assertField('Source', 'allpay');
        assertField('Business unit', 'Camden and Islington');
        assertField('Total amount', '£1,010.90');
        assertField('Total records', '13');
        assertField('Total errors', '11');
      });
    },
  );

  it(
    'AC2, AC5. should display mutually exclusive record counts and values that reconcile to records read',
    { tags: buildTags() },
    () => {
      setupAutomaticCashInputSummary(tillSummaryResponse());

      assertTable(Summary.breakdown, [
        ['Records read', '13', '£1,010.90'],
        ['Records accepted', '2', '£1,000.00'],
        ['Records in suspense', '10', '£9.65'],
        ['Records ignored', '1', '£1.25'],
      ]);
    },
  );

  it(
    'AC2, AC6, AC6a. should display zero-balance outcome rows, uppercase surnames and their exact suspense subtotal',
    { tags: buildTags() },
    () => {
      setupAutomaticCashInputSummary(tillSummaryResponse());

      assertTable(
        Summary.zeroBalance,
        [
          ['000101', 'SYNTHETIC ALPHA', '£0.10', '000201'],
          ['000102', 'SYNTHETIC BETA', '£0.20', '000202'],
        ],
        ['Account number', 'Surname', 'Value', 'Transaction account'],
        '£0.30',
      );
    },
  );

  it(
    'AC2, AC7, AC7b. should display supplied enforcement outcomes with separate balances, payment values and subtotal',
    { tags: buildTags() },
    () => {
      setupAutomaticCashInputSummary(tillSummaryResponse());

      assertTable(
        Summary.enforcement,
        [
          ['000103', 'SYNTHETIC GAMMA', 'TEST', '£1,234.56', '£0.15', '000203'],
          ['000104', 'SYNTHETIC DELTA', 'TEST', '£90.00', '£0.20', '000204'],
        ],
        ['Account number', 'Surname', 'Last action', 'Balance', 'Value', 'Transaction account'],
        '£0.35',
      );
    },
  );

  it(
    'AC8a–g. should display every supplied error type with all court and defendant bank fields',
    { tags: buildTags() },
    () => {
      setupAutomaticCashInputSummary(tillSummaryResponse());

      cy.get(Summary.errors).within(() => {
        cy.get(Summary.errorCard).should('have.length', SUMMARY_ERROR_CASES.length);
        SUMMARY_ERROR_CASES.forEach(({ text, record, amount }) => {
          cy.contains(Summary.definitionValue, new RegExp(`^${Cypress._.escapeRegExp(text)}$`))
            .closest(Summary.errorCard)
            .within(() => {
              assertBankDetails('Court bank details', {
                'Sort code': `0001${record}`,
                'Account number/type': `000002${record} (TEST)`,
                'Beneficiary name': `Synthetic court ${record}`,
                Transaction: '00',
                Amount: `£${amount}`,
                'Transaction account': `0003${record}`,
              });
              assertBankDetails('Defendant bank details', {
                'Sort code': `0004${record}`,
                'Bank account number': `000005${record}`,
                'Account number': `0006${record}`,
                'Defendant name': `Synthetic defendant ${record}`,
                Error: text,
              });
            });
        });
      });
    },
  );

  it('AC8h, AC8i. should sum suspense errors separately from ignored records', { tags: buildTags() }, () => {
    setupAutomaticCashInputSummary(tillSummaryResponse());

    cy.get(Summary.errors).within(() => {
      assertField('Total value to be written to suspense', '£9.00');
      assertField('Total value of records ignored', '£1.25');
    });
  });

  it(
    'AC1c, AC2ai–iii, AC3–5, AC8i. should display an ignored file with only read and ignored breakdown data',
    { tags: buildTags() },
    () => {
      setupAutomaticCashInputSummary(fileSummaryResponse(), 'file');

      cy.get('@financeRouter')
        .its('url')
        .should('eq', `${summaryPath(FINES_API_ROUTING_PATHS.children.fileSummary)}/2002`);
      cy.get(Summary.heading).should(($heading) =>
        expect($heading.text().trim()).to.equal('Filesynthetic-ignored.dat'),
      );
      cy.get(Summary.report).within(() => {
        assertField('File name', 'synthetic-ignored.dat');
        assertField('Source', 'NatWest');
        assertField('Business unit', 'Camden and Islington');
        assertField('Total amount', '£0.30');
        assertField('Total records', '2');
        assertField('Total errors', '2');
      });
      assertTable(Summary.breakdown, [
        ['Records read', '2', '£0.30'],
        ['Records accepted', 'Unavailable', 'Unavailable'],
        ['Records in suspense', 'Unavailable', 'Unavailable'],
        ['Records ignored', '2', '£0.30'],
      ]);
      assertEmpty(Summary.zeroBalance);
      assertEmpty(Summary.enforcement);
      cy.get(Summary.errors).within(() => {
        cy.get(Summary.definition)
          .filter((_, element) => element.textContent?.trim() === 'Error')
          .next(Summary.definitionValue)
          .should('have.length', 2)
          .each(($value) => expect($value.text().trim()).to.equal('Unknown bank account details - record ignored'));
        assertField('Total value to be written to suspense', '£0.00');
        assertField('Total value of records ignored', '£0.30');
      });
    },
  );

  it('AC1c. should also use the filename when the till number is omitted', { tags: buildTags() }, () => {
    const response = fileSummaryResponse();
    delete response.till_number;
    setupAutomaticCashInputSummary(response, 'file');
    cy.get(Summary.heading).should(($heading) => expect($heading.text().trim()).to.equal('Filesynthetic-ignored.dat'));
  });

  it(
    'AC2b, AC5. should show all empty error states and preserve explicit zero counts and currency values',
    { tags: buildTags() },
    () => {
      setupAutomaticCashInputSummary(emptyTillSummaryResponse());

      [Summary.zeroBalance, Summary.enforcement, Summary.errors].forEach(assertEmpty);
      assertTable(Summary.breakdown, [
        ['Records read', '2', '£1,000.00'],
        ['Records accepted', '2', '£1,000.00'],
        ['Records in suspense', '0', '£0.00'],
        ['Records ignored', '0', '£0.00'],
      ]);
    },
  );

  (['till', 'file'] as const).forEach((mode) => {
    it(
      `AC9${mode === 'file' ? 'a' : ''}. should return from ${mode} summary to the originating tab without confirmation`,
      { tags: buildTags() },
      () => {
        setupAutomaticCashInputSummary(mode === 'till' ? tillSummaryResponse() : fileSummaryResponse(), mode);
        cy.window().then((window) => {
          const confirmation = cy.stub(window, 'confirm').returns(false);
          cy.wrap(confirmation).as('leaveConfirm');
        });
        cy.get(Summary.back).click();

        const tab = mode === 'till' ? 'allocate' : 'ignored';
        cy.get('@financeRouter')
          .its('url')
          .should('eq', `${summaryPath(FINES_API_ROUTING_PATHS.children.processAllocate)}#${tab}`);
        cy.get(mode === 'till' ? Api.allocateTabLink : Api.ignoredFilesTabLink).should(
          'have.attr',
          'aria-current',
          'page',
        );
        cy.get(mode === 'till' ? Api.allocateTillNumberLink(123) : Api.ignoredFileNameLink(2002)).should('be.visible');
        cy.get('@leaveConfirm').should('not.have.been.called');
        cy.get(Summary.report).should('not.exist');
      },
    );

    it(
      `AC1a, Print. should invoke native printing once from the ${mode} summary using the keyboard`,
      { tags: buildTags() },
      () => {
        setupAutomaticCashInputSummary(mode === 'till' ? tillSummaryResponse() : fileSummaryResponse(), mode);
        cy.window().then((window) => cy.stub(window, 'print').as('nativePrint'));
        cy.get('@nativePrint').should('not.have.been.called');
        cy.get(Summary.back).focus();
        cy.press(Cypress.Keyboard.Keys.TAB);
        cy.get(Summary.print).should('be.focused').and('have.text', 'Print').type('{enter}');

        cy.get('@nativePrint').should('have.been.calledOnce');
        cy.get(Summary.report).should('be.visible');
      },
    );

    it(
      `AC10. should pass Axe for the full ${mode} summary including populated and empty detail sections`,
      { tags: buildTags() },
      () => {
        setupAutomaticCashInputSummary(mode === 'till' ? tillSummaryResponse() : fileSummaryResponse(), mode);
        cy.get(Summary.report).should('be.visible');
        cy.injectAxe({ axeCorePath: 'node_modules/axe-core/axe.min.js' });
        cy.checkA11y('#main-content');
      },
    );
  });
});

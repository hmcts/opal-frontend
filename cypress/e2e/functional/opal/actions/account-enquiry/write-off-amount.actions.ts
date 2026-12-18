import { ACCOUNT_ENQUIRY_HISTORY_AND_NOTES_ELEMENTS as HISTORY } from '../../../../../shared/selectors/account-enquiry/account.enquiry.history-and-notes.locators';
import { PARTIAL_WRITE_OFF_SELECTION_ELEMENTS as SELECTION } from '../../../../../shared/selectors/account-enquiry/partial-write-off-selection.locators';
import { WRITE_OFF_AMOUNT_ELEMENTS as AMOUNT } from '../../../../../shared/selectors/account-enquiry/write-off-amount.locators';

const details = 'Synthetic write-off details '.padEnd(100, 'x');
type WriteOffRow = { imposition_id: number; write_off_amount: number };
type ImpositionReadback = { imposition_id: number; paid_amount: number };

/** Browser interactions and provider readback for the shared amount page. */
export class WriteOffAmountActions {
  /** Watches writes and Impositions readback for the current browser journey. */
  public watchRequests(): void {
    cy.intercept({ method: 'GET', pathname: /\/defendant-accounts\/\d+\/impositions$/ }).as('writeOffTab');
    cy.intercept({ method: 'POST', pathname: /\/defendant-accounts\/\d+\/impositions\/write-off$/ }).as(
      'writeOffSubmit',
    );
  }

  /** Saves Impositions balances before the write-off. */
  public rememberImpositions(): void {
    this.readImpositions().as('impositionsBeforeWriteOff', { type: 'static' });
  }

  /** Checks two rows and saves their IDs from the checklist. */
  public chooseTwoRows(): void {
    cy.get(SELECTION.eligibleImpositionCheckbox)
      .should('have.length.at.least', 2)
      .then(($controls) => {
        const selected = $controls.slice(0, 2);
        const ids = selected.toArray().map(({ id }) => Number(id.replace('write-off-imposition-', '')));
        cy.wrap(ids, { log: false }).as('selectedImpositionIds', { type: 'static' });
        cy.wrap(selected).check();
      });
  }

  /** Records the amounts entered for each of the independently selected rows. */
  public enterPartialAmounts(): void {
    cy.get<number[]>('@selectedImpositionIds').then((ids) => {
      cy.get(AMOUNT.amounts)
        .should('have.length', 2)
        .then(($controls) => {
          const amounts = ['1.25', '2.75'];
          const expected = $controls.toArray().map((control, index) => ({
            imposition_id: Number(control.id.replace('facc_write_off_amount_', '')),
            write_off_amount: Number(amounts[index]),
          }));
          expect(expected.map(({ imposition_id }) => imposition_id)).to.have.members(ids);
          cy.wrap(expected, { log: false }).as('expectedWriteOffRows', { type: 'static' });
          amounts.forEach((amount, index) => cy.wrap($controls.eq(index)).type(amount));
        });
    });
    cy.get(AMOUNT.balance).should('contain.text', '£4.00');
  }

  /** Chooses an available admin category and enters a 100-character note. */
  public enterReasonAndDetails(): void {
    cy.get(AMOUNT.adminReason).check();
    cy.get(AMOUNT.category)
      .find('option')
      .should('have.length.greaterThan', 1)
      .eq(1)
      .invoke('val')
      .then((value) => {
        cy.get(AMOUNT.category).select(String(value));
      });
    cy.get(AMOUNT.details).type(details);
  }

  /** Records the same-account return path and submits the form. */
  public submit(): void {
    cy.location('pathname')
      .should('match', /\/write-off\/amount\/(full|partial)$/)
      .then((path) => path.replace(/\/write-off\/amount\/(full|partial)$/, '/details'))
      .as('writeOffReturnPath', { type: 'static' });
    cy.get(AMOUNT.submit).click();
  }

  /**
   * Checks the request, committed response and return to the original account.
   * @param type - The selected write-off type.
   */
  public confirmCommit(type: 'full' | 'partial'): void {
    cy.wait('@writeOffSubmit').then(({ request, response }) => {
      expect(response?.statusCode).to.equal(204);
      expect(response?.headers['etag']).to.match(/^"\d+"$/);
      expect(request.headers['if-match']).to.match(/^"\d+"$/);
      expect(request.body.action_type).to.equal(type);
      if (type === 'full') expect(request.body).not.to.have.property('impositions');
      if (type === 'partial') {
        cy.get<WriteOffRow[]>('@expectedWriteOffRows').then((expected) => {
          expect(request.body.impositions).to.have.deep.members(expected);
        });
      }
    });
    cy.get('@writeOffSubmit.all').should('have.length', 1);
    cy.get<string>('@writeOffReturnPath').then((path) => {
      cy.location('pathname').should('equal', path);
    });
    cy.location('hash').should('equal', '#impositions');
  }

  /** Checks the expected write-off amounts by ID and confirms other rows are untouched. */
  public checkPartialReadback(): void {
    this.readImpositions().then((after) => {
      cy.get<ImpositionReadback[]>('@impositionsBeforeWriteOff').then((before) => {
        cy.get<WriteOffRow[]>('@expectedWriteOffRows').then((amounts) => {
          const amountsById = new Map(
            amounts.map(({ imposition_id, write_off_amount }) => [imposition_id, write_off_amount]),
          );
          expect(after).to.have.length(before.length);
          for (const original of before) {
            const current = after.find(({ imposition_id }) => imposition_id === original.imposition_id);
            expect(current, 'imposition remains on the account').not.to.be.undefined;
            const posted = amountsById.get(original.imposition_id) ?? 0;
            expect(Math.round((current!.paid_amount - original.paid_amount) * 100)).to.equal(Math.round(posted * 100));
          }
        });
      });
    });
  }

  /** Checks that History and Notes contains the submitted details. */
  public checkDetailsReadback(): void {
    cy.get(HISTORY.tabName).click();
    cy.contains(HISTORY.tabRoot, details).should('be.visible');
  }

  /** Uses the keyboard to follow an amount error back to its input. */
  public followFirstAmountError(): void {
    cy.get(AMOUNT.judicialReason).focus().should('be.focused');
    cy.press(Cypress.Keyboard.Keys.SPACE);
    cy.get(AMOUNT.category).should('be.visible');
    cy.get(AMOUNT.submit).focus().should('be.focused');
    cy.press(Cypress.Keyboard.Keys.ENTER);
    cy.get(AMOUNT.summary).should('be.focused');
    cy.contains(`${AMOUNT.summary} a`, 'Enter an amount to write off').focus();
    cy.press(Cypress.Keyboard.Keys.ENTER);
    cy.get(AMOUNT.amounts).first().should('be.focused');
  }

  /**
   * Reads the next observed Impositions response.
   * @returns The account's impositions.
   */
  private readImpositions(): Cypress.Chainable<ImpositionReadback[]> {
    return cy.wait<unknown, { impositions: ImpositionReadback[] }>('@writeOffTab').then(({ response }) => {
      expect(response?.statusCode).to.equal(200);
      return response!.body.impositions;
    });
  }
}

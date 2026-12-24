import { ACCOUNT_ENQUIRY_ENFORCEMENT_STATUS_ELEMENTS as ENF } from '../../../../../shared/selectors/account-enquiry/account.enquiry.enforcement.locators';
import { DOM_ELEMENTS as SELECT } from '../../../../../shared/selectors/account-enquiry/account.enquiry.enforcement-action-select.locators';
import { ENFORCEMENT_JOURNEY_ELEMENTS as L } from '../../../../../shared/selectors/account-enquiry/account.enquiry.enforcement-journey.locators';
import { ACCOUNT_ENQUIRY_PAYMENT_TERMS_ELEMENTS as PAYMENT } from '../../../../../shared/selectors/account-enquiry/account.enquiry.payment-terms.locators';
import { ACCOUNT_ENQUIRY_HISTORY_AND_NOTES_ELEMENTS as HISTORY } from '../../../../../shared/selectors/account-enquiry/account.enquiry.history-and-notes.locators';

// Keep the live response contracts in the Cypress project, whose rootDir excludes application source.
type EnforcementStatus = {
  enforcement_overview: { collection_order: { collection_order_flag: boolean } | null };
  last_enforcement_action: {
    enforcement_action: { result_id: string };
    reason: string;
    result_responses: Array<{ parameter_name: string; response: string }> | null;
  } | null;
};
type AccountHeader = {
  defendant_account_id: string;
  business_unit_summary: {
    business_unit_id: number | string;
    business_unit_code: string;
    business_unit_name: string;
    welsh_speaking: string;
  };
};
type LatestPaymentTerms = {
  payment_terms: {
    payment_terms_type: { payment_terms_type_code: string };
    instalment_amount: number | null;
    instalment_period: { instalment_period_code: string } | null;
    effective_date: string;
  };
};
type AccountHistory = {
  historyItems: Array<{ type: string; details: { noteText?: string } | null }>;
};

/** Live-only interactions and persisted outcomes for PO-11641. All intercepts are observers. */
export class EnforcementJourneyActions {
  /** Opens the exact created account as the checker and observes its real writes. */
  public openAccount(): void {
    cy.get<string>('@enforcementJourneyAccountId').then((id) => {
      cy.intercept('POST', `/opal-fines-service/defendant-accounts/${id}/enforcements`).as('liveEnforcementSave');
      cy.intercept('PATCH', `/opal-fines-service/defendant-accounts/${id}/remove-enf-hold`).as('liveHoldRemoval');
      cy.intercept('GET', `/opal-fines-service/defendant-accounts/${id}/header-summary`).as('liveEnforcementHeader');
      cy.intercept('GET', `/opal-fines-service/defendant-accounts/${id}/enforcement-status`).as('liveEnforcementOpen');
      cy.visit(`/fines/account/defendant/${id}/details#enforcement`);
      cy.wait<unknown, AccountHeader>('@liveEnforcementHeader').then(({ response }) => {
        expect(response?.statusCode, 'real account header read').to.eq(200);
        expect(response!.body.defendant_account_id).to.eq(id);
        expect(String(response!.body.business_unit_summary.business_unit_id), 'account business unit').to.eq('36');
        expect(response!.body.business_unit_summary).to.include({
          business_unit_code: '0113',
          business_unit_name: 'LCIS (South + Mid Glamorgan)',
        });
      });
      cy.wait('@liveEnforcementOpen').its('response.statusCode').should('eq', 200);
      cy.get(ENF.enforcementOverviewList).should('be.visible');
    });
  }

  /** Checks the real header condition used by the UI before a bilingual journey starts. */
  public assertWelshBusinessUnit(): void {
    cy.get<{ response?: { body: AccountHeader } }>('@liveEnforcementHeader').then(({ response }) => {
      expect(
        response?.body.business_unit_summary.welsh_speaking,
        'BU 36 header must advertise Welsh support for bilingual enforcement fields',
      ).to.eq('Y');
    });
  }

  /**
   * Fills the independently saved language versions of the COLLO reserve terms.
   * @param english English reserve terms.
   * @param welsh Welsh reserve terms.
   */
  public enterBilingualReserveTerms(english: string, welsh: string): void {
    cy.get(L.reserveTermsInput).should('be.visible').clear().type(english);
    cy.get(L.reserveTermsWelshInput).should('be.visible').clear().type(welsh);
  }

  /** Proves that the bilingual companion control is available to the operator. */
  public assertWelshFieldsDisplayed(): void {
    cy.get(L.reserveTermsInput).should('be.visible');
    cy.get(L.reserveTermsWelshInput).should('be.visible');
  }

  /**
   * Waits for the selected action's dynamic form before subsequent interactions or accessibility checks.
   * @param resultId The result selected from the permitted actions.
   */
  public assertActionFormReady(resultId: 'WDN' | 'COLLO'): void {
    cy.get(SELECT.pageTitle).should('be.visible').and('contain.text', `(${resultId})`);
  }

  /**
   * Enters changed terms with a future start date independent of the execution date.
   * @param amount Weekly instalment amount.
   */
  public enterWeeklyInstalments(amount: string): void {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() + 14);
    const date = startDate.toISOString().slice(0, 10);
    const [year, month, day] = date.split('-');
    const formattedAmount = Number(amount).toFixed(2);
    const formattedDate = `${day}/${month}/${year}`;
    cy.wrap(date, { log: false }).as('enforcementJourneyPaymentDate');
    cy.get(L.instalmentsOnlyRadio).check().should('be.checked');
    cy.get(L.instalmentAmountInput)
      .should('be.visible')
      .clear()
      .type(formattedAmount)
      .blur()
      .should('have.value', formattedAmount);
    cy.get(L.weeklyRadio).check().should('be.checked');
    cy.get(L.startDateInput)
      .should('be.visible')
      .clear()
      .type(formattedDate)
      .blur()
      .should('have.value', formattedDate);
  }

  /**
   * Requires a successful response from the real write triggered through the UI.
   * @param kind Observed write to verify.
   */
  public assertSaveSucceeded(kind: 'action' | 'hold removal'): void {
    cy.get(L.pageContent).should(($main) => {
      expect($main.find(SELECT.errorSummary).text().trim(), `${kind} form validation errors`).to.eq('');
    });
    cy.wait(kind === 'action' ? '@liveEnforcementSave' : '@liveHoldRemoval').then(({ response }) => {
      expect(response, 'real backend write response').to.exist;
      expect(response!.statusCode, 'backend write succeeded').to.be.oneOf([200, 201, 204]);
    });
  }

  /**
   * Answers the additional-action prompt after withdrawal or hold removal.
   * @param choice Operator's answer.
   */
  public chooseAdditionalAction(choice: 'Yes' | 'No'): void {
    cy.get(choice === 'Yes' ? SELECT.newEnforcementActionYesRadio : SELECT.newEnforcementActionNoRadio).check();
    cy.get(SELECT.newEnforcementActionContinueButton).click();
  }

  /**
   * Reloading discards Angular caches; assert the account-specific GET and the rendered details.
   * @param resultId Expected saved result.
   * @param expected Expected reason and result responses, independently specified by the scenario.
   */
  public assertReloadedAction(resultId: string, expected: Record<string, string>): void {
    this.reloadEnforcement().then(({ response }) => {
      const action = response!.body.last_enforcement_action;
      expect(action, 'persisted enforcement action').not.to.eq(null);
      expect(action!.enforcement_action.result_id).to.eq(resultId);
      if (resultId === 'COLLO') {
        expect(response!.body.enforcement_overview.collection_order?.collection_order_flag, 'saved collection order').to
          .be.true;
      }
      expect(action!.reason).to.eq(expected['reason']);
      if (Object.keys(expected).some((parameter) => parameter !== 'reason')) {
        expect(action!.result_responses, 'saved enforcement details returned after reload').to.be.an('array');
      }
      Object.entries(expected)
        .filter(([parameter]) => parameter !== 'reason')
        .forEach(([parameter_name, response]) => {
          expect(action!.result_responses, `persisted ${parameter_name}`).to.deep.include({ parameter_name, response });
        });
    });
    cy.get(ENF.enforcementActionValue).should('contain.text', `(${resultId})`);
    cy.get(ENF.reasonValue).should('contain.text', expected['reason']);
    if (Object.keys(expected).length > 1) {
      cy.get(L.actionDetailsToggle).click();
      const rows: Record<string, string> = L.detailRows;
      const labels: Record<string, RegExp> = {
        collectiontype: /^Collection ?type$/i,
        reserveterms: /^Reserve ?terms(?: \(if applicable\))?$/i,
        reserveterms_cy: /^Reserve ?terms(?: \(if applicable\))?(?:_cy| - Welsh version)$/i,
      };
      Object.entries(expected)
        .filter(([parameter]) => parameter !== 'reason')
        .forEach(([parameter, value]) => {
          const row = rows[parameter];
          if (!row) throw new Error(`No labelled enforcement detail selector for ${parameter}`);
          cy.get(row)
            .find(L.detailKey)
            .invoke('text')
            .then((text) => {
              expect(text.trim(), `${parameter} label`).to.match(labels[parameter]);
            });
          cy.get(row)
            .find(L.detailValue)
            .should(($value) => {
              expect($value.text().trim(), `${parameter} value`).to.eq(value);
            });
        });
    }
  }

  /** Proves that changing terms cannot pass by retaining the original by-date terms. */
  public assertInitialPaymentTerms(): void {
    this.readLatestPaymentTerms().then(({ body }) => {
      expect(body.payment_terms.payment_terms_type.payment_terms_type_code).to.eq('B');
      expect(body.payment_terms.effective_date).to.eq('2025-05-30');
    });
  }

  /**
   * Checks the new terms both in the reloaded UI and in a fresh backend read.
   * @param amount Expected weekly amount.
   */
  public assertReloadedWeeklyInstalments(amount: number): void {
    cy.get(PAYMENT.tabName).click();
    cy.reload();
    this.readLatestPaymentTerms().then(({ body }) => {
      cy.get<string>('@enforcementJourneyPaymentDate').then((date) => {
        expect(body.payment_terms.payment_terms_type.payment_terms_type_code).to.eq('I');
        expect(body.payment_terms.instalment_amount).to.eq(amount);
        expect(body.payment_terms.instalment_period?.instalment_period_code).to.eq('W');
        expect(body.payment_terms.effective_date).to.eq(date);
        cy.get(PAYMENT.effectiveDate).should('contain.text', this.displayDate(date));
      });
    });
    cy.get(PAYMENT.instalmentAmount).should('contain.text', `£${amount.toFixed(2)}`);
    cy.get(PAYMENT.instalmentFrequency).should('contain.text', 'Weekly');
  }

  /** Checks fresh persisted state and the absence of the hold's removal control. */
  public assertReloadedHoldRemoved(): void {
    this.reloadEnforcement().then(({ response }) => {
      expect(response!.body.last_enforcement_action?.enforcement_action.result_id).not.to.eq('NOENF');
    });
    cy.get(L.removeHoldLink).should('not.exist');
    cy.get(ENF.lastEnforcementActionCard).should('not.contain.text', '(NOENF)');
  }

  /**
   * Verifies the reason was stored as a Note and remains visible after reloading history.
   * @param reason Exact removal reason supplied through the form.
   */
  public assertReloadedRemovalNote(reason: string): void {
    cy.get<string>('@enforcementJourneyAccountId').then((id) => {
      // Reload outside history, then use the application's normal tab read in the fresh page.
      cy.get(ENF.tabName).click();
      cy.reload();
      cy.intercept('GET', `/opal-fines-service/defendant-accounts/${id}/history*`).as('liveRemovalNoteRead');
      cy.get(HISTORY.tabName).click();
      cy.wait<unknown, AccountHistory>('@liveRemovalNoteRead').then(({ response }) => {
        expect(response?.statusCode, 'fresh history read through the reloaded History and notes tab').to.eq(200);
        const body = response!.body;
        const items = body.historyItems;
        expect(items, 'historyItems returned by the real account history API').to.be.an('array');
        expect(
          items.some((item) => item.type === 'Note' && item.details?.noteText === reason),
          'saved removal note',
        ).to.be.true;
      });
      cy.contains(HISTORY.tableRows, reason).should('be.visible').and('contain.text', 'Note');
    });
  }

  /** Proves that declining another action did not issue an enforcement save. */
  public assertNoAdditionalAction(): void {
    cy.get('@liveEnforcementSave.all').should('have.length', 0);
  }

  /**
   * Clears client caches and waits for the created account's actual enforcement read.
   * @returns The observed backend response.
   */
  private reloadEnforcement() {
    return cy.get<string>('@enforcementJourneyAccountId').then((id) => {
      cy.get(ENF.tabName).click();
      cy.intercept('GET', `/opal-fines-service/defendant-accounts/${id}/enforcement-status`).as('liveEnforcementRead');
      cy.reload();
      return cy.wait<unknown, EnforcementStatus>('@liveEnforcementRead').then((interception) => {
        expect(interception.response?.statusCode, 'fresh enforcement account read').to.eq(200);
        return interception;
      });
    });
  }

  /**
   * Reads persisted terms without replacing the backend response.
   * @returns The created account's latest terms.
   */
  private readLatestPaymentTerms() {
    return cy
      .get<string>('@enforcementJourneyAccountId')
      .then((id) =>
        cy.request<LatestPaymentTerms>(`/opal-fines-service/defendant-accounts/${id}/payment-terms/latest`),
      );
  }

  /**
   * Formats an API date like the account summary.
   * @param date ISO date saved through the form.
   * @returns The visible UK date.
   */
  private displayDate(date: string): string {
    return new Date(`${date}T12:00:00Z`).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    });
  }
}

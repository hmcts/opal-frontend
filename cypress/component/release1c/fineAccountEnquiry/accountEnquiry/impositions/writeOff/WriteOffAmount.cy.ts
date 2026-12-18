import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { Component } from '@angular/core';
import { provideRouter, Router, RouterOutlet } from '@angular/router';
import { RELEASE_1C_WRITE_OFF_FEATURE_FLAG } from '@app/flows/fines/constants/release-feature-flags.constant';
import { FINES_ACCOUNT_STATE } from '@app/flows/fines/fines-acc/constants/fines-acc-state.constant';
import { FinesAccComponent } from '@app/flows/fines/fines-acc/fines-acc.component';
import { FINES_ACC_WRITE_OFF_ENTRY_MOCK } from '@app/flows/fines/fines-acc/fines-acc-write-off/mocks/fines-acc-write-off-entry.mock';
import { routing } from '@app/flows/fines/fines-acc/routing/fines-acc.routes';
import { FinesAccountStore } from '@app/flows/fines/fines-acc/stores/fines-acc.store';
import { contentDigestInterceptor } from '@hmcts/opal-frontend-common/interceptors/content-digest';
import { httpErrorInterceptor } from '@hmcts/opal-frontend-common/interceptors/http-error';
import { httpRetryInterceptor } from '@hmcts/opal-frontend-common/interceptors/http-retry';
import { AppInsightsService } from '@hmcts/opal-frontend-common/services/app-insights-service';
import { LaunchDarklyService } from '@hmcts/opal-frontend-common/services/launch-darkly-service';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-account-defendant-details-impositions.mock';
import { mount } from 'cypress/angular';
import { WRITE_OFF_AMOUNT_ELEMENTS as AMOUNT } from '../../../../../../shared/selectors/account-enquiry/write-off-amount.locators';

const tag = { tags: ['@JIRA-STORY:PO-12527', '@JIRA-EPIC:PO-3685', '@JIRA-LABEL:account-enquiry', '@R1CWriteOff'] };
const accountId = 77;
const accountPath = 'fines/account/defendant';
const accountUrl = `/${accountPath}/${accountId}`;
const impositionsPath = '/opal-fines-service/defendant-accounts/77/impositions';
const writeUrl = `${impositionsPath}/write-off`;
const cataloguePath = '/opal-fines-service/write-off-codes';
const heading = FINES_ACC_WRITE_OFF_ENTRY_MOCK.accountHeading;
const imposition = OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK.impositions[0];
const rows = [71, 72].map((imposition_id) => ({ ...imposition, imposition_id, imposed_amount: 40, balance: 20 }));
const codes = [
  { category: 'ADMIN', write_off_code_id: 'JCAM-A', reason_description: 'Admin reason' },
  { category: 'JUDICIAL', write_off_code_id: 'J1', reason_description: 'Judicial reason' },
  { category: 'SYSTEM', write_off_code_id: 'S1', reason_description: 'System reason' },
];
const routes =
  routing
    .find(({ path }) => path === 'defendant/:accountId')
    ?.children?.find(({ path }) => path === '')
    ?.children?.filter(({ path }) => path?.startsWith('write-off/')) ?? [];

@Component({
  imports: [RouterOutlet],
  template: '<main id="content"><div class="govuk-grid-row"><router-outlet /></div></main>',
})
class TestRouterOutletComponent {}

@Component({ template: '<h1>Account details</h1>' })
class TestDetailsComponent {}

function mountAmount(type: 'full' | 'partial', catalogue: 'success' | 'failure' | 'empty' = 'success'): void {
  cy.intercept('GET', `/opal-fines-service/defendant-accounts/${accountId}/header-summary`, {
    body: heading,
    headers: { ETag: '"7"' },
  }).as('header');
  cy.intercept('GET', impositionsPath, { body: { impositions: rows }, headers: { ETag: '"7"' } }).as('impositions');
  cy.intercept({ method: 'GET', pathname: cataloguePath }, { write_off_codes: catalogue === 'empty' ? [] : codes }).as(
    'catalogue',
  );
  if (catalogue === 'failure') {
    cy.intercept({ method: 'GET', pathname: cataloguePath, times: 1 }, { statusCode: 404 }).as('catalogueError');
  }
  mount(TestRouterOutletComponent, {
    providers: [
      provideHttpClient(
        withFetch(),
        withInterceptors([httpErrorInterceptor, contentDigestInterceptor, httpRetryInterceptor]),
      ),
      provideRouter([
        {
          path: accountPath,
          component: FinesAccComponent,
          children: [
            {
              path: ':accountId',
              children: [{ path: 'details', component: TestDetailsComponent }, ...routes],
            },
          ],
        },
      ]),
      { provide: LaunchDarklyService, useValue: {} },
      { provide: AppInsightsService, useValue: { logException: cy.stub() } },
    ],
  }).then(({ fixture }) => {
    const injector = fixture.debugElement.injector;
    const store = injector.get(FinesAccountStore);
    const global = injector.get(GlobalStore);
    global.setFeatureFlags({ [RELEASE_1C_WRITE_OFF_FEATURE_FLAG]: true });
    global.setUserState(FINES_ACC_WRITE_OFF_ENTRY_MOCK.userState);
    store.setAccountState({ ...FINES_ACCOUNT_STATE, account_id: accountId, base_version: '"7"' });
    store.setWriteOffType(type);
    if (type === 'partial') store.setWriteOffSelection({ impositionIds: [71, 72], rows, version: '"7"' });
    const router = injector.get(Router);
    return router.navigateByUrl(`${accountUrl}/write-off/amount/${type}`).then((navigated) => {
      expect(navigated).to.equal(true);
      fixture.detectChanges();
      cy.wrap(router, { log: false }).as('router');
    });
  });
}

function enterAdminDetails(): void {
  cy.get(AMOUNT.adminReason).check();
  cy.get(AMOUNT.category).select('JCAM-A');
  cy.get(AMOUNT.details).type('Court record checked');
}

function refreshAtVersion(version: string): void {
  cy.intercept('GET', `/opal-fines-service/defendant-accounts/${accountId}/header-summary`, {
    body: heading,
    headers: { ETag: version },
  }).as('freshHeader');
  cy.intercept('GET', impositionsPath, { body: { impositions: rows }, headers: { ETag: version } }).as(
    'freshImpositions',
  );
}

describe('Write Off Amount', () => {
  it('submits full with the verified balance and returns to Impositions after 204', tag, () => {
    cy.intercept('POST', writeUrl, { statusCode: 204, headers: { ETag: '"8"' } }).as('write');
    mountAmount('full');
    cy.wait('@catalogue').its('request.query.category').should('eq', 'ADMIN,JUDICIAL');
    cy.get('main h1').should(($heading) => expect($heading.text().trim()).to.match(/Full write-off$/));
    const balance = Math.abs(heading.payment_state_summary.account_balance);
    cy.get(AMOUNT.balance).should(
      'contain.text',
      new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(balance),
    );
    cy.get(AMOUNT.amounts).should('not.exist');
    cy.get(AMOUNT.impositionTables).should('not.exist');
    enterAdminDetails();
    cy.get(AMOUNT.submit).click();
    cy.wait('@write').then(({ request }) => {
      expect(request.headers['if-match']).to.equal('"7"');
      expect(request.body).to.deep.equal({
        action_type: 'full',
        category: 'ADMIN',
        write_off_code_id: 'JCAM-A',
        write_off_details: 'Court record checked',
      });
    });
    cy.get('@router').its('url').should('eq', `${accountUrl}/details#impositions`);
  });

  for (const type of ['full', 'partial'] as const) {
    it(`reveals the category after the selected reason on the ${type} form`, tag, () => {
      mountAmount(type);
      cy.wait('@catalogue');
      cy.get(AMOUNT.category).should('not.exist');
      cy.get(AMOUNT.judicialReason).check();
      cy.get(AMOUNT.category).should(($category) => {
        const admin = $category[0].ownerDocument.querySelector(AMOUNT.adminReason)!;
        expect($category[0].compareDocumentPosition(admin) & Node.DOCUMENT_POSITION_FOLLOWING).not.to.equal(0);
      });
      cy.get(AMOUNT.category).select('J1');
      cy.get(AMOUNT.adminReason).check();
      cy.get(AMOUNT.category).should(($category) => {
        const admin = $category[0].ownerDocument.querySelector(AMOUNT.adminReason)!;
        expect(admin.compareDocumentPosition($category[0]) & Node.DOCUMENT_POSITION_FOLLOWING).not.to.equal(0);
      });
      cy.get(AMOUNT.category).should('have.value', '').find('option').should('contain.text', 'Admin reason');
      cy.injectAxe({ axeCorePath: 'node_modules/axe-core/axe.min.js' });
      cy.checkA11y('main');
    });
  }

  it('shows each selected imposition above its amount field and identifies missing amounts by imposition', tag, () => {
    cy.viewport(375, 812);
    mountAmount('partial');
    cy.wait('@catalogue');
    cy.get('main h1').should(($heading) => expect($heading.text().trim()).to.match(/Partial write-off$/));
    cy.get(AMOUNT.impositionTables)
      .should('have.length', 2)
      .each(($table, index) => {
        const id = rows[index].imposition_id;
        cy.wrap($table).find('thead th').should('have.length', 8);
        cy.wrap($table).find('tbody tr').should('have.length', 1).and('contain.text', String(id));
        cy.wrap($table)
          .closest('fieldset')
          .find(AMOUNT.amounts)
          .should('have.id', `facc_write_off_amount_${id}`)
          .and('have.class', 'govuk-input--width-5');
      });

    enterAdminDetails();
    cy.get(AMOUNT.submit).click();
    cy.get(AMOUNT.summary).should('be.focused').find('a').should('have.length', 2);
    for (const { imposition_id: id } of rows) {
      const message = `Enter an amount to write off - ${id}`;
      cy.get(`#facc_write_off_amount_${id}-error-message`).should('contain.text', message);
      cy.contains(`${AMOUNT.summary} a`, message).click();
      cy.focused().should('have.id', `facc_write_off_amount_${id}`);
    }
    cy.get(AMOUNT.category).should('have.value', 'JCAM-A');
    cy.get(AMOUNT.details).should('have.value', 'Court record checked');
  });

  it(
    'locks the partial inputs during the POST and restores them with the shared leave warning after a 422',
    tag,
    () => {
      let rejectWrite!: () => void;
      cy.intercept(
        'POST',
        writeUrl,
        (request) =>
          new Cypress.Promise<void>((resolve) => {
            rejectWrite = () => {
              request.reply({ statusCode: 422 });
              resolve();
            };
          }),
      ).as('write');
      mountAmount('partial');
      cy.wait('@catalogue');
      cy.window().then((win) => {
        expect(win.dispatchEvent(new win.Event('beforeunload', { cancelable: true }))).to.equal(true);
      });
      cy.get(AMOUNT.amounts).eq(0).type('1.25');
      cy.get(AMOUNT.amounts).eq(1).type('2.75');
      cy.get(AMOUNT.balance).should('contain.text', '£4.00');
      enterAdminDetails();
      cy.get(AMOUNT.submit).click();
      cy.contains('[role="status"]', 'Applying the write-off.').should('be.visible');
      cy.get('form[aria-busy="true"]').should('exist');
      cy.get(AMOUNT.amounts).eq(0).should('be.disabled');
      cy.get(AMOUNT.amounts).eq(1).should('be.disabled');
      cy.get(AMOUNT.adminReason).should('be.disabled');
      cy.get(AMOUNT.judicialReason).should('be.disabled');
      cy.get(AMOUNT.category).should('be.disabled');
      cy.get(AMOUNT.details).should('be.disabled');
      cy.wrap(null, { log: false }).should(() => expect(rejectWrite).to.be.a('function'));
      cy.then(() => rejectWrite());

      cy.wait('@write')
        .its('request.body.impositions')
        .should('deep.equal', [
          { imposition_id: 71, write_off_amount: 1.25 },
          { imposition_id: 72, write_off_amount: 2.75 },
        ]);
      cy.contains('[role="alert"]', 'The write-off could not be applied').should('be.visible');
      cy.get('form[aria-busy="false"]').should('exist');
      cy.get(AMOUNT.amounts).eq(0).should('be.enabled').and('have.value', '1.25');
      cy.get(AMOUNT.amounts).eq(1).should('be.enabled').and('have.value', '2.75');
      cy.get(AMOUNT.adminReason).should('be.enabled').and('be.checked');
      cy.get(AMOUNT.judicialReason).should('be.enabled');
      cy.get(AMOUNT.category).should('be.enabled').and('have.value', 'JCAM-A');
      cy.get(AMOUNT.details).should('be.enabled').and('have.value', 'Court record checked');
      cy.window().then((win) => {
        expect(win.dispatchEvent(new win.Event('beforeunload', { cancelable: true }))).to.equal(false);
        cy.wrap(cy.stub(win, 'confirm').returns(false)).as('leaveConfirmation');
      });
      cy.contains('main a', /^Back$/).click();
      cy.get('@leaveConfirmation').should('have.been.calledOnce');
      cy.get('@router').its('url').should('eq', `${accountUrl}/write-off/amount/partial`);
      cy.get('@write.all').should('have.length', 1);
    },
  );

  it('blocks Back without a confirmation while the write request is pending', tag, () => {
    cy.intercept('POST', writeUrl, { statusCode: 204, headers: { ETag: '"8"' }, delay: 2000 }).as('write');
    mountAmount('full');
    cy.wait('@catalogue');
    enterAdminDetails();
    cy.window().then((win) => {
      cy.wrap(cy.stub(win, 'confirm').returns(true)).as('leaveConfirmation');
    });

    cy.get(AMOUNT.submit).click();
    cy.contains('[role="status"]', 'Applying the write-off.').should('be.visible');
    cy.contains('main a', /^Back$/).click();
    cy.get('@router').its('url').should('eq', `${accountUrl}/write-off/amount/full`);
    cy.get('@leaveConfirmation').should('not.have.been.called');
    cy.wait('@write');
    cy.get('@router').its('url').should('eq', `${accountUrl}/details#impositions`);
  });

  it('focuses the correct invalid partial amount using the shared summary', tag, () => {
    mountAmount('partial');
    cy.wait('@catalogue');
    enterAdminDetails();
    cy.get(AMOUNT.amounts).eq(0).type('1.00');
    cy.get(AMOUNT.amounts).eq(1).type('0.005');
    cy.get(AMOUNT.submit).click();
    cy.get(AMOUNT.summary).should('be.focused');
    cy.contains(`${AMOUNT.summary} a`, 'Enter an amount with up to 2 decimal places').should('be.visible');
    cy.press(Cypress.Keyboard.Keys.TAB);
    cy.press(Cypress.Keyboard.Keys.ENTER);
    cy.focused().should('have.id', 'facc_write_off_amount_72');
    cy.get('#facc_write_off_amount_72').should('have.value', '0.005');
    cy.injectAxe({ axeCorePath: 'node_modules/axe-core/axe.min.js' });
    cy.checkA11y('main');
  });

  it('requires a deliberate second submit after a version conflict', tag, () => {
    cy.intercept('POST', writeUrl, { statusCode: 204, headers: { ETag: '"9"' } }).as('committedWrite');
    cy.intercept(
      { method: 'POST', pathname: writeUrl, times: 1 },
      {
        statusCode: 409,
        body: { retriable: false },
      },
    ).as('writeConflict');
    mountAmount('full');
    cy.wait('@catalogue');
    refreshAtVersion('"8"');
    enterAdminDetails();
    cy.get(AMOUNT.submit).click();

    cy.wait(['@writeConflict', '@freshHeader', '@freshImpositions']);
    cy.contains('[role="alert"]', 'The account has changed.').should('be.visible');
    cy.get(AMOUNT.details).should('have.value', 'Court record checked');
    cy.get(AMOUNT.submit).should('be.disabled');
    cy.contains('button', 'Use latest balances').click();
    cy.get('@committedWrite.all').should('have.length', 0);
    cy.get(AMOUNT.submit).click();

    cy.wait('@committedWrite').its('request.headers.if-match').should('equal', '"8"');
    cy.get('@router').its('url').should('eq', `${accountUrl}/details#impositions`);
  });

  it('checks the same account after a gateway timeout and locks an unconfirmed write with a changed ETag', tag, () => {
    cy.intercept('POST', writeUrl, { statusCode: 504 }).as('write');
    mountAmount('partial');
    cy.wait('@catalogue');
    refreshAtVersion('"8"');
    enterAdminDetails();
    cy.get(AMOUNT.amounts).eq(0).type('1.25');
    cy.get(AMOUNT.amounts).eq(1).type('2.75');
    cy.get(AMOUNT.submit).click();

    cy.wait(['@write', '@freshHeader', '@freshImpositions']);
    cy.contains('[role="alert"]', 'We could not confirm the write-off.').should('be.visible');
    cy.get(AMOUNT.amounts).eq(0).should('have.value', '1.25');
    cy.get(AMOUNT.details).should('have.value', 'Court record checked');
    cy.get(AMOUNT.submit).should('be.disabled');
    cy.get('@write.all').should('have.length', 1);
  });

  it('can retry a failed lookup, with the write unavailable while categories are missing', tag, () => {
    mountAmount('full', 'failure');
    cy.wait('@catalogueError');
    cy.get(AMOUNT.submit).should('be.disabled');
    cy.contains('[role="alert"]', 'Write-off categories are unavailable.').should('be.visible');
    cy.contains('button', /^Retry$/).click();
    cy.wait('@catalogue');
    cy.get(AMOUNT.adminReason).check();
    cy.get(AMOUNT.category).should('contain.text', 'Admin reason').and('not.contain.text', 'System reason');
    cy.get(AMOUNT.submit).should('be.enabled');
  });

  it('keeps the write unavailable for a successfully loaded empty catalogue', tag, () => {
    mountAmount('full', 'empty');
    cy.wait('@catalogue');
    cy.contains('[role="status"]', 'There are no write-off categories available.').should('be.visible');
    cy.get(AMOUNT.submit).should('be.disabled');
    cy.contains('button', /^Retry$/).should('not.exist');
  });
});

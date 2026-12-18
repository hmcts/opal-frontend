/// <reference types="cypress-mochawesome-reporter" />

import { DefaultUrlSerializer, provideRouter, Router } from '@angular/router';
import { mount } from 'cypress/angular';
import { OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-account-defendant-details-impositions.mock';
import { FinesAccDefendantDetailsImpositionsTabComponent } from 'src/app/flows/fines/fines-acc/fines-acc-defendant-details/fines-acc-defendant-details-impositions-tab/fines-acc-defendant-details-impositions-tab.component';
import { PAGES_ROUTING_PATHS, PAGES_ROUTING_TITLES } from '@hmcts/opal-frontend-common/pages/routing/constants';
import { FINES_ACC_DEFENDANT_ROUTING_PATHS } from 'src/app/flows/fines/fines-acc/routing/constants/fines-acc-defendant-routing-paths.constant';
import { FINES_ACC_WRITE_OFF_ROUTING_PATHS } from 'src/app/flows/fines/fines-acc/routing/constants/fines-acc-write-off-routing-paths.constant';
import { FINES_ACC_WRITE_OFF_ROUTING_TITLES } from 'src/app/flows/fines/fines-acc/routing/constants/fines-acc-write-off-routing-titles.constant';
import {
  ACCOUNT_ENQUIRY_IMPOSITIONS_ELEMENTS as IMPOSITIONS,
  getImpositionsCell,
  getImpositionsPaginationItem,
} from '../../../../shared/selectors/account-enquiry/account.enquiry.impositions.locators';
import { DOM_ELEMENTS as VERSION_CONTROL } from '../../../../shared/selectors/account-enquiry/account.enquiry.version-control.locators';
import { interceptAuthenticatedUser, interceptUserState } from 'cypress/component/CommonIntercepts/CommonIntercepts';
import { USER_STATE_MOCK_PERMISSION_BU77 } from '../../../CommonIntercepts/CommonUserState.mocks';
import { OPAL_FINES_ACCOUNT_DEFENDANT_AT_A_GLANCE_MOCK } from './mocks/defendant_details_at_glance_mock';
import { DEFENDANT_HEADER_MOCK } from './mocks/defendant_details_mock';
import { WRITE_OFF_ACCOUNT_HEADER_MOCK, WRITE_OFF_HEADING_NOT_FOUND_MOCK } from './mocks/write-off-entry.mock';
import {
  interceptAtAGlance,
  interceptDefendantHeader,
  interceptImpositions,
} from './intercept/defendantAccountIntercepts';
import { IComponentProperties } from './setup/setupComponent.interface';
import { setupAccountEnquiryComponent } from './setup/SetupComponent';
import {
  type IWriteOffEntryOptions,
  setupWriteOffEntry,
  WRITE_OFF_ACCOUNT_PATH_PREFIX,
} from './setup/WriteOffEntrySetup';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { RELEASE_1A_1_2_FEATURE_FLAG } from 'src/app/flows/fines/constants/release-feature-flags.constant';

const ACCOUNT_ENQUIRY_JIRA_LABEL = '@JIRA-LABEL:account-enquiry';
const IMPOSITIONS_STORY_TAG = '@JIRA-STORY:PO-2079';
const IMPOSITIONS_EPIC_TAG = '@JIRA-EPIC:PO-979';
const WRITE_OFF_STORY_TAG = '@JIRA-STORY:PO-12522';
const WRITE_OFF_EPIC_TAG = '@JIRA-EPIC:PO-12491';
const WRITE_OFF_LABEL = /^\s*Write off\s*$/;

const buildTags = (...tags: string[]): string[] => [...tags, ACCOUNT_ENQUIRY_JIRA_LABEL, '@R1B'];

const componentProperties: IComponentProperties = {
  accountId: '77',
  fragments: 'at-a-glance',
  globalStoreFactory: () => {
    const store = new GlobalStore();
    store.setFeatureFlags({ [RELEASE_1A_1_2_FEATURE_FLAG]: true });
    return store;
  },
  interceptedRoutes: ['/access-denied', '../note/add', '../debtor/individual/amend', '../debtor/parentGuardian/amend'],
};

const buildWriteOffTags = (...tags: string[]): string[] => [
  ...tags,
  WRITE_OFF_STORY_TAG,
  WRITE_OFF_EPIC_TAG,
  ACCOUNT_ENQUIRY_JIRA_LABEL,
  '@R1CWriteOff',
];

const { root: writeOffRoot, selectType, denied } = FINES_ACC_WRITE_OFF_ROUTING_PATHS;
const selectWriteOffTypePath = `../${writeOffRoot}/${selectType}`;
const urlSerializer = new DefaultUrlSerializer();

const mountImpositionsActions = (actionCount: 2 | 3) => {
  const actions = [
    { label: 'Test action A', destination: urlSerializer.parse('#test-action-a') },
    { label: 'Test action B', destination: urlSerializer.parse('#test-action-b') },
  ];
  const tabData = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK);
  tabData.impositions = tabData.impositions.slice(0, 3);

  return mount(
    `<main>
      <h1>Account details</h1>
      <a href="#impositions">Impositions tab</a>
      <app-fines-acc-defendant-details-impositions-tab
        id="impositions"
        [tabData]="tabData"
        [actions]="actions"
        [writeOffDecision]="writeOffDecision"
      />
    </main>`,
    {
      imports: [FinesAccDefendantDetailsImpositionsTabComponent],
      providers: [provideRouter([])],
      componentProperties: {
        actions: actions.slice(0, actionCount - 1),
        tabData,
        writeOffDecision: () => 'allowed',
      },
    },
  ).then(({ fixture }) => {
    cy.stub(fixture.debugElement.injector.get(Router), 'navigate').as('writeOffNavigate').resolves(true);
  });
};

const expectSelectedWriteOffType = () => {
  cy.get<ReturnType<typeof cy.stub>>('@writeOffNavigate').should((navigate) => {
    expect(navigate).to.have.been.calledOnce;
    expect(navigate.firstCall.args[0]).to.deep.equal([selectWriteOffTypePath]);
  });
};

const normalizeText = (text: string): string =>
  text
    .replace(/\u00A0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const expectCellText = (selector: string, expected: string) => {
  cy.get(selector)
    .invoke('text')
    .then((text) => {
      expect(normalizeText(text)).to.eq(expected);
    });
};

const expectVisibleCellText = (selector: string, expected: string) => {
  cy.get(selector)
    .find('[aria-hidden="true"]')
    .invoke('text')
    .then((text) => {
      expect(normalizeText(text)).to.eq(expected);
    });
};

const stubRouterNavigateByUrl = () => {
  cy.get('@router').then((router) => {
    cy.stub(router as unknown as { navigateByUrl: (url: unknown) => Promise<boolean> }, 'navigateByUrl')
      .as('routerNavigateByUrl')
      .resolves(true);
  });
};

const setupImpositionsScreen = (
  fragments: IComponentProperties['fragments'] = 'at-a-glance',
  headerMock = structuredClone(DEFENDANT_HEADER_MOCK),
  atAGlanceMock = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_AT_A_GLANCE_MOCK),
  impositionsMock = structuredClone(OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK),
) => {
  const accountId = headerMock.defendant_account_party_id;

  interceptUserState(USER_STATE_MOCK_PERMISSION_BU77);
  interceptDefendantHeader(accountId, headerMock, '123');
  interceptAtAGlance(Number(accountId), atAGlanceMock, '123');
  interceptImpositions(accountId, impositionsMock, '123');

  setupAccountEnquiryComponent({ ...componentProperties, accountId, fragments });
  cy.get(IMPOSITIONS.routerOutlet).should('exist');
};

describe('Account Enquiry Impositions', () => {
  beforeEach(() => {
    interceptAuthenticatedUser();
  });

  it(
    'AC1a, AC1b, AC1c, AC1d, AC1e: fetches impositions when the tab is selected and renders the read-only table with zero-balance formatting',
    { tags: [...buildTags(IMPOSITIONS_STORY_TAG), IMPOSITIONS_EPIC_TAG, '@JIRA-TEST-KEY:PO-7473'] },
    () => {
      setupImpositionsScreen();

      cy.wait('@getAtAGlance');
      cy.get('@getImpositions.all').should('have.length', 0);

      cy.get(IMPOSITIONS.tabName).click();
      cy.wait('@getImpositions');

      cy.get(IMPOSITIONS.pageHeader).should('exist');
      cy.get(IMPOSITIONS.accountInfo).should('exist');
      cy.get(IMPOSITIONS.summaryMetricBar).should('exist');
      cy.get(IMPOSITIONS.tabName).should('have.attr', 'aria-current', 'page');
      cy.get(IMPOSITIONS.component).should('exist');
      cy.get(IMPOSITIONS.heading).should('contain.text', 'Impositions');
      cy.get(IMPOSITIONS.actions).should('not.exist');
      cy.get(IMPOSITIONS.table).should('exist');
      cy.get(IMPOSITIONS.rows).should('have.length', 25);
      cy.get(IMPOSITIONS.component).within(() => {
        cy.get(IMPOSITIONS.readOnlyInputs).should('not.exist');
      });

      expectCellText(getImpositionsCell('date-added', 0), '31 Jan 2025');
      expectCellText(getImpositionsCell('result', 0), 'FO');
      expectCellText(getImpositionsCell('creditor', 0), 'Central Funds');
      expectCellText(getImpositionsCell('imposed-amount', 0), '£200.00');
      expectCellText(getImpositionsCell('paid-amount', 0), '£50.00');
      expectCellText(getImpositionsCell('balance', 0), '£150.00');
      expectCellText(getImpositionsCell('date-imposed', 0), '30 Jan 2025');
      expectCellText(getImpositionsCell('offence', 0), 'Speeding - exceed 30mph on restricted road');
      expectCellText(getImpositionsCell('id', 0), '111111111111');

      cy.get(getImpositionsCell('balance', 1))
        .closest('tr')
        .should('have.class', 'govuk-light-grey-background-colour')
        .and('contain.text', 'Minor Creditor Test Ltd');
      expectVisibleCellText(getImpositionsCell('balance', 1), '—');

      expectVisibleCellText(getImpositionsCell('date-added', 2), '—');
      expectVisibleCellText(getImpositionsCell('date-imposed', 2), '—');
    },
  );

  it(
    'AC2a, AC2b: displays the sentencing court name when available and an em-dash when missing',
    { tags: [...buildTags(IMPOSITIONS_STORY_TAG), IMPOSITIONS_EPIC_TAG, '@JIRA-TEST-KEY:PO-7474'] },
    () => {
      setupImpositionsScreen('impositions');

      cy.wait('@getImpositions');

      expectCellText(getImpositionsCell('imposed-by', 0), 'West London Magistrates Court');
      expectVisibleCellText(getImpositionsCell('imposed-by', 1), '—');
      expectVisibleCellText(getImpositionsCell('imposed-by', 2), '—');
    },
  );

  it(
    'AC3a: clicking a Minor Creditor link routes to the Minor Creditor Details page',
    { tags: [...buildTags(IMPOSITIONS_STORY_TAG), IMPOSITIONS_EPIC_TAG, '@JIRA-TEST-KEY:PO-7475'] },
    () => {
      setupImpositionsScreen('impositions');

      cy.wait('@getImpositions');
      stubRouterNavigateByUrl();

      cy.get(IMPOSITIONS.minorCreditorLink).should('contain.text', 'Minor Creditor Test Ltd').click();

      cy.get('@routerNavigateByUrl')
        .its('lastCall.args.0')
        .then((urlTree) => {
          cy.get('@router').then((router) => {
            const url =
              typeof urlTree === 'string'
                ? urlTree
                : (router as unknown as { serializeUrl: (value: unknown) => string }).serializeUrl(urlTree);

            expect(url).to.eq('/fines/account/minor-creditor/660000000001/details');
          });
        });
    },
  );

  it(
    'AC3b: clicking a Major Creditor link routes to the Major Creditor Details page',
    { tags: [...buildTags(IMPOSITIONS_STORY_TAG), IMPOSITIONS_EPIC_TAG, '@JIRA-TEST-KEY:PO-7476'] },
    () => {
      setupImpositionsScreen('impositions');

      cy.wait('@getImpositions');
      stubRouterNavigateByUrl();

      cy.get(getImpositionsCell('creditor', 0)).find('a').click();

      cy.get('@routerNavigateByUrl')
        .its('lastCall.args.0')
        .then((urlTree) => {
          cy.get('@router').then((router) => {
            const url =
              typeof urlTree === 'string'
                ? urlTree
                : (router as unknown as { serializeUrl: (value: unknown) => string }).serializeUrl(urlTree);

            expect(url).to.contain('/major-creditor/');
          });
        });
    },
  );

  it(
    'AC3c: paginates the impositions table to 25 results per page',
    { tags: [...buildTags(IMPOSITIONS_STORY_TAG), IMPOSITIONS_EPIC_TAG, '@JIRA-TEST-KEY:PO-7477'] },
    () => {
      setupImpositionsScreen('impositions');

      cy.wait('@getImpositions');

      cy.get(IMPOSITIONS.rows).should('have.length', 25);
      cy.get(IMPOSITIONS.pagination).should('exist');
      cy.get(getImpositionsPaginationItem(1)).should('exist');
      cy.get(getImpositionsPaginationItem(2)).should('exist');
      cy.get(IMPOSITIONS.paginationText).should('contain', 'Showing 1 to 25 of 33 total results');
      cy.get(IMPOSITIONS.nextPageButton).click({ force: true });

      cy.get(IMPOSITIONS.rows).should('have.length', 8);
      cy.get(IMPOSITIONS.paginationCurrentPage).should('contain', '2');
      cy.get(IMPOSITIONS.paginationText).should('contain', 'Showing 26 to 33 of 33 total results');
      expectCellText(getImpositionsCell('creditor', 0), 'Major Creditor 23');
      cy.get(IMPOSITIONS.component).should('not.contain.text', 'Central Funds');
    },
  );
});

describe('PO-12522 Write Off acceptance', () => {
  const accountId = WRITE_OFF_ACCOUNT_HEADER_MOCK.defendant_account_id;
  const accountUrl = `/${FINES_ACC_DEFENDANT_ROUTING_PATHS.root}/${accountId}`;
  const impositionsUrl = `${accountUrl}/${FINES_ACC_DEFENDANT_ROUTING_PATHS.children.details}#impositions`;
  const selectTypeUrl = `${accountUrl}/${writeOffRoot}/${selectType}`;
  const deniedUrl = `${accountUrl}/${writeOffRoot}/${denied}`;
  const headingEndpoint = `/opal-fines-service/defendant-accounts/${accountId}/header-summary`;

  beforeEach(() => {
    interceptAuthenticatedUser();
  });

  const openImpositions = (options?: IWriteOffEntryOptions) => {
    setupWriteOffEntry(options);
    cy.wait('@getImpositions');
    cy.get(IMPOSITIONS.table).should('be.visible');
  };

  const getVisibleWriteOffButton = () =>
    cy.get(IMPOSITIONS.component).then(($tab) => {
      // The table and its actions render from the same tab data, so inspect the rendered state once.
      const $button = $tab.find('button').filter((_, button) => WRITE_OFF_LABEL.test(button.textContent ?? ''));
      expect($button, 'Write off button in the rendered Impositions tab').to.have.length(1);
      expect($button).to.be.visible;
      return $button;
    });

  const verifyEligibleControl = () => {
    // Establish that this build can show the action before testing an individual condition that hides it.
    openImpositions();
    getVisibleWriteOffButton();
  };

  const verifyWriteOffHidden = (options: IWriteOffEntryOptions) => {
    verifyEligibleControl();
    cy.then(() => openImpositions(options));
    cy.contains('button', WRITE_OFF_LABEL).should('not.exist');
  };

  const verifyWriteOffHiddenForStatus = (code: string, name: string) => {
    verifyWriteOffHidden({
      heading: { account_status_reference: { account_status_code: code, account_status_display_name: name } },
    });
  };

  it(
    'AC1, AC2. should show Write off and open Select Write Off Type for the owning business unit',
    { tags: [...buildWriteOffTags()] },
    () => {
      openImpositions();

      getVisibleWriteOffButton().click();
      cy.get<Router>('@router').its('url').should('eq', selectTypeUrl);
      cy.contains('h1', /select write[ -]off type/i).should('be.visible');
    },
  );

  it(
    'AC1, AC2. should show Write off and open Write Off Denied for a grant held only in another business unit',
    { tags: [...buildWriteOffTags()] },
    () => {
      openImpositions({ grant: 'other' });

      getVisibleWriteOffButton().click();
      cy.get<Router>('@router').its('url').should('eq', deniedUrl);
      cy.contains('h1', FINES_ACC_WRITE_OFF_ROUTING_TITLES.children.denied).should('be.visible');
    },
  );

  const zeroBalance = { ...WRITE_OFF_ACCOUNT_HEADER_MOCK.payment_state_summary, account_balance: 0 };
  const transferredToScotlandOrNorthernIreland = {
    account_status_code: 'TS',
    account_status_display_name: 'TFO Out (S/NI)',
  };

  it('AC1. should hide Write off when the user has no Write Off grant', { tags: [...buildWriteOffTags()] }, () => {
    verifyWriteOffHidden({ grant: 'none' });
  });

  it('AC1. should hide Write off when the release flag is disabled', { tags: [...buildWriteOffTags()] }, () => {
    verifyWriteOffHidden({ releaseEnabled: false });
  });

  it('AC1. should hide Write off when the account balance is zero', { tags: [...buildWriteOffTags()] }, () => {
    verifyWriteOffHidden({ heading: { payment_state_summary: zeroBalance } });
  });

  it(
    'AC1. should hide Write off when a TFO Out (S/NI) account has a zero balance',
    { tags: [...buildWriteOffTags()] },
    () => {
      verifyWriteOffHidden({
        heading: {
          account_status_reference: transferredToScotlandOrNorthernIreland,
          payment_state_summary: zeroBalance,
        },
      });
    },
  );

  it('AC1. should hide Write off when the account is Consolidated', { tags: [...buildWriteOffTags()] }, () => {
    verifyWriteOffHiddenForStatus('CS', 'Consolidated');
  });

  it('AC1. should hide Write off when the account is Written off', { tags: [...buildWriteOffTags()] }, () => {
    verifyWriteOffHiddenForStatus('WO', 'Written off');
  });

  it(
    'AC1. should hide Write off when the account is TFO to be acknowledged',
    { tags: [...buildWriteOffTags()] },
    () => {
      verifyWriteOffHiddenForStatus('TA', 'TFO to be acknowledged');
    },
  );

  it('AC1. should hide Write off when the account is TFO Out (E/W)', { tags: [...buildWriteOffTags()] }, () => {
    verifyWriteOffHiddenForStatus('TO', 'TFO Out (E/W)');
  });

  it(
    'AC1. should show Write off for an otherwise eligible TFO Out (S/NI) account',
    { tags: [...buildWriteOffTags()] },
    () => {
      openImpositions({ heading: { account_status_reference: transferredToScotlandOrNorthernIreland } });

      getVisibleWriteOffButton();
    },
  );

  it('AC3. should hide Write off when allow_writeoffs is false', { tags: [...buildWriteOffTags()] }, () => {
    verifyWriteOffHidden({ heading: { allow_writeoffs: false } });
  });

  it('AC3. should hide Write off when allow_writeoffs is null', { tags: [...buildWriteOffTags()] }, () => {
    verifyWriteOffHidden({ heading: { allow_writeoffs: null } });
  });

  it('AC3. should hide Write off when allow_writeoffs is omitted', { tags: [...buildWriteOffTags()] }, () => {
    verifyWriteOffHidden({ heading: { allow_writeoffs: undefined } });
  });

  it(
    'AC3. should keep Write off hidden while the account heading is refreshed',
    { tags: [...buildWriteOffTags()] },
    () => {
      verifyEligibleControl();
      cy.then(() => openImpositions({ impositionsETag: '"older-version"' }));

      const refreshedETag = '"write-off-account-v2"';
      let releaseHeading: (() => void) | undefined;
      cy.intercept('GET', headingEndpoint, (request) => {
        return new Cypress.Promise<void>((resolve) => {
          releaseHeading = () => {
            request.reply({ body: WRITE_OFF_ACCOUNT_HEADER_MOCK, headers: { ETag: refreshedETag } });
            resolve();
          };
        });
      }).as('refreshWriteOffHeading');
      cy.then(() => {
        interceptImpositions(
          accountId,
          OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK,
          refreshedETag,
        );
      });

      cy.contains(VERSION_CONTROL.refreshLink, 'Refresh').click();
      cy.wrap(null).should(() => expect(releaseHeading).to.be.a('function'));
      cy.contains('button', WRITE_OFF_LABEL).should('not.exist');
      cy.then(() => releaseHeading?.());
      cy.wait('@refreshWriteOffHeading');
      cy.wait('@getImpositions');

      cy.contains('button', WRITE_OFF_LABEL).should('be.visible');
    },
  );

  it(
    'AC3. should keep Write off hidden if refreshing the account heading fails',
    { tags: [...buildWriteOffTags()] },
    () => {
      verifyEligibleControl();
      cy.then(() => openImpositions({ impositionsETag: '"older-version"', useAppErrorHandling: true }));

      const uncaughtHeadingErrors: string[] = [];
      cy.on('uncaught:exception', (error) => {
        if (error.message.includes('Http failure response for') && error.message.includes(`${headingEndpoint}: 404`)) {
          // Record the uncaught refresh error separately from the AC3 UI assertions.
          uncaughtHeadingErrors.push(error.message);
          return false;
        }
        return undefined;
      });

      cy.intercept('GET', headingEndpoint, {
        statusCode: 404,
        headers: { 'Content-Type': 'application/problem+json' },
        body: WRITE_OFF_HEADING_NOT_FOUND_MOCK,
      }).as('unavailableWriteOffHeading');
      cy.contains(VERSION_CONTROL.refreshLink, 'Refresh').click();
      cy.wait('@unavailableWriteOffHeading').its('response.statusCode').should('eq', 404);

      cy.get<Router>('@router').its('url').should('eq', `/${PAGES_ROUTING_PATHS.children.internalServerError}`);
      cy.contains('h1', PAGES_ROUTING_TITLES.children.internalServerError).should('be.visible');
      cy.contains('button', WRITE_OFF_LABEL).should('not.exist');
      cy.then(() => {
        if (uncaughtHeadingErrors.length > 0) {
          cy.addTestContext({
            title: 'Separate application issue: uncaught account heading refresh error',
            value: uncaughtHeadingErrors,
          });
        }
      });
    },
  );

  it(
    'AC4. should open the direct Select Write Off Type URL for an eligible account',
    { tags: [...buildWriteOffTags()] },
    () => {
      openImpositions({ withApplicationPath: true });

      cy.get<Router>('@router').then((router) =>
        router.navigateByUrl(`${WRITE_OFF_ACCOUNT_PATH_PREFIX}${selectTypeUrl}`),
      );
      cy.get<Router>('@router').its('url').should('eq', `${WRITE_OFF_ACCOUNT_PATH_PREFIX}${selectTypeUrl}`);
      cy.contains('h1', /select write[ -]off type/i).should('be.visible');
    },
  );

  it(
    'AC4. should return a direct form URL to Impositions when eligibility is unconfirmed',
    { tags: [...buildWriteOffTags()] },
    () => {
      openImpositions({ heading: { allow_writeoffs: false }, withApplicationPath: true });

      cy.get<Router>('@router').then((router) =>
        router.navigateByUrl(`${WRITE_OFF_ACCOUNT_PATH_PREFIX}${selectTypeUrl}`),
      );
      cy.get<Router>('@router').its('url').should('eq', `${WRITE_OFF_ACCOUNT_PATH_PREFIX}${impositionsUrl}`);
      cy.get(IMPOSITIONS.table).should('be.visible');
      cy.contains('button', WRITE_OFF_LABEL).should('not.exist');
    },
  );
});

describe('Account Enquiry Impositions actions', () => {
  it('AC1. should render individual buttons for two available actions', { tags: [...buildWriteOffTags()] }, () => {
    mountImpositionsActions(2);

    cy.get(IMPOSITIONS.standaloneActions).should('have.length', 2);
    cy.contains(IMPOSITIONS.standaloneActions, WRITE_OFF_LABEL).should('be.visible');
    cy.get(IMPOSITIONS.actionsMenuToggle).should('not.exist');
  });

  it('AC1. should render the Actions menu for three available actions', { tags: [...buildWriteOffTags()] }, () => {
    mountImpositionsActions(3);

    cy.get(IMPOSITIONS.actionsMenu).should('not.be.visible');
    cy.contains(IMPOSITIONS.actionsMenuToggle, /^\s*Actions\s*$/).should('have.attr', 'aria-expanded', 'false');
    cy.get(IMPOSITIONS.actionsMenuToggle).should('not.have.attr', 'aria-haspopup');
    cy.get(IMPOSITIONS.actionsMenuToggle).click().should('have.attr', 'aria-expanded', 'true');
    cy.get(IMPOSITIONS.menuItems).should('have.length', 3);
    cy.contains(IMPOSITIONS.menuItems, WRITE_OFF_LABEL).should('be.visible');
    cy.get(IMPOSITIONS.standaloneActions).should('not.exist');
  });

  it(
    'AC2, AC5. should navigate to the same destination using the keyboard in both presentations',
    { tags: [...buildWriteOffTags('@JIRA-LABEL:accessibility')] },
    () => {
      mountImpositionsActions(2);
      cy.contains('a', 'Impositions tab').focus();
      cy.press(Cypress.Keyboard.Keys.TAB);
      // Cypress press(Enter) does not activate the focused button in headless Chrome.
      cy.contains(IMPOSITIONS.standaloneActions, WRITE_OFF_LABEL).should('be.focused').type('{enter}');
      expectSelectedWriteOffType();

      cy.then(() => mountImpositionsActions(3));
      cy.contains('a', 'Impositions tab').focus();
      cy.press(Cypress.Keyboard.Keys.TAB);
      cy.get(IMPOSITIONS.actionsMenuToggle).should('be.focused').type('{enter}');
      cy.get(IMPOSITIONS.actionsMenu).should('be.visible');
      cy.get(IMPOSITIONS.actionsMenuToggle).should('be.focused');
      cy.press(Cypress.Keyboard.Keys.TAB);
      cy.contains(IMPOSITIONS.menuItems, WRITE_OFF_LABEL).should('be.focused').type('{enter}');
      expectSelectedWriteOffType();
    },
  );

  it(
    'AC2, AC5. should select Write off by pointer after a keyboard-opened menu loses focus without a target',
    { tags: [...buildWriteOffTags('@JIRA-LABEL:accessibility')] },
    () => {
      mountImpositionsActions(3);

      cy.contains('a', 'Impositions tab').focus();
      cy.press(Cypress.Keyboard.Keys.TAB);
      cy.get(IMPOSITIONS.actionsMenuToggle).should('be.focused').type('{enter}');
      cy.contains(IMPOSITIONS.menuItems, WRITE_OFF_LABEL).should('be.visible');

      // Reproduce WebKit's null-target focusout before completing the pointer click.
      cy.get(IMPOSITIONS.actionsMenuToggle).trigger('focusout', {
        eventConstructor: 'FocusEvent',
        relatedTarget: null,
      });
      cy.get(IMPOSITIONS.actionsMenuToggle).should('have.attr', 'aria-expanded', 'true');
      cy.contains(IMPOSITIONS.menuItems, WRITE_OFF_LABEL).click();
      expectSelectedWriteOffType();
    },
  );

  it(
    'AC5. should close the Actions menu when Tab moves focus back to the table',
    { tags: [...buildWriteOffTags('@JIRA-LABEL:accessibility')] },
    () => {
      mountImpositionsActions(3);

      cy.get(IMPOSITIONS.actionsMenuToggle).click();
      cy.contains(IMPOSITIONS.menuItems, 'Test action B').focus().should('be.focused');
      cy.get(IMPOSITIONS.actionsMenuToggle).should('have.attr', 'aria-expanded', 'true');
      cy.press(Cypress.Keyboard.Keys.TAB);

      cy.get(IMPOSITIONS.table).contains('button', 'Date added').should('be.focused').and('be.visible');
      cy.get(IMPOSITIONS.actionsMenuToggle).should('have.attr', 'aria-expanded', 'false');
      cy.get(IMPOSITIONS.actionsMenu).should('not.be.visible');
    },
  );

  it(
    'AC5. should pass Axe checks for the individual actions and expanded menu',
    { tags: [...buildWriteOffTags('@JIRA-LABEL:accessibility')] },
    () => {
      mountImpositionsActions(2);
      cy.injectAxe({ axeCorePath: 'node_modules/axe-core/axe.min.js' });
      cy.get(IMPOSITIONS.standaloneActions).should('be.visible');
      cy.checkA11y(IMPOSITIONS.component, { includedImpacts: ['critical', 'serious', 'moderate'] });

      cy.then(() => mountImpositionsActions(3));
      cy.get(IMPOSITIONS.actionsMenuToggle).click();
      cy.get(IMPOSITIONS.actionsMenu).should('be.visible');
      cy.checkA11y(IMPOSITIONS.component, { includedImpacts: ['critical', 'serious', 'moderate'] });
    },
  );
});

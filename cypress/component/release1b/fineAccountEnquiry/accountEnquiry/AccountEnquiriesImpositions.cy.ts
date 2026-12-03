import { DefaultUrlSerializer, provideRouter, UrlTree } from '@angular/router';
import { mount } from 'cypress/angular';
import { OPAL_FINES_ACCOUNT_DEFENDANT_DETAILS_IMPOSITIONS_TAB_REF_DATA_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-account-defendant-details-impositions.mock';
import { FINES_ROUTING_PATHS } from '@routing/fines/constants/fines-routing-paths.constant';
import { FinesAccDefendantDetailsImpositionsTabComponent } from 'src/app/flows/fines/fines-acc/fines-acc-defendant-details/fines-acc-defendant-details-impositions-tab/fines-acc-defendant-details-impositions-tab.component';
import { FINES_ACC_DEFENDANT_ROUTING_PATHS } from 'src/app/flows/fines/fines-acc/routing/constants/fines-acc-defendant-routing-paths.constant';
import { FINES_ACC_ROUTING_PATHS } from 'src/app/flows/fines/fines-acc/routing/constants/fines-acc-routing-paths.constant';
import { FINES_ACC_WRITE_OFF_ROUTING_PATHS } from 'src/app/flows/fines/fines-acc/routing/constants/fines-acc-write-off-routing-paths.constant';
import {
  ACCOUNT_ENQUIRY_IMPOSITIONS_ELEMENTS as IMPOSITIONS,
  getImpositionsCell,
  getImpositionsPaginationItem,
} from '../../../../shared/selectors/account-enquiry/account.enquiry.impositions.locators';
import { interceptAuthenticatedUser, interceptUserState } from 'cypress/component/CommonIntercepts/CommonIntercepts';
import { USER_STATE_MOCK_PERMISSION_BU77 } from '../../../CommonIntercepts/CommonUserState.mocks';
import { OPAL_FINES_ACCOUNT_DEFENDANT_AT_A_GLANCE_MOCK } from './mocks/defendant_details_at_glance_mock';
import { DEFENDANT_HEADER_MOCK } from './mocks/defendant_details_mock';
import {
  interceptAtAGlance,
  interceptDefendantHeader,
  interceptImpositions,
} from './intercept/defendantAccountIntercepts';
import { IComponentProperties } from './setup/setupComponent.interface';
import { setupAccountEnquiryComponent } from './setup/SetupComponent';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { RELEASE_1A_1_2_FEATURE_FLAG } from 'src/app/flows/fines/constants/release-feature-flags.constant';

const ACCOUNT_ENQUIRY_JIRA_LABEL = '@JIRA-LABEL:account-enquiry';
const IMPOSITIONS_STORY_TAG = '@JIRA-STORY:PO-2079';
const IMPOSITIONS_EPIC_TAG = '@JIRA-EPIC:PO-979';
const WRITE_OFF_STORY_TAG = '@JIRA-STORY:PO-12522';
const WRITE_OFF_EPIC_TAG = '@JIRA-EPIC:PO-3685';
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

const selectWriteOffTypePath = [
  '',
  FINES_ROUTING_PATHS.root,
  FINES_ACC_ROUTING_PATHS.root,
  FINES_ACC_DEFENDANT_ROUTING_PATHS.root,
  componentProperties.accountId,
  FINES_ACC_WRITE_OFF_ROUTING_PATHS.root,
  FINES_ACC_WRITE_OFF_ROUTING_PATHS.selectType,
].join('/');
const urlSerializer = new DefaultUrlSerializer();

const mountImpositionsActions = (actionCount: 2 | 3) => {
  const actions = [
    { label: 'Write off', destination: urlSerializer.parse(selectWriteOffTypePath) },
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
        (actionSelected)="actionSelected($event)"
      />
    </main>`,
    {
      imports: [FinesAccDefendantDetailsImpositionsTabComponent],
      providers: [provideRouter([])],
      componentProperties: {
        actions: actions.slice(0, actionCount),
        tabData,
        actionSelected: cy.stub().as('actionSelected'),
      },
    },
  );
};

const expectSelectedWriteOffType = () => {
  cy.get<ReturnType<typeof cy.stub>>('@actionSelected').should((actionSelected) => {
    expect(actionSelected).to.have.been.calledOnce;
    const destination: UrlTree = actionSelected.firstCall.args[0];
    expect(urlSerializer.serialize(destination)).to.equal(selectWriteOffTypePath);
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

describe('Account Enquiry Impositions actions', () => {
  it('AC1. should render individual buttons for two available actions', { tags: buildWriteOffTags() }, () => {
    mountImpositionsActions(2);

    cy.get(IMPOSITIONS.standaloneActions).should('have.length', 2);
    cy.contains(IMPOSITIONS.standaloneActions, WRITE_OFF_LABEL).should('be.visible');
    cy.get(IMPOSITIONS.actionsMenuToggle).should('not.exist');
  });

  it('AC1. should render the Actions menu for three available actions', { tags: buildWriteOffTags() }, () => {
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
    'AC2, AC5. should emit the same destination using the keyboard in both presentations',
    { tags: buildWriteOffTags('@JIRA-LABEL:accessibility') },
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
    { tags: buildWriteOffTags('@JIRA-LABEL:accessibility') },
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
    { tags: buildWriteOffTags('@JIRA-LABEL:accessibility') },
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
    { tags: buildWriteOffTags('@JIRA-LABEL:accessibility') },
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

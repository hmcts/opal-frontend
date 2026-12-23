/**
 * @file details.enforcement.actions.ts
 * @description Actions for the Account Details "Enforcement" tab and add override form.
 */
import { ACCOUNT_ENQUIRY_ENFORCEMENT_STATUS_ELEMENTS as ENF } from '../../../../../shared/selectors/account-enquiry/account.enquiry.enforcement.locators';
import { DOM_ELEMENTS as ENF_COURT_CHANGE } from '../../../../../shared/selectors/account-enquiry/account.enquiry.enforcement-court-change.locators';
import { DOM_ELEMENTS as ENF_OVR } from '../../../../../shared/selectors/account-enquiry/account.enquiry.enforcement-override-add.locators';
import { DOM_ELEMENTS as ENF_ACT } from '../../../../../shared/selectors/account-enquiry/account.enquiry.enforcement-action-select.locators';
import { REMOVE_ENFORCEMENT_HOLD_ELEMENTS as ENF_REMOVE_HOLD } from '../../../../../shared/selectors/account-enquiry/account.enquiry.enforcement-hold-remove.locators';
import { DOM_ELEMENTS as ENF_ACTION_ADD } from '../../../../../component/release1b/fineAccountEnquiry/accountEnquiry/locators/account.enquiry.enforcement-action-add.locators';
import { COLLECTION_ORDER_CHANGE_ELEMENTS as COLLO } from '../../../../../shared/selectors/account-enquiry/account.enquiry.collection-order-change.locators';
import { createScopedLogger } from '../../../../../support/utils/log.helper';
import { CommonActions } from '../common/common.actions';

const log = createScopedLogger('AccountDetailsEnforcementActions');

const ENFORCEMENT_OVERRIDE_SUMMARY_TEXT_ALIASES: Record<string, string[]> = {
  'Application made for Benefit Deductions (ABDC)': ['Application made for Benefit Deduction (ABDC)'],
};

/**
 * Actions for the Account Details enforcement tab and add override form.
 */
export class AccountDetailsEnforcementActions {
  private static readonly DEFAULT_TIMEOUT = 30_000;

  private readonly common = new CommonActions();

  /**
   * Normalizes visible text for reliable equality assertions.
   *
   * @param value - Raw text content.
   * @returns Text with collapsed whitespace.
   */
  private normalize(value: string): string {
    return value.replace(/\s+/g, ' ').trim();
  }

  /**
   * Asserts an element contains expected text after normalizing whitespace and casing.
   *
   * @param selector - Element selector.
   * @param expected - Expected text.
   */
  private assertContainsNormalizedText(selector: string, expected: string): void {
    this.common.assertElementContainsNormalizedText(
      selector,
      expected,
      AccountDetailsEnforcementActions.DEFAULT_TIMEOUT,
    );
  }

  /**
   * Selects an option from an accessible autocomplete control.
   *
   * @param selector - Input selector for the autocomplete.
   * @param query - Text to type into the input to filter options.
   * @param optionText - Visible option text to select from the dropdown.
   */
  private selectAutocompleteOption(selector: string, query: string, optionText: string): void {
    cy.get(selector, { timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT })
      .should('be.visible')
      .and('not.be.disabled')
      .click()
      .type('{selectall}{backspace}')
      .type(query, { delay: 0 });

    cy.contains(ENF_OVR.dropdownOptions, optionText, {
      timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT,
    }).click();
    cy.get(selector, { timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT }).should('contain.value', optionText);
  }

  /**
   * Asserts a map of label/value pairs within a specific Enforcement tab card.
   *
   * @param expected - Expected values keyed by visible label text.
   * @param fieldSelectors - Mapping of normalized labels to locators.
   * @param scope - Root selector that must be visible before assertions run.
   */
  private assertMappedValues(
    expected: Record<string, string>,
    fieldSelectors: Record<string, string>,
    scope: string,
  ): void {
    cy.get(scope, { timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT }).should('be.visible');

    Object.entries(expected).forEach(([label, value]) => {
      const normalizedLabel = label.trim().toLowerCase();
      const selector = fieldSelectors[normalizedLabel];

      if (!selector) {
        throw new Error(
          `Unsupported Enforcement tab label "${label}". Supported labels: ${Object.keys(fieldSelectors).join(', ')}`,
        );
      }

      log('assert', 'Asserting Enforcement tab value', { label, value });
      cy.get(selector, { timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT })
        .should('be.visible')
        .invoke('text')
        .then((text) => expect(this.normalize(text).toLowerCase()).to.contain(this.normalize(value).toLowerCase()));
    });
  }

  /**
   * Asserts the Enforcement tab content is visible.
   */
  public assertEnforcementTabVisible(): void {
    log('assert', 'Enforcement tab is visible');
    cy.contains(ENF.tableTitle, 'Enforcement overview', {
      timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT,
    }).should('be.visible');
  }

  /**
   * Asserts the Enforcement overview card values.
   *
   * @param expected - Map of visible labels to expected values.
   */
  public assertEnforcementOverview(expected: Record<string, string>): void {
    const fieldSelectors: Record<string, string> = {
      'collection order status': ENF.collectionOrderStatusValue,
      'days in default': ENF.daysInDefaultValue,
      'enforcement court': ENF.enforcementCourtValue,
    };

    this.assertMappedValues(expected, fieldSelectors, ENF.enforcementOverviewList);
  }

  /**
   * Asserts the last enforcement action card values.
   *
   * @param expected - Map of visible labels to expected values.
   */
  public assertLastEnforcementActionDetails(expected: Record<string, string>): void {
    const fieldSelectors: Record<string, string> = {
      'enforcement action': ENF.enforcementActionValue,
      reason: ENF.reasonValue,
      enforcer: ENF.lastEnfEnforcerValue,
      'days in default': ENF.lastEnforcementActionDaysInDefaultValue,
      'warrant number': ENF.warrantNumberValue,
      'hearing date': ENF.hearingDateValue,
      court: ENF.courtValue,
      'date added': ENF.dateAddedValue,
    };

    this.assertMappedValues(expected, fieldSelectors, ENF.lastEnforcementActionCard);
  }

  /**
   * Asserts the last enforcement action empty-state message.
   *
   * @param expected - Expected empty-state message.
   */
  public assertNoOutstandingEnforcementActionMessage(expected: string): void {
    log('assert', 'No outstanding enforcement action message', { expected });
    cy.get(ENF.lastEnforcementActionCard, { timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT })
      .should('be.visible')
      .and('contain.text', expected);
  }

  /**
   * Opens the add enforcement override form from the Enforcement tab.
   */
  public openAddEnforcementOverrideForm(): void {
    log('navigate', 'Opening add enforcement override form');
    cy.get(ENF.addEnforcementOverrideLink, { timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT })
      .should('be.visible')
      .click();
  }

  /**
   * Opens the add enforcement action form from the Enforcement tab.
   */
  public openAddEnforcementActionForm(): void {
    log('navigate', 'Opening add enforcement action form');
    cy.get(ENF.addEnforcementActionLink, { timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT })
      .should('be.visible')
      .click();
  }

  /**
   * Opens the remove enforcement hold form from the Enforcement tab.
   */
  public openRemoveEnforcementHoldForm(): void {
    log('navigate', 'Opening remove enforcement hold form');
    cy.get('#last-enforcement-action', { timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT })
      .contains('a, button', 'Remove')
      .should('be.visible')
      .click();
  }

  /**
   * Opens the Change Collection Order status form from the Enforcement tab.
   */
  public openChangeCollectionOrderForm(): void {
    log('navigate', 'Opening Change Collection Order status form');
    cy.get(ENF.collectionOrderChange, { timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT })
      .should('be.visible')
      .click();
  }

  /**
   * Asserts the Change Collection Order status page is visible.
   */
  public assertChangeCollectionOrderFormVisible(): void {
    log('assert', 'Change Collection Order status form is visible');
    cy.get(COLLO.pageHeading, { timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT })
      .should('be.visible')
      .and('contain.text', 'Change Collection Order Status');
    cy.get(COLLO.form, { timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT }).should('be.visible');
  }

  /**
   * Asserts the account identifier caption shown on the Change Collection Order status page.
   *
   * @param expected - Expected account identifier text.
   */
  public assertChangeCollectionOrderAccountIdentifier(expected: string): void {
    log('assert', 'Change Collection Order account identifier', { expected });
    cy.get(COLLO.headingWithCaption, { timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT })
      .should('be.visible')
      .and('contain.text', expected);
  }

  /**
   * Selects a Collection Order status option on the change form.
   *
   * @param option - Visible radio label to select.
   */
  public selectCollectionOrderStatus(option: string): void {
    const normalizedOption = option.trim().toLowerCase();
    log('action', 'Selecting Collection Order status', { option });

    if (normalizedOption === 'yes') {
      cy.get(COLLO.yesRadio, { timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT })
        .should('exist')
        .check({ force: true });
      return;
    }

    if (normalizedOption === 'no') {
      cy.get(COLLO.noRadio, { timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT })
        .should('exist')
        .check({ force: true });
      return;
    }

    throw new Error(`Unsupported Collection Order status "${option}". Supported options: Yes, No`);
  }

  /**
   * Submits the Change Collection Order status form.
   */
  public submitChangeCollectionOrderForm(): void {
    log('action', 'Submitting Change Collection Order status form');
    cy.get(COLLO.submitButton, { timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT })
      .should('be.visible')
      .and('not.be.disabled')
      .click();
  }

  /**
   * Clicks cancel on the Change Collection Order status form.
   */
  public cancelChangeCollectionOrderForm(): void {
    log('action', 'Cancelling Change Collection Order status form');
    cy.get(COLLO.cancelLink, { timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT })
      .should('be.visible')
      .click();
  }

  /**
   * Asserts the success banner text shown after changing Collection Order status.
   *
   * @param expected - Expected success message.
   */
  public assertCollectionOrderSuccessBannerText(expected: string): void {
    log('assert', 'Collection Order success banner text', { expected });
    cy.get(ENF.successBanner, { timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT })
      .should('be.visible')
      .find(ENF.successBannerText)
      .should('contain.text', expected);
  }

  /**
   * Asserts the Collection Order summary value shown on the Enforcement tab.
   *
   * @param expected - Expected Collection Order summary value.
   */
  public assertCollectionOrderSummary(expected: string): void {
    log('assert', 'Collection Order summary value', { expected });
    cy.get(ENF.collectionOrderStatus, { timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT })
      .parent()
      .should('contain.text', expected);
  }

  /**
   * Asserts the add enforcement override form is visible.
   */
  public assertAddEnforcementOverrideFormVisible(): void {
    log('assert', 'Add enforcement override form is visible');
    cy.get(ENF_OVR.title, { timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT })
      .should('be.visible')
      .and('contain.text', 'Add enforcement override');
    cy.get(ENF_OVR.enfOverrideDropdown, { timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT })
      .should('be.visible')
      .and('not.be.disabled');
  }

  /**
   * Asserts the add enforcement action form is visible.
   */
  public assertAddEnforcementActionFormVisible(): void {
    log('assert', 'Add enforcement action form is visible');
    cy.get(ENF_ACT.pageTitle, { timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT })
      .should('be.visible')
      .and('contain.text', 'Add enforcement action');
    cy.get(ENF_ACT.actionDropdown, { timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT }).should('be.visible');
  }

  /**
   * Asserts that the Court code autocomplete has populated options.
   */
  public assertCourtCodeAutocompleteDisplayed(): void {
    log('assert', 'Court code autocomplete has populated options');

    cy.get(ENF_ACTION_ADD.courtCodeAutocomplete, {
      timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT,
    })
      .should('be.visible')
      .and('not.be.disabled')
      .click();

    cy.get(ENF_ACTION_ADD.courtCodeOptions, {
      timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT,
    }).should('have.length.greaterThan', 0);
  }

  /**
   * Asserts that court autocomplete options use the Court name (court code) format.
   */
  public assertCourtCodeOptionLabelsUseNameAndCodeFormat(): void {
    cy.get(ENF_ACTION_ADD.courtCodeOptions, {
      timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT,
    }).then(($options) => {
      const optionLabels = [...$options].map((option) => option.textContent?.trim() ?? '');

      cy.log(`Court option labels: ${JSON.stringify(optionLabels)}`);

      expect(optionLabels).to.have.length.greaterThan(0);
      optionLabels.forEach((label) => {
        expect(label).to.match(/^.+ \(\d+\)$/);
      });
    });
  }

  /**
   * Searches for court options using the autocomplete input.
   *
   * @param searchText - Court name or code fragment to search for.
   */
  public searchCourtCodeOptions(searchText: string): void {
    log('action', 'Searching Court code options', { searchText });

    cy.get(ENF_ACTION_ADD.courtCodeAutocomplete, {
      timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT,
    })
      .should('be.visible')
      .click()
      .clear()
      .type(searchText, { delay: 0 });

    cy.get(ENF_ACTION_ADD.courtCodeOptions, {
      timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT,
    })
      .should('be.visible')
      .and('have.length.greaterThan', 0);
  }

  /**
   * Selects the first filtered Court code option and verifies its displayed value.
   */
  public selectFirstCourtCodeOption(): void {
    log('action', 'Selecting the first Court code option');

    cy.get(ENF_ACTION_ADD.courtCodeOptions, {
      timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT,
    })
      .first()
      .invoke('text')
      .then((optionText) => {
        const expectedLabel = this.normalize(optionText);

        cy.get(ENF_ACTION_ADD.courtCodeOptions, {
          timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT,
        })
          .first()
          .click();

        cy.get(ENF_ACTION_ADD.courtCodeAutocomplete, {
          timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT,
        }).should('have.value', expectedLabel);

        const courtCode = expectedLabel.match(/\((\d+)\)$/)?.[1];
        expect(courtCode, 'selected court code').to.not.be.undefined;
        cy.wrap(courtCode, { log: false }).as('selectedCourtCode');
      });
  }

  /**
   * Selects a radio option for a dynamic enforcement action parameter.
   *
   * @param fieldsetSelector - Fieldset selector for the parameter.
   * @param option - Visible radio option label.
   */
  public selectDynamicEnforcementActionRadio(fieldsetSelector: string, option: string): void {
    log('action', 'Selecting dynamic enforcement action radio option', { option });
    cy.get(fieldsetSelector, { timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT })
      .should('be.visible')
      .contains('label', option)
      .click();
  }

  /**
   * Asserts that the selected Court code is displayed in the autocomplete.
   */
  public assertSelectedCourtCodeIsDisplayed(): void {
    log('assert', 'Selected Court code is displayed');

    cy.get(ENF_ACTION_ADD.courtCodeAutocomplete, {
      timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT,
    })
      .should('be.visible')
      .invoke('val')
      .should('match', /^.+ \(\d+\)$/);
  }

  /**
   * Asserts the add new enforcement action form is visible.
   */
  public assertAddNewEnforcementActionFormVisible(): void {
    log('assert', 'Add new enforcement action form is visible');
    cy.get(ENF_ACT.newEnforcementActionPageTitle, { timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT })
      .should('be.visible')
      .and('contain.text', 'Do you want to add a new enforcement action?');
    cy.get(ENF_ACT.newEnforcementActionRadioGroup, {
      timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT,
    }).should('be.visible');
  }

  /**
   * Asserts the remove enforcement hold form is visible.
   */
  public assertRemoveEnforcementHoldFormVisible(): void {
    log('assert', 'Remove enforcement hold form is visible');
    cy.get(ENF_REMOVE_HOLD.pageHeading, { timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT })
      .should('be.visible')
      .and('contain.text', 'Remove enforcement hold');
    cy.get(ENF_REMOVE_HOLD.headingWithCaption, { timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT })
      .should('be.visible')
      .and('contain.text', '–');
    cy.get(ENF_REMOVE_HOLD.reasonInput, { timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT }).should(
      'be.visible',
    );
  }

  /**
   * Asserts the remove enforcement hold account identifier caption.
   *
   * @param expected - Expected account identifier caption text.
   */
  public assertRemoveEnforcementHoldAccountIdentifier(expected: string): void {
    log('assert', 'Remove enforcement hold account identifier', { expected });
    cy.get(ENF_REMOVE_HOLD.headingWithCaption, { timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT })
      .should('be.visible')
      .invoke('text')
      .then((text) => {
        const normalize = (value: string): string => value.replace(/\s+/g, ' ').trim();
        const actual = normalize(text);
        const expectedText = normalize(expected);
        const actualBody = actual.replace(/^[^-–]*[-–]\s*/, '');
        const expectedBody = expectedText.replace(/^[^-–]*[-–]\s*/, '');

        expect(actualBody, 'remove enforcement hold caption').to.contain(expectedBody);
        expect(actual, 'remove enforcement hold caption').to.contain('Remove enforcement hold');
      });
  }

  /**
   * Enters a reason on the remove enforcement hold form.
   *
   * @param reason - Text to enter into the reason field.
   */
  public enterRemoveEnforcementHoldReason(reason: string): void {
    log('action', 'Entering remove enforcement hold reason', { reason });
    cy.get(ENF_REMOVE_HOLD.reasonInput, { timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT })
      .should('be.visible')
      .clear()
      .type(reason, { delay: 0 });
  }

  /**
   * Clicks a button on the remove enforcement hold form by visible text.
   *
   * @param buttonText - Exact button label to click.
   */
  public clickRemoveEnforcementHoldButton(buttonText: string): void {
    log('action', 'Clicking remove enforcement hold button', { buttonText });
    cy.contains(ENF_REMOVE_HOLD.actionButtons, new RegExp(`^${Cypress._.escapeRegExp(buttonText)}$`), {
      timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT,
    })
      .should('be.visible')
      .and('not.be.disabled')
      .click();
  }

  /**
   * Opens the change enforcement court form from the Enforcement tab.
   */
  public openChangeEnforcementCourtForm(): void {
    log('navigate', 'Opening change enforcement court form');
    cy.get(ENF.changeEnforcementCourtLink, { timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT })
      .should('be.visible')
      .click();
  }

  /**
   * Asserts the change enforcement court form is visible.
   */
  public assertChangeEnforcementCourtFormVisible(): void {
    log('assert', 'Change enforcement court form is visible');
    cy.get(ENF_COURT_CHANGE.title, { timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT })
      .should('be.visible')
      .and('contain.text', 'Change enforcement court');
    cy.get(ENF_COURT_CHANGE.enforcementCourtInput, {
      timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT,
    })
      .should('be.visible')
      .and('not.be.disabled');
  }

  /**
   * Selects an enforcement override from the add form.
   *
   * @param resultCode - Enforcement override code to select.
   */
  public selectEnforcementOverride(resultCode: string): void {
    log('action', 'Selecting enforcement override', { resultCode });
    this.selectAutocompleteOption(ENF_OVR.enfOverrideDropdown, resultCode, resultCode);
  }

  /**
   * Selects an enforcement action from the add form.
   *
   * @param resultCode - Enforcement action code to select.
   */
  public selectEnforcementAction(resultCode: string): void {
    log('action', 'Selecting enforcement action', { resultCode });

    cy.get(ENF_ACT.actionDropdown, { timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT })
      .should('be.visible')
      .click()
      .type('{selectall}{backspace}', { force: true })
      .type(resultCode, { delay: 0 })
      .type('{downarrow}{enter}', { force: true });

    cy.get(ENF_ACT.actionDropdown, { timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT }).should(
      'not.have.value',
      '',
    );
  }

  /**
   * Submits the add enforcement action form.
   */
  public submitAddEnforcementActionForm(): void {
    log('action', 'Submitting add enforcement action form');
    cy.get(ENF_ACT.continueButton, { timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT })
      .should('be.visible')
      .and('not.be.disabled')
      .click();
  }

  /**
   * Enters a reason on the add enforcement action details form.
   *
   * @param reason - Enforcement action reason text.
   */
  public enterEnforcementActionReason(reason: string): void {
    log('action', 'Entering enforcement action reason', { reason });
    cy.get(ENF_ACTION_ADD.reasonInput, { timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT })
      .should('be.visible')
      .clear()
      .type(reason, { delay: 0 });
  }

  /** Asserts that the Collection order form displays the Welsh reserve terms field. */
  public assertWelshReserveTermsVisible(): void {
    this.common.assertElementContainsNormalizedText(
      ENF_ACTION_ADD.welshReserveTermsLabel,
      'Reserve terms (if applicable) - Welsh version',
      AccountDetailsEnforcementActions.DEFAULT_TIMEOUT,
    );
    cy.get(ENF_ACTION_ADD.welshReserveTermsInput).should('be.visible');
  }

  /**
   * Enters the English and Welsh reserve terms on the Collection order form.
   * @param english - English reserve terms.
   * @param welsh - Welsh reserve terms.
   */
  public enterReserveTerms(english: string, welsh: string): void {
    cy.get(ENF_ACTION_ADD.reserveTermsInput).should('be.visible').type(english);
    cy.get(ENF_ACTION_ADD.welshReserveTermsInput).should('be.visible').type(welsh);
  }

  /**
   * Opens the saved enforcement details and checks the Welsh response label and value.
   * @param welsh - Expected Welsh reserve terms.
   */
  public assertSavedWelshReserveTerms(welsh: string): void {
    this.assertEnforcementTabVisible();
    cy.get(ENF.lastEnforcementActionCard).contains(ENF.detailsLink, 'Details').click();
    this.assertContainsNormalizedText(ENF.detailsWelshReserveTerms, 'Reserve terms (if applicable) - Welsh version');
    this.assertContainsNormalizedText(ENF.detailsWelshReserveTermsValue, welsh);
  }

  /**
   * Chooses the collection type on the add enforcement action details form.
   *
   * @param option - The collection type option to select.
   */
  public chooseCollectionType(option: string): void {
    log('action', 'Choosing collection type option', { option });

    cy.contains('legend', 'Collection type').parent().contains('label', option).click();
  }

  /**
   * Chooses whether to change existing payment terms on the add enforcement action details form.
   *
   * @param option - Visible option text, usually "Yes" or "No".
   */
  public chooseChangeExistingPaymentTerms(option: string): void {
    log('action', 'Choosing change existing payment terms option', { option });
    cy.contains('legend', 'Do you want to change the existing payment terms?')
      .parent()
      .contains('label', option)
      .click();
  }

  /**
   * Selects a Local Justice Area from the add form.
   *
   * @param localJusticeArea - Visible LJA option text.
   */
  public selectLocalJusticeArea(localJusticeArea: string): void {
    log('action', 'Selecting Local Justice Area', { localJusticeArea });
    this.selectAutocompleteOption(ENF_OVR.localJusticeAreaDropdown, localJusticeArea, localJusticeArea);
  }

  /**
   * Selects an enforcer from the add form.
   *
   * @param enforcer - Visible enforcer option text.
   */
  public selectEnforcer(enforcer: string): void {
    log('action', 'Selecting enforcer', { enforcer });
    this.selectAutocompleteOption(ENF_OVR.enforcerDropdown, enforcer, enforcer);
  }

  /**
   * Stores the current enforcement court summary value under a Cypress alias.
   *
   * @param aliasName - Alias name to store the current value under.
   */
  public storeCurrentEnforcementCourtValue(aliasName: string): void {
    log('action', 'Storing current enforcement court summary value', { aliasName });
    cy.get(ENF.enforcementCourtValue, { timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT })
      .should('be.visible')
      .invoke('text')
      .then((value) => this.normalize(value))
      .then((value) => {
        expect(value, 'current enforcement court value').not.to.eq('');
        cy.wrap(value, { log: false }).as(aliasName);
      });
  }

  /**
   * Selects an enforcement court value that differs from the stored current value.
   *
   * @param currentAliasName - Alias containing the currently displayed enforcement court.
   * @param selectedAliasName - Alias to store the newly selected enforcement court under.
   */
  public selectDifferentEnforcementCourt(currentAliasName: string, selectedAliasName: string): void {
    log('action', 'Selecting a different enforcement court', { currentAliasName, selectedAliasName });
    cy.get(`@${currentAliasName}`).then((currentValue) => {
      const normalizedCurrentValue = this.normalize(String(currentValue ?? ''));

      cy.get(ENF_COURT_CHANGE.enforcementCourtInput, {
        timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT,
      })
        .should('be.visible')
        .click()
        .type('{downarrow}', { force: true });

      cy.get(ENF_COURT_CHANGE.dropdownOptions, {
        timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT,
      }).then(($options) => {
        const selectedValue = [...$options]
          .map((option) => this.normalize(option.textContent ?? ''))
          .find(
            (option) =>
              option && option !== normalizedCurrentValue && !/^select\b/i.test(option) && !/^choose\b/i.test(option),
          );

        expect(selectedValue, 'different enforcement court option').to.be.a('string').and.not.be.empty;

        cy.wrap(selectedValue, { log: false }).as(selectedAliasName);
        cy.contains(ENF_COURT_CHANGE.dropdownOptions, selectedValue as string, {
          timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT,
        }).click();
        cy.get(ENF_COURT_CHANGE.enforcementCourtInput, {
          timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT,
        }).should('have.value', selectedValue as string);
      });
    });
  }

  /**
   * Selects an enforcement court using a previously stored alias value.
   *
   * @param aliasName - Alias containing the enforcement court text to select.
   */
  public selectEnforcementCourtFromAlias(aliasName: string): void {
    log('action', 'Selecting enforcement court from alias', { aliasName });
    cy.get(`@${aliasName}`).then((value) => {
      const enforcementCourt = String(value ?? '');
      this.selectAutocompleteOption(ENF_COURT_CHANGE.enforcementCourtInput, enforcementCourt, enforcementCourt);
    });
  }

  /**
   * Submits the add enforcement override form.
   */
  public submitAddEnforcementOverride(): void {
    log('action', 'Submitting add enforcement override form');
    cy.get(ENF_OVR.addOverrideButton, { timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT })
      .should('be.visible')
      .and('not.be.disabled')
      .click();
  }

  /**
   * Submits the change enforcement court form.
   */
  public submitChangeEnforcementCourt(): void {
    log('action', 'Submitting change enforcement court form');
    cy.get(ENF_COURT_CHANGE.submitButton, { timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT })
      .should('be.visible')
      .and('not.be.disabled')
      .click();
  }

  /**
   * Clicks the cancel link on the add enforcement override form.
   */
  public cancelAddEnforcementOverride(): void {
    log('action', 'Cancelling add enforcement override form');
    cy.get(ENF_OVR.cancelLink, { timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT })
      .contains(/^Cancel$/i)
      .click();
  }

  /**
   * Asserts the success banner text shown after saving.
   *
   * @param expected - Expected success message.
   */
  public assertSuccessBannerText(expected: string): void {
    log('assert', 'Enforcement success banner text', { expected });
    cy.get(ENF.successBanner, { timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT })
      .should('be.visible')
      .find(ENF.successBannerText)
      .should('contain.text', expected);
  }

  /**
   * Asserts the success banner is not visible.
   */
  public assertSuccessBannerNotVisible(): void {
    log('assert', 'Enforcement success banner not visible');
    cy.get(ENF.successBanner).should('not.exist');
  }

  /**
   * Asserts the enforcement court summary row matches a stored alias value.
   *
   * @param aliasName - Alias containing the expected enforcement court value.
   */
  public assertEnforcementCourtMatchesAlias(aliasName: string): void {
    log('assert', 'Enforcement court summary matches alias', { aliasName });
    cy.get(`@${aliasName}`).then((expectedValue) => {
      cy.get(ENF.enforcementCourtValue, { timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT })
        .should('be.visible')
        .invoke('text')
        .then((actualValue) => {
          expect(this.normalize(actualValue)).to.eq(this.normalize(String(expectedValue ?? '')));
        });
    });
  }

  /**
   * Asserts the enforcement override summary values on the Enforcement tab.
   *
   * @param expected - Expected summary values.
   * @param expected.override - Expected enforcement override display text.
   * @param expected.enforcer - Expected enforcer display text.
   * @param expected.lja - Expected Local Justice Area display text.
   */
  public assertEnforcementOverrideSummary(expected: { override?: string; enforcer?: string; lja?: string }): void {
    log('assert', 'Enforcement override summary', expected);

    if (expected.override) {
      this.common.assertElementContainsAnyNormalizedText(
        ENF.enforcementOverrideValue,
        [expected.override, ...(ENFORCEMENT_OVERRIDE_SUMMARY_TEXT_ALIASES[expected.override] ?? [])],
        AccountDetailsEnforcementActions.DEFAULT_TIMEOUT,
      );
    }

    if (expected.lja) {
      this.assertContainsNormalizedText(ENF.localJusticeAreaValue, expected.lja);
    }

    if (expected.enforcer) {
      this.assertContainsNormalizedText(ENF.enfOverrideEnforcer, expected.enforcer);
    }
  }

  /**
   * Asserts the last enforcement action summary value shown on the Enforcement tab.
   *
   * @param expected - Expected enforcement action text.
   */
  public assertEnforcementActionSummary(expected: string): void {
    log('assert', 'Enforcement action summary', { expected });
    cy.get(ENF.enforcementAction, { timeout: AccountDetailsEnforcementActions.DEFAULT_TIMEOUT })
      .parent()
      .should(($row) => {
        expect(this.normalize($row.text()).toLowerCase()).to.contain(this.normalize(expected).toLowerCase());
      });
  }
}

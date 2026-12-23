/**
 * @file account.enquiry.enforcement.locators.ts
 * @description
 * Selector map for the **Account Enquiry – Enforcement** tab.
 * Covers page structure, summary cards, action links, and enforcement detail rows.
 *
 * @remarks
 * - Use these selectors in Cypress component and e2e tests to avoid local duplication.
 * - This map preserves the legacy selector keys used by the existing enforcement spec.
 */
export const ACCOUNT_ENQUIRY_ENFORCEMENT_STATUS_ELEMENTS = {
  headingWithCaption: 'opal-lib-govuk-heading-with-caption',
  headingName: 'h1.govuk-heading-l',
  pageHeader: 'opal-lib-custom-page-header',
  headerLabel: '[opal-lib-custom-account-information-item-label]',
  headerValue: '[opal-lib-custom-account-information-item-value]',

  addNoteButton: 'button[id$="addAccountNote"]',

  summaryMetricBar: 'opal-lib-custom-summary-metric-bar',
  accountInfo: 'opal-lib-custom-account-information',
  parentGuardianTag: '#status',

  tabName: '[subnavitemid="enforcement-tab"] > .moj-sub-navigation__link',
  enforcementOverviewList: '#enforcementOverviewDetails',

  enforcementStatusLink: '.govuk-link',
  addEnforcementActionLink: '.govuk-link:contains("Add enforcement action")',
  addEnforcementOverrideLink: '.govuk-link:contains("Add enforcement override")',
  requestHmrcCheckLink: '.govuk-link:contains("Request an HMRC check")',
  detailsLink: '.govuk-details__summary-text',

  tableTitle: '.govuk-summary-card__title',
  collectionOrderStatus: '#enforcementOverviewDetailsCollection_order_statusKey',
  collectionOrderStatusValue: '#enforcementOverviewDetailsCollection_order_statusValue',
  daysInDefault: '#enforcementOverviewDetailsDays_in_defaultKey',
  daysInDefaultValue: '#enforcementOverviewDetailsDays_in_defaultValue',
  enforcementCourt: '#enforcementOverviewDetailsEnforcement_courtKey',
  enforcementCourtValue: '#enforcementOverviewDetailsEnforcement_courtValue',
  changeEnforcementCourtLink: '#enforcementOverviewDetailsEnforcement_courtActions .govuk-link',
  enforcementAction: '#lastEnforcementActionDetailsEnforcement_actionKey',
  enforcementActionValue: '#lastEnforcementActionDetailsEnforcement_actionValue',
  reason: '#lastEnforcementActionDetailsReasonKey',
  reasonValue: '#lastEnforcementActionDetailsReasonValue',
  lastEnfEnforcer: '#lastEnforcementActionDetailsEnforcerKey',
  lastEnfEnforcerValue: '#lastEnforcementActionDetailsEnforcerValue',
  warrantNumber: '#lastEnforcementActionDetailsWarrant_numberKey',
  warrantNumberValue: '#lastEnforcementActionDetailsWarrant_numberValue',
  dateAdded: '#lastEnforcementActionDetailsDate_addedKey',
  dateAddedValue: '#lastEnforcementActionDetailsDate_addedValue',
  hearingDateValue: '#lastEnforcementActionDetailsHearing_dateValue',
  courtValue: '#lastEnforcementActionDetailsCourtValue',
  lastEnforcementActionDaysInDefaultValue: '#lastEnforcementActionDetailsDays_in_defaultValue',
  enforcementOverride: '#enforcementOverrideDetailsEnforcement_overrideKey',
  enforcementOverrideValue: '#enforcementOverrideDetailsEnforcement_overrideValue',
  enfOverrideEnforcer: '#enforcementOverrideDetailsEnforcerKey',
  localJusticeArea: '#enforcementOverrideDetailsLocal_justice_areaKey',
  localJusticeAreaValue: '#enforcementOverrideDetailsLocal_justice_areaValue',
  lastEnforcementActionCard: '#last-enforcement-action',

  successBanner: 'opal-lib-moj-alert[type="success"]',
  successBannerText: 'opal-lib-moj-alert-content-text',

  detailsDaysInDefault: '#enforcementActionDetailsDaysindefaultKey',
  detailsHearingDate: '#enforcementActionDetailsHearingdateKey',
  detailsSnakeCaseDaysInDefault: '#enforcementActionDetailsDays_in_defaultKey',
  detailsSnakeCaseHearingDate: '#enforcementActionDetailsHearing_dateKey',
  detailsReason: '#enforcementActionDetailsReasonKey',
  detailsWelshReason: '#enforcementActionDetailsCy_reasonKey',
  detailsWelshReasonValue: '#enforcementActionDetailsCy_reasonValue',
  collectionOrderChange: '#enforcementOverviewDetailsCollection_order_statusActions > a',
  detailsWelshReserveTerms: '#enforcementActionDetailsCy_reservetermsKey',
  detailsWelshReserveTermsValue: '#enforcementActionDetailsCy_reservetermsValue',
  actionsColumnHeader: '.govuk-grid-column-one-third > .govuk-\\!-margin-bottom-2',
  changeEnforcementOverrideLink: '#enforcementOverrideDetailsEnforcement_overrideActions > .govuk-link',
  removeEnforcementOverrideLink: '#enforcement-override-summary-card-list .govuk-summary-card__action .govuk-link',
} as const;

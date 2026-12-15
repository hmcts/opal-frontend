@JIRA-LABEL:navigation
Feature: Finance Landing Page
  Background:
    Given I am logged in on the Fines Search landing page with email "opal-test@dev.platform.hmcts.net"

  @JIRA-STORY:PO-3480 @JIRA-EPIC:PO-2439 @R1CFinancialMovements @JIRA-TEST-KEY:PO-12425
  Scenario: Manual cash input is available to an authorised user from the Finance landing page
    # AC1: Finance displays the Manual cash input link.
    # AC1a: the authenticated test user has Process and allocate payments permission.
    # AC1b: the Cash section is displayed with the Manual cash input link.
    When I select the Fines primary navigation item "Finance"
    Then I am taken to the "Finance" Fines landing page
    And I see the following text on the page "Cash"
    And I see the following text on the page "Manual cash input"

  @JIRA-STORY:PO-8691 @JIRA-EPIC:PO-2439 @R1CBankingInterfaces @JIRA-TEST-KEY:PO-12426
  Scenario: Banking interface links are available to an authorised Finance user
    # AC1, AC5a and AC6: the authorised user sees the section, all three links and same-tab links.
    When I select the Fines primary navigation item "Finance"
    Then I am taken to the "Finance" Fines landing page
    And I see the External banking interfaces section and its available links

  @JIRA-STORY:PO-8691 @JIRA-EPIC:PO-2439 @R1CBankingInterfaces
  Scenario Outline: An authorised user can navigate to each banking file viewer
    # AC2, AC3, AC4 and AC6: each visible link opens its intended same-tab destination.
    When I select the Fines primary navigation item "Finance"
    Then I am taken to the "Finance" Fines landing page
    When I open the Finance banking interface link "<link>"
    Then I see the following text on the page "<heading>"

    @JIRA-TEST-KEY:PO-12427
    Examples:
      | link                         | heading                      |
      | Inbound files                | Inbound interface files      |
    @JIRA-TEST-KEY:PO-12428
    Examples:
      | link                         | heading                      |
      | Outbound files               | Outbound interface files     |
    @JIRA-TEST-KEY:PO-12429
    Examples:
      | link                         | heading                      |
      | Upload variant banking files | Upload variant banking files |

  @JIRA-STORY:PO-8684 @JIRA-EPIC:PO-3952 @R1CBankingInterfaces @JIRA-TEST-KEY:PO-12430
  Scenario: An authorised user can navigate to Variant Banking file upload
    # PO-8684 AC1a: an authorised Finance user opens the real Variant Banking upload screen.
    When I select the Fines primary navigation item "Finance"
    Then I am taken to the "Finance" Fines landing page
    When I open the Finance banking interface link "Upload variant banking files"
    Then I see the following text on the page "Upload variant banking files"

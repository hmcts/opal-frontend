@JIRA-LABEL:auto-payments-processing-files @JIRA-EPIC:PO-2116 @R1CFinancialMovements
Feature: Automatic Cash Input - Allocate tills

  Background:
    Given I am logged in on the Fines Search landing page with email "opal-test@dev.platform.hmcts.net"

  @JIRA-STORY:PO-3443 @AC2 @AC2a @AC3 @AC3a @AC3ai @AC3b @AC3bi
  Scenario: AC2, AC2a, AC3, AC3a, AC3ai, AC3b and AC3bi - allocate one till and open the Cash List report
    When I select the Fines primary navigation item "Finance"
    And I am taken to the "Finance" Fines landing page
    And I open Automatic Cash Input Select Business Units
    And I allocate one available till
    Then the till is acknowledged as allocated and no longer available
    And I can open the Cash List report summary list

  @JIRA-STORY:PO-3443 @AC2 @AC2a @AC3 @AC3a @AC3b @AC3bi
  Scenario: Select and allocate all five available tills
    When I select the Fines primary navigation item "Finance"
    And I am taken to the "Finance" Fines landing page
    And I open Automatic Cash Input Select Business Units
    And I select and allocate all five available tills
    Then all five tills are acknowledged as being allocated and no longer available

@JIRA-LABEL:auto-payments-processing-files @JIRA-EPIC:PO-2116 @R1CFinancialMovements
Feature: Automatic Cash Input - Allocate tills accessibility

  Background:
    Given I am logged in on the Fines Search landing page with email "opal-test@dev.platform.hmcts.net"

  @JIRA-STORY:PO-3443 @AC3 @AC3a @AC3bi
  Scenario: Allocate success feedback accessibility
    When I select the Fines primary navigation item "Finance"
    And I am taken to the "Finance" Fines landing page
    And I open Automatic Cash Input Select Business Units
    And I allocate one available till
    Then the till is acknowledged as allocated and no longer available
    And I check the page for accessibility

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

  @JIRA-STORY:PO-3443 @AC1 @AC1a @AC1b @AC5
  Scenario: Allocation selection validation accessibility
    When I select the Fines primary navigation item "Finance"
    And I am taken to the "Finance" Fines landing page
    And I open Automatic Cash Input Select Business Units
    And I request allocation without selecting a till
    Then I check the page for accessibility

  @JIRA-STORY:PO-3443 @AC5
  Scenario: Allocation failure feedback accessibility
    When I select the Fines primary navigation item "Finance"
    And I am taken to the "Finance" Fines landing page
    And I open Automatic Cash Input Select Business Units
    And allocation of an available till fails
    Then I check the page for accessibility

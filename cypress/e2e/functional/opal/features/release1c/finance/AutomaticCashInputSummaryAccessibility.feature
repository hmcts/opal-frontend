@JIRA-LABEL:auto-payments-processing-files @JIRA-LABEL:accessibility @JIRA-EPIC:PO-2468 @JIRA-STORY:PO-2589 @R1CFinancialMovements
Feature: Automatic Cash Input - Till and File Summary Accessibility

  Background:
    Given I am logged in on the Fines Search landing page with email "opal-test@dev.platform.hmcts.net"
    When I select the Fines primary navigation item "Finance"
    And I am taken to the "Finance" Fines landing page
    And I open Automatic Cash Input Select Business Units

  Scenario Outline: AC10 - full <mode> summary accessibility and keyboard return
    When I open the controlled "<mode>" processing summary from its tab
    Then the selected "<mode>" processing summary is displayed without changing payments
    And I check the page for accessibility
    When I return from the processing summary using the keyboard
    Then I return to the originating tab for the "<mode>" processing summary without confirmation

    Examples:
      | mode |
      | Till |
      | File |

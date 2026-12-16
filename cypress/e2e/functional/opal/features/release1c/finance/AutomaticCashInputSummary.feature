@JIRA-LABEL:auto-payments-processing-files @JIRA-EPIC:PO-2468 @JIRA-STORY:PO-2589 @R1CFinancialMovements
Feature: Automatic Cash Input - Till and File Summary

  Background:
    Given I am logged in on the Fines Search landing page with email "opal-test@dev.platform.hmcts.net"
    When I select the Fines primary navigation item "Finance"
    And I am taken to the "Finance" Fines landing page
    And I open Automatic Cash Input Select Business Units

  Scenario Outline: AC1, AC1b, AC1c, AC9, AC9a - open, print and return from a <mode> summary
    When I open the controlled "<mode>" processing summary from its tab
    Then the selected "<mode>" processing summary is displayed without changing payments
    When I print the processing summary using the keyboard
    Then the browser print function is called once for the processing summary
    When I return from the processing summary using the keyboard
    Then I return to the originating tab for the "<mode>" processing summary without confirmation

    Examples:
      | mode |
      | Till |
      | File |

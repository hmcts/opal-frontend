@JIRA-LABEL:navigation
Feature: Fixed Penalty Uploads Accessibility
  Background:
    Given I am logged in on the Fines Search landing page with email "opal-test@dev.platform.hmcts.net"

  @JIRA-STORY:PO-9754 @JIRA-EPIC:PO-7459 @R1CAdministration @R1CBankingInterfaces
  Scenario: Fixed Penalty Uploads placeholder accessibility
    When I select the Fines primary navigation item "Accounts"
    Then I am taken to the "Accounts" Fines landing page
    When I open the "Fixed Penalty uploads" landing page link
    Then I should see the header containing text "Fixed Penalty uploads"
    And I check the page for accessibility

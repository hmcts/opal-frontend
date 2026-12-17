@JIRA-LABEL:navigation
Feature: Fixed Penalty Uploads Accessibility
  Background:
    Given I am logged in on the Fines Search landing page with email "opal-test@dev.platform.hmcts.net"

  @JIRA-STORY:PO-9754 @JIRA-EPIC:PO-7459 @R1CAdministration @R1CBankingInterfaces
  Scenario: Fixed Penalty Uploads placeholder accessibility
    When I open the "Accounts" landing page
    When I open the "Fixed Penalty uploads" landing page link
    Then I should see the header containing text "Fixed Penalty uploads"
    And I check the page for accessibility

  @JIRA-STORY:PO-10324 @JIRA-EPIC:PO-7459 @R1CAdministration
  Scenario: Fixed Penalty Uploads To publish empty state accessibility
    # Requires a dedicated user or isolated dataset with no eligible Submitted VPFPO accounts.
    When I open the "Accounts" landing page
    And I monitor the Fixed Penalty To publish draft accounts request
    When I open the "Fixed Penalty uploads" landing page link
    Then I see the empty Fixed Penalty To publish state
    And I check the page for accessibility

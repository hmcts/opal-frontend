@JIRA-LABEL:fixed-penalty-uploads
Feature: Fixed Penalty uploads - To publish
  Background:
    Given I am logged in on the Fines Search landing page with email "opal-test@dev.platform.hmcts.net"
    When I open the "Accounts" landing page
    And I monitor the Fixed Penalty To publish draft accounts request
    When I open the "Fixed Penalty uploads" landing page link

  @JIRA-EPIC:PO-7459 @JIRA-STORY:PO-10324 @R1CAdministration
  Scenario: Display the empty state when there are no eligible Fixed Penalty tickets
    # Requires a dedicated user or isolated dataset with no eligible Submitted VPFPO accounts.
    Then the Fixed Penalty To publish request uses source "VPFPO"
    And I see the empty Fixed Penalty To publish state

  @JIRA-EPIC:PO-7459 @JIRA-STORY:PO-10324 @R1CAdministration
  Scenario: Navigate to Published and Upload errors tabs
    When I open the Fixed Penalty Uploads tab "Published"
    Then the Fixed Penalty Uploads URL fragment is "published"
    When I open the Fixed Penalty Uploads tab "Upload errors"
    Then the Fixed Penalty Uploads URL fragment is "upload-errors"

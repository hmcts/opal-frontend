@JIRA-LABEL:auto-enforcement @JIRA-STORY:PO-2459 @JIRA-EPIC:PO-2433 @R1CAutoEnforcementConfig
Feature: Amend enforcement values persistence

  @restoreEnforcementValues
  Scenario: Saved enforcement values survive a full page refresh
    Given I am logged in with email "opal-test@dev.platform.hmcts.net"
    And I am amending enforcement values with their original amounts recorded
    When I save different valid enforcement values
    Then the changed enforcement values are displayed with a success message
    And the changed enforcement values remain available after refreshing

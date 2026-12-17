@JIRA-LABEL:auto-enforcement @JIRA-STORY:PO-2459 @JIRA-EPIC:PO-2433 @R1CAutoEnforcementConfig
Feature: Amend enforcement values unsaved changes

  # RGAC1, RGAC1a and RGAC1b: application navigation, rather than a native browser beforeunload prompt.
  Scenario: Leaving Amend enforcement values protects unsaved changes and discards them only after confirmation
    Given I am logged in with email "opal-test@dev.platform.hmcts.net"
    And I have unsaved enforcement value changes
    When I decline the warning about leaving Amend enforcement values for Search
    Then I remain on Amend enforcement values with my edits retained and nothing saved
    When I confirm the warning about leaving Amend enforcement values for Search
    Then I return to the saved enforcement values without the discarded edits

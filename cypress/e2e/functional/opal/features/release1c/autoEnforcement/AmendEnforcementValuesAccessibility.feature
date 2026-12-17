@JIRA-LABEL:auto-enforcement @JIRA-LABEL:accessibility @JIRA-STORY:PO-2459 @JIRA-EPIC:PO-2433 @R1CAutoEnforcementConfig
Feature: Amend enforcement values accessibility

  # AC7a and AAC7/AAC8: browser Axe coverage includes layout and colour contrast.
  Scenario: Amend enforcement values remains accessible before and after validation
    Given I am logged in with email "opal-test@dev.platform.hmcts.net"
    When I amend the Adult collection order enforcement values
    Then I check the page for accessibility
    When both enforcement amounts have validation errors
    Then I check the page for accessibility

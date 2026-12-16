@JIRA-LABEL:auto-enforcement @JIRA-STORY:PO-2459 @JIRA-EPIC:PO-2433 @R1DAutoEnforcementConfig
Feature: Amend enforcement values authentication

  Scenario: An unauthenticated user cannot open Amend enforcement values directly
    Given I do not have an authenticated Opal session
    When I attempt direct access to Amend enforcement values
    Then I am returned to the OPAL sign-in page
    And the Amend enforcement values form is not available

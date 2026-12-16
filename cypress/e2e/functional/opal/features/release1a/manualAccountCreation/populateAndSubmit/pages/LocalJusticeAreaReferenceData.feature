@JIRA-LABEL:manual-account-creation @JIRA-STORY:PO-12829
@ManualAccountCreation @CourtDetails @LjaBackendTestData
Feature: LJA reference data created through backend testing support

  Background:
    Given I am logged in with email "opal-test@dev.platform.hmcts.net"

  @R1A @draft-request-contract @JIRA-TEST-KEY:PO-12829
  Scenario: A newly published LJA is available for selection in a new account
    Given a new LJA reference data record is created through the backend support endpoint
    And I monitor the draft account POST contract
    When I start a fine manual account for business unit "West London" with defendant type "Adult or youth only" and originator type "New"
    And I view the "Court details" task
    And I select the newly created LJA in Court details
    Then the newly created LJA is displayed as selected in Court details
    When I complete manual account creation with the following fields and defaults:
      | Section       | Field                     | Value                                | Imposition |
      | Court         | Prosecutor Case Reference | LJA-CYPRESS                          |            |
      | Offence       | Offence code              | HY35014                              | 1          |
      | Offence       | Date of sentence          | 8 weeks in the past                  | 1          |
      | Offence       | Result code               | Compensation (FCOMP)                 | 1          |
      | Offence       | Amount imposed            | 300                                  | 1          |
      | Offence       | Amount paid               | 100                                  | 1          |
      | Offence       | Creditor type             | Default                              | 1          |
      | Payment terms | Payment term              | Lump sum plus instalments            |            |
      | Payment terms | Lump sum amount           | 150                                  |            |
      | Payment terms | Instalment amount         | 300                                  |            |
      | Payment terms | Payment frequency         | Monthly                              |            |
      | Payment terms | Start date                | 2 weeks in the future                |            |
      | Payment terms | Enforcement action option | Hold enforcement on account (NOENF)  |            |
      | Payment terms | Enforcement reason        | Reason                               |            |
      | Defendant     | First name                | LJA                                  |            |
      | Defendant     | Last name                 | CYPRESS {uniqUpper}                  |            |
      | Defendant     | Address line 1            | 1 Test Street                        |            |
      | Defendant     | Postcode                  | TE1 1ST                              |            |
    Then the task statuses are:
      | Offence details | Provided |
      | Payment terms   | Provided |
      | Personal details| Provided |
    When I monitor draft account create requests
    And I submit the manual account for review
    Then the draft account POST matches the contract for "adultOrYouthOnly" and "Fine"
    And the latest draft account create request should use MAC as the source
    And I see the following text on the page "You've submitted this account for review"

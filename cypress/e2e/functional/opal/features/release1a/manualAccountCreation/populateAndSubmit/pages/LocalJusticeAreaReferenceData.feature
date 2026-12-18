@JIRA-LABEL:manual-account-creation @JIRA-STORY:PO-12829 @JIRA-EPIC:PO-9031
@ManualAccountCreation @CourtDetails @LjaBackendTestData
Feature: LJA reference data created through backend testing support

  Background:
    Given I am logged in with email "opal-test@dev.platform.hmcts.net"

  @R1A @draft-request-contract @JIRA-TEST-KEY:PO-12829
  Scenario: A newly published LJA is available for selection in a new account
    Given a new LJA reference data record is created through the backend support endpoint
    And I monitor the draft account POST contract
    When I start a fine manual account for business unit "West London" with defendant type "Adult or youth only" and originator type "New"
    And I complete manual account creation using the newly created LJA and following fields and defaults:
      | Section        | Field                     | Value                               | Imposition |
      | Court          | Prosecutor Case Reference | LJA123456                           |            |
      | Offence        | Offence code              | HY35014                             | 1          |
      | Offence        | Date of sentence          | 8 weeks in the past                 | 1          |
      | Offence        | Result code               | Compensation (FCOMP)                | 1          |
      | Offence        | Amount imposed            | 300                                 | 1          |
      | Offence        | Amount paid               | 100                                 | 1          |
      | Personal       | Title                     | Mr                                  |            |
      | Personal       | First names               | LJA                                 |            |
      | Personal       | Last name                 | CYPRESS {uniqUpper}                 |            |
      | Personal       | Address line 1            | 1 Test Street                       |            |
      | Personal       | Address line 2            | Test Address                        |            |
      | Personal       | Postcode                  | TE1 1ST                             |            |
      | Personal       | Date of birth             | 01/01/1990                          |            |
      | Personal       | Make and model            | FORD FOCUS                          |            |
      | Personal       | Registration number       | AB12CDE                             |            |
      | Offence        | Creditor type             | Default                             | 1          |
      | Payment terms  | Collection order          | No                                  |            |
      | Payment terms  | Payment term              | Lump sum plus instalments           |            |
      | Payment terms  | Lump sum amount           | 150                                 |            |
      | Payment terms  | Instalment amount         | 300                                 |            |
      | Payment terms  | Payment frequency         | Monthly                             |            |
      | Payment terms  | Start date                | 2 weeks in the future               |            |
      | Payment terms  | Add enforcement action    | Yes                                 |            |
      | Payment terms  | Enforcement action option | Hold enforcement on account (NOENF) |            |
      | Payment terms  | Enforcement reason        | Reason                              |            |
    Then the task statuses are:
      | Offence details | Provided |
      | Payment terms   | Provided |
      | Personal details| Provided |
    When I check the manual account details
    Then the newly created LJA is shown in the manual review Court details summary
    When I monitor draft account create requests
    And I submit the manual account for review
    Then the draft account POST matches the contract for "adultOrYouthOnly" and "Fine"
    And the latest draft account create request should use MAC as the source
    And I see the following text on the page "You've submitted this account for review"

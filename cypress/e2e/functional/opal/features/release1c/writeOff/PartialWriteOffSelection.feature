@JIRA-LABEL:account-enquiry
Feature: Partial write-off imposition selection

  @R1CWriteOff @JIRA-STORY:PO-12526 @JIRA-EPIC:PO-3685
  Scenario: Select impositions to write off and return from amount entry
    Given I am logged in with email "opal-test@dev.platform.hmcts.net"
    And I create a "ayMultiOffenceMultiImposition" draft account with the following details and set status "Publishing Pending" using user "opal-test-10@dev.platform.hmcts.net":
      | Account_status                    | Submitted                   |
      | account.defendant.forenames       | Example                     |
      | account.defendant.surname         | WriteOffSelection{uniq}    |
      | account.prosecutor_case_reference | PCR-SELECT-WO{uniqUpper}    |
    When I search for the account by last name "WriteOffSelection{uniq}" and open the latest result
    And I go to the Impositions tab
    And I continue to partial write-off selection from Impositions
    Then I should see the header containing text "Select impositions to write off against"
    When I continue from the write-off impositions checklist
    Then I should see the error summary containing text "Select 1 or more impositions"
    When I choose the first eligible imposition for write-off
    And I continue from the write-off impositions checklist
    Then the URL should contain "write-off/amount/partial"
    When I go back from partial write-off amount entry
    Then the first eligible imposition should still be checked
    When I cancel write-off imposition selection
    Then I should return to the Impositions tab

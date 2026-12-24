@JIRA-LABEL:account-enquiry
@JIRA-NFR:PO-2322
Feature: Partial write-off imposition selection accessibility

  @R1CWriteOff @JIRA-STORY:PO-12526 @JIRA-EPIC:PO-3685
  Scenario: Check accessibility of partial write-off selection and its validation summary
    Given I am logged in with email "opal-test@dev.platform.hmcts.net"
    And I create a "ayMultiOffenceMultiImposition" draft account with the following details and set status "Publishing Pending" using user "opal-test-10@dev.platform.hmcts.net":
      | Account_status                    | Submitted                  |
      | account.defendant.forenames       | Example                    |
      | account.defendant.surname         | WriteOffAccess{uniq}       |
      | account.prosecutor_case_reference | PCR-ACCESS-WO{uniqUpper}   |
    When I search for the account by last name "WriteOffAccess{uniq}" and open the latest result
    And I go to the Impositions tab
    And I continue to partial write-off selection from Impositions
    Then I should see the header containing text "Select impositions to write off against"
    And I check the page for accessibility
    When I continue from the write-off impositions checklist
    Then I should see the error summary containing text "Select 1 or more impositions"
    And I check the page for accessibility

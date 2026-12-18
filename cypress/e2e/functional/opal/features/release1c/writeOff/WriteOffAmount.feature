@JIRA-LABEL:account-enquiry
Feature: Full and partial write-off amounts

  Background:
    Given I am logged in with email "opal-test@dev.platform.hmcts.net"
    And I create a "ayMultiOffenceMultiImposition" draft account with the following details and set status "Publishing Pending" using user "opal-test-10@dev.platform.hmcts.net":
      | Account_status                    | Submitted              |
      | account.defendant.forenames       | Example                |
      | account.defendant.surname         | WriteOffAmount{uniq}   |
      | account.prosecutor_case_reference | PCR-AMOUNT{uniqUpper}  |
    And I watch the account write-off requests
    When I search for the account by last name "WriteOffAmount{uniq}" and open the latest result
    And I go to the Impositions tab

  @R1CWriteOff @JIRA-STORY:PO-12527 @JIRA-EPIC:PO-3685
  Scenario: Submit a full write-off and read back the details
    When I continue to full write-off amount from Impositions
    Then the full write-off form shows a read-only balance
    When I enter an admin write-off reason and details
    And I submit the write-off amount form
    Then the full write-off is committed and I return to Impositions
    And the full write-off details appear in History and Notes

  @R1CWriteOff @JIRA-STORY:PO-12527 @JIRA-EPIC:PO-3685
  Scenario: Submit partial amounts against two selected impositions
    Given I remember the impositions before write-off
    When I continue to partial write-off selection from Impositions
    And I choose two eligible impositions for write-off
    And I continue from the write-off impositions checklist
    And I enter the partial write-off amounts
    And I enter an admin write-off reason and details
    And I submit the write-off amount form
    Then the partial write-off is committed and I return to Impositions
    And only the selected impositions have received their write-off amounts

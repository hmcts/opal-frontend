@JIRA-LABEL:account-enquiry
@JIRA-NFR:PO-2322
Feature: Write-off amount accessibility

  @R1CWriteOff @JIRA-STORY:PO-12527 @JIRA-EPIC:PO-3685
  Scenario: Open a reason's category and focus the invalid amount by keyboard
    Given I am logged in with email "opal-test@dev.platform.hmcts.net"
    And I create a "ayMultiOffenceMultiImposition" draft account with the following details and set status "Publishing Pending" using user "opal-test-10@dev.platform.hmcts.net":
      | Account_status                    | Submitted                |
      | account.defendant.forenames       | Example                  |
      | account.defendant.surname         | WriteOffAmountA11y{uniq} |
      | account.prosecutor_case_reference | PCR-AMOUNTA11Y{uniqUpper} |
    When I search for the account by last name "WriteOffAmountA11y{uniq}" and open the latest result
    And I go to the Impositions tab
    And I continue to partial write-off selection from Impositions
    And I choose the first eligible imposition for write-off
    And I continue from the write-off impositions checklist
    Then the URL should contain "write-off/amount/partial"
    And I check the page for accessibility
    When I follow the first amount validation error by keyboard
    Then I check the page for accessibility

@JIRA-LABEL:account-enquiry
Feature: Minor creditor payment holds

  @JIRA-STORY:PO-1930 @JIRA-STORY:PO-1934 @JIRA-EPIC:PO-2234 @JIRA-DEFECT:PO-11642
  Scenario Outline: Adding and removing a payment hold preserves the creditor's BACS details in <mode> mode
    Given I am logged in with email "opal-test@dev.platform.hmcts.net"
    And the Fines Service is running in "<mode>" mode
    And a published account exists with an individual minor creditor:
      | prosecutor case reference | PCRMINHOLD{uniqUpper} |
      | first name                | Robin                 |
      | last name                 | Hold{uniq}            |
      | address line 1            | 1 Test Street         |
      | postcode                  | AB1 2CD               |
      | bank account name         | Test Creditor         |
      | sort code                 | 309430                |
      | bank account number       | 12345678              |
      | payment reference         | HOLDTEST              |
    And I am on the Account Search page - Individuals form displayed by default
    When I view the Minor creditors search form
    And I search using the following inputs:
      | minor creditor type  | Individual    |
      | individual last name | Hold{uniq}     |
      | first names          | Robin         |
      | address line 1       | 1 Test Street |
      | postcode             | AB1 2CD       |
    Then I see the Search results page
    When I open the latest matching result from the search results
    And I add the minor creditor payment hold
    And I refresh the minor creditor account
    Then the minor creditor payments should be on hold
    When I go to the Creditor tab
    Then the minor creditor BACS details should be:
      | bank account name   | Test Creditor |
      | sort code           | 309430        |
      | bank account number | 12345678      |
      | payment reference   | HOLDTEST      |
    When I go to the minor creditor At a glance tab
    And I remove the minor creditor payment hold
    And I refresh the minor creditor account
    Then the minor creditor payments should be off hold
    When I go to the Creditor tab
    Then the minor creditor BACS details should be:
      | bank account name   | Test Creditor |
      | sort code           | 309430        |
      | bank account number | 12345678      |
      | payment reference   | HOLDTEST      |

    @R1BDrop2
    Examples: Standard functional
      | mode       |
      | configured |

    @R1BDrop2UatTechJCDE @R1BDrop2UatTechPreprod
    Examples: Legacy UAT
      | mode   |
      | Legacy |

@JIRA-LABEL:account-enquiry @JIRA-LABEL:accessibility
@JIRA-NFR:PO-2322
Feature: Adult Youth Fine Account Enquiry Accessibility

  Background:
    Given I am logged in with email "opal-test@dev.platform.hmcts.net"
    And I clear all approved accounts

  @R1BDrop1 @JIRA-STORY:PO-3395 @JIRA-EPIC:PO-2630
  Scenario: AC6 - Adult Collection Order warning is accessible
    Given I create a "adultOrYouthOnly" draft account with the following details and set status "Publishing Pending" using user "opal-test-10@dev.platform.hmcts.net":
      | Account_status                      | Submitted                   |
      | account.defendant.forenames         | Alex                        |
      | account.defendant.surname           | WarningAccess{uniq}         |
      | account.defendant.email_address_1   | Alex.Warning{uniq}@test.com |
      | account.defendant.dob               | 2001-05-15                  |
      | account.account_type                | Fine                        |
      | account.collection_order_made       | false                       |
      | account.collection_order_made_today | false                       |
    When I search for the account by last name "WarningAccess{uniq}" and open the latest result
    Then I should be on the FAE account details page
    And I should see the permanent Collection Order warning "Account has no Collection Order."
    And I check the page for accessibility

  @R1BDrop1 @JIRA-STORY:PO-1849 @JIRA-STORY:PO-3729 @JIRA-EPIC:PO-2472 @JIRA-TEST-KEY:PO-5459
  Scenario: Enforcement tab accessibility
    Given I create a "adultOrYouthOnly" draft account with the following details and set status "Publishing Pending" using user "opal-test-10@dev.platform.hmcts.net":
      | Account_status                                  | Submitted                     |
      | account.defendant.forenames                     | Erin                          |
      | account.defendant.surname                       | EnfAccess{uniq}               |
      | account.defendant.email_address_1               | Erin.EnfAccess{uniq}@test.com |
      | account.defendant.telephone_number_home         | 02078259314                   |
      | account.account_type                            | Fine                          |
      | account.prosecutor_case_reference               | PCR-AUTO-015                  |
      | account.collection_order_made                   | false                         |
      | account.collection_order_made_today             | false                         |
      | account.payment_card_request                    | false                         |
      | account.defendant.dob                           | 2002-05-15                    |
      | account.payment_terms.enforcements[0].result_id | PRIS                          |

    When the Enforcement tab is displayed for defendant account with last name "EnfAccess{uniq}"
    Then I check the page for accessibility
    And the change enforcement court form is displayed
    And I check the page for accessibility

  @R1BDrop1 @JIRA-STORY:PO-1850 @JIRA-EPIC:PO-2472 @JIRA-TEST-KEY:PO-5460
  Scenario: Add enforcement override page accessibility
    Given I create a "adultOrYouthOnly" draft account with the following details and set status "Publishing Pending" using user "opal-test-10@dev.platform.hmcts.net":
      | Account_status                                  | Submitted                             |
      | account.defendant.forenames                     | Evan                                  |
      | account.defendant.surname                       | EnfOverrideAccess{uniq}               |
      | account.defendant.email_address_1               | Evan.EnfOverrideAccess{uniq}@test.com |
      | account.defendant.telephone_number_home         | 02078259315                           |
      | account.account_type                            | Fine                                  |
      | account.prosecutor_case_reference               | PCR-AUTO-016                          |
      | account.collection_order_made                   | false                                 |
      | account.collection_order_made_today             | false                                 |
      | account.payment_card_request                    | false                                 |
      | account.defendant.dob                           | 2002-05-15                            |
      | account.payment_terms.enforcements[0].result_id | PRIS                                  |

    When the add enforcement override form is displayed for defendant account with last name "EnfOverrideAccess{uniq}"
    Then I check the page for accessibility

  @R1BDrop1 @JIRA-STORY:PO-1782 @JIRA-EPIC:PO-2472 @JIRA-TEST-KEY:PO-5464
  Scenario: Add enforcement action page accessibility
    Given I create a "adultOrYouthOnly" draft account with the following details and set status "Publishing Pending" using user "opal-test-10@dev.platform.hmcts.net":
      | Account_status                                  | Submitted                           |
      | account.defendant.forenames                     | Evan                                |
      | account.defendant.surname                       | EnfActionAccess{uniq}               |
      | account.defendant.email_address_1               | Evan.EnfActionAccess{uniq}@test.com |
      | account.defendant.telephone_number_home         | 02078259315                         |
      | account.account_type                            | Fine                                |
      | account.prosecutor_case_reference               | PCR-AUTO-016                        |
      | account.collection_order_made                   | false                               |
      | account.collection_order_made_today             | false                               |
      | account.payment_card_request                    | false                               |
      | account.defendant.dob                           | 2002-05-15                          |
      | account.payment_terms.enforcements[0].result_id | PRIS                                |

    When the add enforcement action form is displayed for defendant account with last name "EnfActionAccess{uniq}"
    Then I check the page for accessibility

  @R1BDrop1 @JIRA-STORY:PO-1782 @JIRA-EPIC:PO-2630 @JIRA-TEST-KEY:PO-7555
  Scenario: Confirm enforcement action page accessibility
    Given I create a "adultOrYouthOnly" draft account with the following details and set status "Publishing Pending" using user "opal-test-10@dev.platform.hmcts.net":
      | Account_status                                  | Submitted                           |
      | account.defendant.forenames                     | Evan                                |
      | account.defendant.surname                       | EnfActionAccess{uniq}               |
      | account.defendant.email_address_1               | Evan.EnfActionAccess{uniq}@test.com |
      | account.defendant.telephone_number_home         | 02078259315                         |
      | account.account_type                            | Fine                                |
      | account.prosecutor_case_reference               | PCR-AUTO-016                        |
      | account.collection_order_made                   | false                               |
      | account.collection_order_made_today             | false                               |
      | account.payment_card_request                    | false                               |
      | account.defendant.dob                           | 2002-05-15                          |
      | account.payment_terms.enforcements[0].result_id | PRIS                                |

    When the add enforcement action form is displayed for defendant account with last name "EnfActionAccess{uniq}"
    And the enforcement action is "Collection order (COLLO)"
    And I continue to the confirm enforcement action page
    Then I check the page for accessibility

  @R1BDrop2 @JIRA-STORY:PO-11609 @JIRA-EPIC:PO-11478
  Scenario: A Collection order form with Welsh fields is accessible
    Given I create a "adultOrYouthOnly" draft account with the following details and set status "Publishing Pending" using user "opal-test-10@dev.platform.hmcts.net":
      | Account_status                                    | Submitted                             |
      | account.defendant.forenames                       | Evan                                  |
      | account.defendant.surname                         | WelshEnforcementAccess{uniq}          |
      | account.defendant.email_address_1                 | WelshEnforcementAccess{uniq}@test.com |
      | account.account_type                              | Fine                                  |
      | account.prosecutor_case_reference                 | PCR-COLLO-{uniqUpper}                 |
      | account.collection_order_made                     | false                                 |
      | account.collection_order_made_today               | false                                 |
      | account.payment_card_request                      | false                                 |
      | account.defendant.dob                             | 2002-05-15                            |
      | account.defendant.debtor_detail.document_language | CY                                    |
      | account.defendant.debtor_detail.hearing_language  | EN                                    |
      | account.payment_terms.enforcements[0].result_id   | PRIS                                  |
    When the add enforcement action form is displayed for defendant account with last name "WelshEnforcementAccess{uniq}"
    And the enforcement action is "Collection order (COLLO)"
    And I continue to the confirm enforcement action page
    Then the Welsh reserve terms field should be displayed
    And I check the page for accessibility

  @R1BDrop1 @JIRA-STORY:PO-1785 @JIRA-EPIC:PO-1675 @JIRA-TEST-KEY:PO-10029
  Scenario: Remove enforcement hold page accessibility
    Given I create a "adultOrYouthOnly" draft account with the following details and set status "Publishing Pending" using user "opal-test-10@dev.platform.hmcts.net":
      | Account_status                                  | Submitted                           |
      | account.defendant.forenames                     | Evan                                |
      | account.defendant.surname                       | EnfRemoveAccess{uniq}               |
      | account.defendant.email_address_1               | Evan.EnfRemoveAccess{uniq}@test.com |
      | account.defendant.telephone_number_home         | 02078259315                         |
      | account.account_type                            | Fine                                |
      | account.prosecutor_case_reference               | PCR-AUTO-019                        |
      | account.collection_order_made                   | false                               |
      | account.collection_order_made_today             | false                               |
      | account.payment_card_request                    | false                               |
      | account.defendant.dob                           | 2002-05-15                          |
      | account.payment_terms.enforcements[0].result_id | NOENF                               |

    When the remove enforcement hold screen is displayed for defendant account with last name "EnfRemoveAccess{uniq}"
    Then I check the page for accessibility

  @R1BDrop1 @JIRA-STORY:PO-2635 @JIRA-EPIC:PO-2621 @JIRA-TEST-KEY:PO-9563
  Scenario: History and notes tab accessibility
    Given I create a "adultOrYouthOnly" draft account with the following details and set status "Publishing Pending" using user "opal-test-10@dev.platform.hmcts.net":
      | Account_status                          | Submitted                           |
      | account.defendant.title                 | Ms                                  |
      | account.defendant.forenames             | Hannah                              |
      | account.defendant.surname               | HistoryAccess{uniq}                 |
      | account.defendant.email_address_1       | Hannah.HistoryAccess{uniq}@test.com |
      | account.defendant.telephone_number_home | 02078259314                         |
      | account.account_type                    | Fine                                |
      | account.prosecutor_case_reference       | PCR-AUTO-027                        |
      | account.collection_order_made           | false                               |
      | account.collection_order_made_today     | false                               |
      | account.payment_card_request            | false                               |
      | account.defendant.dob                   | 2002-05-15                          |
    And the History and notes API is stubbed with standard tab data

    When I search for the account by last name "HistoryAccess{uniq}" and open the latest result
    And I go to the History and notes tab
    Then I check the page for accessibility

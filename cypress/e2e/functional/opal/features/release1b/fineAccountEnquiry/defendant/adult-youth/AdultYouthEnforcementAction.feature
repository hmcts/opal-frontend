@JIRA-LABEL:account-enquiry
Feature: Adult Youth Enforcement Action
  As an Opal user
  I want to add an enforcement action from account enquiry
  So that I can select an eligible action for the account

  Background:
    Given I am logged in with email "opal-test@dev.platform.hmcts.net"
    And I clear all approved accounts

  Rule: Adult or youth account
    Background:
      Given I create a "adultOrYouthOnly" draft account with the following details and set status "Publishing Pending" using user "opal-test-10@dev.platform.hmcts.net":
        | Account_status                          | Submitted                   |
        | account.defendant.forenames             | Frank                       |
        | account.defendant.surname               | AddEnfAction{uniq}          |
        | account.defendant.email_address_1       | Frank.action{uniq}@test.com |
        | account.defendant.telephone_number_home | 02078259316                 |
        | account.account_type                    | Fine                        |
        | account.prosecutor_case_reference       | PCR-AUTO-021                |
        | account.collection_order_made           | false                       |
        | account.collection_order_made_today     | false                       |
        | account.payment_card_request            | false                       |
        | account.defendant.dob                   | 2002-05-15                  |

      When the Enforcement tab is displayed for defendant account with last name "AddEnfAction{uniq}"

    @R1BDrop1 @JIRA-DEFECT:PO-12054 @JIRA-EPIC:PO-1675
    Scenario: Hearing-generating enforcement actions cannot be selected
      When the add enforcement action form is displayed
      Then enforcement action "SUMM" should be unavailable for selection
      When the enforcement action is "CLAMPO"
      And I continue to the confirm enforcement action page
      Then I should see the header containing text "Clamping Order (CLAMPO)"

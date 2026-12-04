@JIRA-LABEL:manual-cash-input @JIRA-EPIC:PO-2660 @JIRA-STORY:PO-3672 @R1CFinancialMovements
Feature: Manual Cash Input - Check Court Fee

  Background:
    Given I am logged in on the Fines Search landing page with email "opal-test@dev.platform.hmcts.net"
    When I select the Fines primary navigation item "Finance"
    And I am taken to the "Finance" Fines landing page
    And I open Manual Cash Input
    And I create a till
    And I select "Camden and Islington"
    And I continue
    And I add a payment to the till
    And I continue with payment category "courtFee"

  Scenario: AC1, AC2, AC4b, AC6 - save a reviewed payment and update it through Change
    When I submit a CF001 court fee payment of "25.00" for "2" items
    And I complete court fee payment details for company "Example Ltd"
    Then the court fee review field "amount" shows "£25.00"
    And the court fee review field "payer-name" shows "Example Ltd"
    When I enter court fee suspense note "Court fee payment"
    And I save the court fee payment and "review"
    Then the till contains 1 court fee payments including amount "£25.00"
    When I change the saved court fee payment
    Then the court fee suspense note remains "Court fee payment"
    When I change court fee review field "payer-name"
    And I complete court fee payment details for company "Updated Example Ltd"
    Then the court fee review field "payer-name" shows "Updated Example Ltd"
    When I enter court fee suspense note "Updated court fee payment"
    And I save the court fee payment and "review"
    Then the till contains 1 court fee payments including amount "£25.00"
    When I change the saved court fee payment
    Then the court fee review field "payer-name" shows "Updated Example Ltd"
    And the court fee suspense note remains "Updated court fee payment"

  Scenario: AC7, AC8 - add another payment and handle both cancellation choices
    When I submit a CF001 court fee payment of "25.00" for "2" items
    And I complete court fee payment details for company "Example Ltd"
    When I enter court fee suspense note "First payment"
    And I save the court fee payment and "add"
    Then I remain on Payment Category
    When I continue with payment category "courtFee"
    Then the Court Fee Details form is blank
    When I submit a CF001 court fee payment of "12.50" for "1" items
    And I complete court fee payment details for company "Second Example Ltd"
    And I enter court fee suspense note "Second payment"
    And I cancel Check Court Fee and "decline" the warning
    Then I see Check Court Fee
    And the court fee suspense note remains "Second payment"
    And the court fee review field "payer-name" shows "Second Example Ltd"
    When I cancel Check Court Fee and "accept" the warning
    Then the till contains 1 court fee payments including amount "£25.00"
    When I add a payment to the till
    And I continue with payment category "courtFee"
    Then the Court Fee Details form is blank
    When I submit a CF001 court fee payment of "12.50" for "1" items
    Then the court fee payer details are blank
    When I complete court fee payment details for company "Second Example Ltd"
    Then the court fee suspense note remains ""
    When I enter court fee suspense note "Second payment"
    And I save the court fee payment and "review"
    Then the till contains 2 court fee payments including amount "£25.00"
    And the till contains 2 court fee payments including amount "£12.50"

  Scenario: AC3 - review an overpayment
    When I submit a CF001 court fee payment of "30.00" for "2" items
    And I confirm the overpayment
    And I complete court fee payment details for company "Example Ltd"
    Then the court fee review shows an overpayment of "£5.00"

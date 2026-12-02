@JIRA-LABEL:manual-cash-input @JIRA-LABEL:accessibility @JIRA-EPIC:PO-2660 @JIRA-STORY:PO-3672 @R1CFinancialMovements
Feature: Manual Cash Input - Check Court Fee Accessibility

  Scenario: Check Court Fee is accessible before and after required-note validation
    Given I am logged in on the Fines Search landing page with email "opal-test@dev.platform.hmcts.net"
    When I select the Fines primary navigation item "Finance"
    And I am taken to the "Finance" Fines landing page
    And I open Manual Cash Input
    And I create a till
    And I select "Camden and Islington"
    And I continue
    And I add a payment to the till
    And I continue with payment category "courtFee"
    And I submit a CF001 court fee payment of "25.00" for "2" items
    And I complete court fee payment details for company "Example Ltd"
    Then I see Check Court Fee
    And I check the page for accessibility
    When I save the court fee payment and "review"
    Then the court fee suspense note is required
    And I check the page for accessibility

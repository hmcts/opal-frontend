@JIRA-LABEL:suspense @JIRA-EPIC:PO-9026 @functional @JIRA-LABEL:accessibility
Feature: Suspense item search and results accessibility

  # Uses the existing authenticated test users and their live BU permissions.
  # No suspense items or manually inserted local DB records are required.
  @JIRA-STORY:PO-9763 @R1CFinancialMovements
  Scenario: AC9, AC11 - Single BU search and validation accessibility
    Given I am logged in with email "opal-test-3@dev.platform.hmcts.net"
    When I open the suspense item search page
    Then I should see the header "Search for suspense item" and the URL should contain "/fines/suspense-item/search"
    And the suspense search displays only business unit "Hertfordshire"
    And I check the page for accessibility
    When I submit the suspense search without criteria
    Then the suspense search requires a reference without starting a lookup
    And I check the page for accessibility

  @JIRA-STORY:PO-9763 @R1CFinancialMovements
  Scenario: AC9, AC11 - Multiple BU search and validation accessibility
    Given I am logged in with email "opal-test@dev.platform.hmcts.net"
    When I open the suspense item search page
    Then I should see the header "Search for suspense item" and the URL should contain "/fines/suspense-item/search"
    And the suspense search requires a business unit selection
    And I check the page for accessibility
    When I submit the suspense search without criteria
    Then the suspense search requires a reference without starting a lookup
    And the suspense search also shows a required business unit error
    And I check the page for accessibility

  # Audit the complete application page, including its authenticated shell.
  # Detailed form-state checks belong to the component spec.
  @JIRA-STORY:PO-9764 @R1CSuspense
  Scenario: AC6, AC9 - Not-found results page accessibility
    Given I am logged in with email "opal-test@dev.platform.hmcts.net"
    And the suspense summary service returns controlled not-found results
    When I search for suspense reference "987654321" in business unit "West London"
    Then I should see the header "Suspense item not found" and the URL should contain "/fines/suspense-item/987654321/results"
    And the suspense lookup and results use business unit 73 named "West London" and reference "987654321"
    And I check the page for accessibility

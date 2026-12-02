@JIRA-LABEL:suspense @JIRA-LABEL:accessibility @JIRA-EPIC:PO-9026 @JIRA-STORY:PO-9764 @R1CSuspense @functional
Feature: Suspense item results accessibility

  # Audit the complete application page, including its authenticated shell.
  # Detailed form-state checks belong to the component spec.
  Scenario: AC6, AC9 - Not-found results page accessibility
    Given I am logged in with email "opal-test@dev.platform.hmcts.net"
    And the suspense summary service returns controlled not-found results
    When I search for suspense reference "987654321" in business unit "West London"
    Then I should see the header "Suspense item not found" and the URL should contain "/fines/suspense-item/987654321/results"
    And the suspense lookup and results use business unit 73 named "West London" and reference "987654321"
    And I check the page for accessibility

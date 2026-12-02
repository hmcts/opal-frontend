@JIRA-LABEL:suspense @JIRA-EPIC:PO-9026 @JIRA-STORY:PO-9764 @R1CSuspense @functional
Feature: Suspense item results

  # Authentication and permitted BUs are live. Only summary responses are
  # controlled; this journey does not depend on temporary local DB records.
  Scenario: AC1, AC3, AC4, AC5, AC8 - Retry an unsuccessful search and return with the business unit retained
    Given I am logged in with email "opal-test@dev.platform.hmcts.net"
    And the suspense summary service returns controlled not-found results
    When I search for suspense reference "987654321" in business unit "West London"
    Then I should see the header "Suspense item not found" and the URL should contain "/fines/suspense-item/987654321/results"
    And the suspense lookup and results use business unit 73 named "West London" and reference "987654321"
    When I retry the suspense search with reference "987654322"
    Then I should see the header "Suspense item not found" and the URL should contain "/fines/suspense-item/987654322/results"
    And the suspense lookup and results use business unit 73 named "West London" and reference "987654322"
    When I return from suspense results using Back
    Then I should see the header "Search for suspense item" and the URL should contain "/fines/suspense-item/search"
    And the returned suspense search has business unit "West London" retained

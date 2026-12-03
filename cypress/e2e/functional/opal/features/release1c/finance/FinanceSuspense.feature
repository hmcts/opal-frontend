@JIRA-LABEL:suspense @JIRA-EPIC:PO-9026 @functional
Feature: Suspense item search and results

  # Authentication and BU permission retrieval are live. Only summary responses
  # are controlled, so these scenarios do not depend on local QA DB records.
  @JIRA-STORY:PO-9763 @R1CFinancialMovements
  Scenario Outline: AC4, AC7 - A single-BU user initiates a search with <permission> permission
    Given I am logged in with email "<email>"
    When I open the suspense item search page
    Then the suspense search displays only business unit "<businessUnit>"
    When the suspense summary service provides controlled search records
    And I search for suspense reference "001234"
    Then the suspense lookup uses business unit <businessUnitId> and reference "1234"

    Examples:
      | permission | email                             | businessUnit  | businessUnitId |
      | View       | opal-test-3@dev.platform.hmcts.net | Hertfordshire | 26             |
      | Manage     | opal-test-4@dev.platform.hmcts.net | Bristol       | 47             |

  @JIRA-STORY:PO-9763 @R1CFinancialMovements
  Scenario: AC3, AC5c, AC7 - A multi-BU user changes context and searches successive references
    Given I am logged in with email "opal-test@dev.platform.hmcts.net"
    When I open the suspense item search page
    Then the suspense search requires a business unit selection
    And the suspense search offers all and only business units authorised for suspense
    When the suspense summary service provides controlled search records
    And I select suspense search business unit "West London"
    And I search for suspense reference "1234"
    Then the suspense lookup uses business unit 73 and reference "1234"
    When I return from suspense results using Back
    Then the returned suspense search has business unit "West London" retained
    When I select suspense search business unit "Camberwell Green"
    And I search for suspense reference "1234"
    Then the suspense lookup uses business unit 77 and reference "1234"
    When I return from suspense results using Back
    Then the returned suspense search has business unit "Camberwell Green" retained
    When I search for suspense reference "00123456789012345678"
    Then the suspense lookup uses business unit 77 and reference "123456789012345678"
    When I return from suspense results using Back
    Then the returned suspense search has business unit "Camberwell Green" retained

  @JIRA-STORY:PO-9763 @R1CFinancialMovements
  Scenario: AC10h - Business unit retrieval failure uses the standard service error page
    Given I am logged in with email "opal-test-3@dev.platform.hmcts.net"
    When I open the suspense item search while business units are unavailable
    Then I should see the header "Sorry, there is a problem with the service" and the URL should contain "/error/internal-server"

  # Authentication and permitted BUs are live. Only summary responses are
  # controlled; this journey does not depend on temporary local DB records.
  @JIRA-STORY:PO-9764 @R1CSuspense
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

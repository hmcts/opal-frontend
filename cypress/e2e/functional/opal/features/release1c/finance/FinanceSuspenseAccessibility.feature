@JIRA-LABEL:suspense @JIRA-LABEL:accessibility @JIRA-EPIC:PO-9026 @JIRA-STORY:PO-9763 @R1CFinancialMovements
Feature: Suspense item search accessibility

  # Uses the existing authenticated test users and their live BU permissions.
  # No suspense items or manually inserted local DB records are required.
  Scenario Outline: AC9, AC11 - Single BU search and validation accessibility with <permission> permission
    Given I am logged in with email "<email>"
    When I open the suspense item search page
    Then I should see the header "Search for suspense item" and the URL should contain "/fines/suspense-item/search"
    And the suspense search displays only business unit "<businessUnit>"
    And I check the page for accessibility
    When I submit the suspense search without criteria
    Then the suspense search requires a reference without starting a lookup
    And I check the page for accessibility

    Examples:
      | permission | email                                 | businessUnit  |
      | View       | opal-test-3@dev.platform.hmcts.net     | Hertfordshire |
      | Manage     | opal-test-4@dev.platform.hmcts.net     | Bristol       |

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

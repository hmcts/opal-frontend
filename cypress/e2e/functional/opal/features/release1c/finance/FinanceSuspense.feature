@JIRA-LABEL:suspense @JIRA-EPIC:PO-9026 @JIRA-STORY:PO-9763 @R1CFinancialMovements
Feature: Suspense item search

  # Authentication and BU permission retrieval are live. Only summary responses
  # are controlled, so these scenarios do not depend on local QA DB records.
  # Results navigation is delivered by PO-9764/PO-9765, outside PO-9763.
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

  Scenario: AC3, AC5c, AC7 - A multi-BU user changes context and searches successive references
    Given I am logged in with email "opal-test@dev.platform.hmcts.net"
    When I open the suspense item search page
    Then the suspense search requires a business unit selection
    And the suspense search offers all and only business units authorised for suspense
    When the suspense summary service provides controlled search records
    And I select suspense search business unit "West London"
    And I search for suspense reference "1234"
    Then the suspense lookup uses business unit 73 and reference "1234"
    When I select suspense search business unit "Camberwell Green"
    And I search for suspense reference "1234"
    Then the suspense lookup uses business unit 77 and reference "1234"
    When I search for suspense reference "00123456789012345678"
    Then the suspense lookup uses business unit 77 and reference "123456789012345678"
    And the suspense search retains business unit "Camberwell Green"

  Scenario: AC10h - Business unit retrieval failure uses the standard service error page
    Given I am logged in with email "opal-test-3@dev.platform.hmcts.net"
    When I open the suspense item search while business units are unavailable
    Then I should see the header "Sorry, there is a problem with the service" and the URL should contain "/error/internal-server"

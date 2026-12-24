@functional @enforcementJourneyAccount @R1BDrop1 @JIRA-STORY:PO-11641 @JIRA-EPIC:PO-11478 @JIRA-LABEL:account-enquiry
Feature: Defendant enforcement actions persisted through the frontend
  As a checker in the Welsh business unit
  I want enforcement actions and hold removals to survive reloading an account
  So that the account records the decisions made through the frontend

  Background:
    Given I am logged in with email "opal-test-5@dev.platform.hmcts.net"

  Scenario: Add an enforcement action and reload its saved details
    Given a published defendant account in BU 36 has existing payment terms
    When I add a WDN enforcement action with reason "Journey action added"
    Then the enforcement action is confirmed
    When I finish without adding another enforcement action
    Then the enforcement action and its details remain correct after reloading:
      | Enforcement action | WDN                  |
      | Reason             | Journey action added |

  @skip @JIRA-DEFECT:PO-12667
  Scenario: Add an action with English and Welsh details and reload both versions
    Given a published defendant account in BU 36 uses English and Welsh
    When I propose a collection order for the defendant
    Then English and Welsh reserve terms are available for the collection order
    When I add the prepared collection order with these details:
      | Reason                        | Bilingual order                    |
      | Collection type               | Not applicable                     |
      | Reserve terms                 | Pay within fourteen days           |
      | Reserve terms - Welsh version | Talu o fewn pedwar diwrnod ar ddeg |
    Then the enforcement action and its details remain correct after reloading:
      | Enforcement action            | COLLO                              |
      | Reason                        | Bilingual order                    |
      | Collection type               | Not applicable                     |
      | Reserve terms                 | Pay within fourteen days           |
      | Reserve terms - Welsh version | Talu o fewn pedwar diwrnod ar ddeg |

  @skip @JIRA-DEFECT:PO-12668 @JIRA-DEFECT:PO-13098
  Scenario: Add a collection order with changed payment terms and reload both
    Given a published defendant account in BU 36 has existing payment terms
    When I add a collection order with weekly instalments of "10" starting in fourteen days and reason "Order with new terms"
    Then the enforcement action and its details remain correct after reloading:
      | Enforcement action | COLLO                |
      | Reason             | Order with new terms |
      | Collection type    | Not applicable       |
    And the account retains weekly instalments of £10 after reloading

  Scenario: Remove an enforcement hold without another action and reload the removal note
    Given a published defendant account in BU 36 has a NOENF enforcement hold
    When I remove the enforcement hold for reason "Hold no longer required"
    Then the enforcement hold removal is confirmed
    When I finish without adding another enforcement action
    Then the account remains free of enforcement holds after reloading
    And the account retains the removal note "Hold no longer required" after reloading
    And no additional enforcement action has been added

  @JIRA-DEFECT:PO-13099
  Scenario: Remove an enforcement hold and add a persisted enforcement action
    Given a published defendant account in BU 36 has a NOENF enforcement hold
    When I remove the enforcement hold for reason "Replace hold with order"
    Then the enforcement hold removal is confirmed
    When I continue with another enforcement action
    And I prepare a collection order from the permitted actions
    And I add the prepared collection order with these details:
      | Reason          | Order after hold removal |
      | Collection type | Not applicable           |
    Then the enforcement action and its details remain correct after reloading:
      | Enforcement action | COLLO                    |
      | Reason             | Order after hold removal |
      | Collection type    | Not applicable           |
    And the account remains free of enforcement holds after reloading

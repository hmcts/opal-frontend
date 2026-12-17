@JIRA-LABEL:fixed-penalty-uploads
Feature: Fixed Penalty uploads - To publish
  Background:
    Given I am logged in on the Fines Search landing page with email "opal-test@dev.platform.hmcts.net"
    When I open the "Accounts" landing page

  @JIRA-EPIC:PO-7459 @JIRA-STORY:PO-10324 @JIRA-STORY:PO-10477 @R1CAdministration @R1CBankingInterfaces
  Scenario: Display the empty state when there are no eligible Fixed Penalty tickets
    Given no VPFPO draft accounts are awaiting publication
    When I open the "Fixed Penalty uploads" landing page link
    Then the Fixed Penalty To publish request uses source "VPFPO"
    And I see the empty Fixed Penalty To publish state

  @JIRA-EPIC:PO-7459 @JIRA-STORY:PO-10477 @R1CAdministration @R1CBankingInterfaces
  Scenario: Display Business Unit ticket counts for VPFPO drafts awaiting publication
    Given VPFPO draft accounts are awaiting publication for two business units
    When I open the "Fixed Penalty uploads" landing page link
    Then the Fixed Penalty To publish request uses source "VPFPO"
    And I see these Fixed Penalty To publish business units:
      | name      | tickets |
      | Eastshire | 2       |
      | Westshire | 1       |

  @JIRA-EPIC:PO-7459 @JIRA-STORY:PO-10324 @R1CAdministration
  Scenario: Navigate to Published and Upload errors tabs
    When I open the "Fixed Penalty uploads" landing page link
    When I open the Fixed Penalty Uploads tab "Published"
    Then the Fixed Penalty Uploads URL fragment is "published"
    When I open the Fixed Penalty Uploads tab "Upload errors"
    Then the Fixed Penalty Uploads URL fragment is "upload-errors"

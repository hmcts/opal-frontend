@JIRA-LABEL:manual-account-creation
Feature: Check And Validate

  Background:
    Given I am logged in with email "opal-test@dev.platform.hmcts.net"

  @R1A @JIRA-STORY:PO-640 @JIRA-STORY:PO-618 @JIRA-EPIC:PO-2220 @JIRA-TEST-KEY:PO-3877
  Scenario: View all rejected accounts navigation
    Given I create a "company" draft account with the following details and set status "Rejected":
      | account.defendant.company_name | TEST Rejected-PO-640-company-{uniq} |
    And I open Create and Manage Draft Accounts

    When I view the "Rejected" tab on the Create and Manage Draft Accounts page
    And I view all rejected draft accounts
    Then I should see the header containing text "All rejected accounts"

    When I return to the rejected accounts tab
    Then I should see the header containing text "Create accounts"

  @JIRA-EPIC:PO-2750 @R1A @JIRA-STORY:PO-2762 @JIRA-TEST-KEY:PO-3878
  Scenario: Inputter can start a new account from Create accounts screen
    Given I open Create and Manage Draft Accounts
    When I click the Create account button on Create and Manage Draft Accounts
    Then I should see the header containing text "Do you want to create a new account or transfer in?"


  @R1A @JIRA-STORY:PO-640 @JIRA-STORY:PO-618 @JIRA-EPIC:PO-2220 @JIRA-TEST-KEY:PO-3879
  Scenario: Rejected company account can be edited and resubmitted
    Given I create a "company" draft account with the following details and set status "Rejected":
      | account.defendant.company_name | TEST Rejected-PO-640-company-{uniq} |
    And I open Create and Manage Draft Accounts

    When I view the "Rejected" tab on the Create and Manage Draft Accounts page
    And I open the draft account for defendant "TEST Rejected-PO-640-company-{uniq}"
    Then I should see the header containing text "TEST Rejected-PO-640-company-{uniq}"

    And I complete manual account creation with the following fields and defaults for account header "TEST Rejected-PO-640-company-{uniq}":
      | Section                    | Field                                    | Value                     |
      | Court details              | Sending area or Local Justice Area (LJA) | Avon & Somerset           |
      | Court details              | Prosecutor Case Reference (PCR)          | abcd1234a                 |
      | Court details              | Enforcement court                        | ATCM Test (828)           |
      | Company details            | Company name                             | TEST COMPANY LTD {uniq}   |
      | Company details            | Address line 1                           | Addr1                     |
      | Company details            | Address line 2                           | Addr2                     |
      | Company details            | Address line 3                           | Addr3                     |
      | Company details            | Postcode                                 | TE1 1ST                   |
      | Company details            | Alias 1                                  | ALIAS 1 {uniq}            |
      | Company details            | Alias 2                                  | ALIAS 2 {uniq}            |
      | Contact details            | Primary email address                    | P@EMAIL.COM               |
      | Contact details            | Secondary email address                  | S@EMAIL.COM               |
      | Contact details            | Mobile telephone number                  | 07123 456 789             |
      | Contact details            | Home telephone number                    | 07123 456 789             |
      | Contact details            | Work telephone number                    | 07123 456 789             |
      | Payment terms              | Payment term                             | Lump sum plus instalments |
      | Payment terms              | Lump sum amount                          | 150                       |
      | Payment terms              | Instalment amount                        | 50                        |
      | Payment terms              | Payment frequency                        | Monthly                   |
      | Payment terms              | Start date                               | 2 weeks in the future     |
      | Account comments and notes | Comment                                  | This is a test comment    |
      | Account comments and notes | Note                                     |                           |

    Then the task statuses for account header "TEST COMPANY LTD {uniq}" are:
      | Court details              | Provided |
      | Company details            | Provided |
      | Contact details            | Provided |
      | Payment terms              | Provided |
      | Account comments and notes | Provided |

    When I check the manual account details for account header "TEST COMPANY LTD {uniq}"
    Then I see the manual review "Court details" summary:
      | Sending area or Local Justice Area (LJA) | Avon & Somerset Magistrates' Court (1450) |
      | Prosecutor Case Reference (PCR)          | ABCD1234A                                 |
      | Enforcement court                        | ATCM Test (828)                           |
    And I see the manual review "Company details" summary:
      | Company name | TEST COMPANY LTD {uniq}        |
      | Address      | Addr1  Addr2  Addr3  TE1 1ST   |
      | Aliases      | ALIAS 1 {uniq}  ALIAS 2 {uniq} |
    And I see the manual review "Contact details" summary:
      | Primary email address   | P@EMAIL.COM   |
      | Secondary email address | S@EMAIL.COM   |
      | Mobile telephone number | 07123 456 789 |
      | Home telephone number   | 07123 456 789 |
      | Work telephone number   | 07123 456 789 |
    And the manual review offence table contains:
      | imposition | creditor    | amountImposed | amountPaid | balanceRemaining |
      | Costs      | DVLA (DVL2) | 122           | 10         | 112              |
    And I see the manual review "Payment terms" summary:
      | Payment terms | Lump sum plus instalments |
      | Lump sum      | £150                      |
      | Instalment    | £50                       |
      | Frequency     | Monthly                   |
    And I see the manual review "Account comments and notes" summary:
      | Comment | This is a test comment |

    When I submit the manual account for review
    Then I should see the header containing text "Create accounts"

  @JIRA-EPIC:PO-2220 @R1A @JIRA-STORY:PO-640 @JIRA-TEST-KEY:PO-3880
  Scenario: Rejected adult or youth account can be edited and resubmitted
    Given I create a "adultOrYouthOnly" draft account with the following details and set status "Rejected":
      | account.defendant.surname   | TEST{uniq}                       |
      | account.defendant.forenames | Rejected-PO-640-AdultOrYouthOnly |
    And I open Create and Manage Draft Accounts

    When I view the "Rejected" tab on the Create and Manage Draft Accounts page
    And I open the draft account for defendant "TEST{uniq}, Rejected-PO-640-AdultOrYouthOnly"
    Then I should see the header containing text "Mr Rejected-PO-640-AdultOrYouthOnly TEST{uniq}"

    When I complete manual account creation with the following fields and defaults for account header "Mr Rejected-PO-640-AdultOrYouthOnly TEST{uniq}":
      | Section                    | Field                                    | Value                               |
      | Court details              | Sending area or Local Justice Area (LJA) | Avon & Somerset                     |
      | Court details              | Prosecutor Case Reference (PCR)          | abcd1234a                           |
      | Court details              | Enforcement court                        | ATCM Test (828)                     |
      | Personal details           | Title                                    | Mr                                  |
      | Personal details           | First names                              | FNAME                               |
      | Personal details           | Last name                                | lname{uniq}                         |
      | Personal details           | Address line 1                           | Addr1                               |
      | Personal details           | Postcode                                 | te1 1st                             |
      | Personal details           | Date of birth                            | 01/01/1990                          |
      | Personal details           | Make and model                           | FORD FOCUS                          |
      | Personal details           | Registration number                      | ab12cde                            |
      | Personal details           | National insurance number                | qq123456c                           |
      | Contact details            | Primary email address                    | P@EMAIL.COM                         |
      | Contact details            | Secondary email address                  | S@EMAIL.COM                         |
      | Contact details            | Mobile telephone number                  | 07123 456 789                       |
      | Contact details            | Home telephone number                    | 07123 456 789                       |
      | Contact details            | Work telephone number                    | 07123 456 789                       |
      | Employer details           | Employer name                            | Test Corp                           |
      | Employer details           | Employee reference                       | ab123456c                           |
      | Employer details           | Employer email address                   | employer@example.com                |
      | Employer details           | Employer telephone                       | 012 3456 7890                       |
      | Employer details           | Address line 1                           | Addr1                               |
      | Employer details           | Address line 2                           | Addr2                               |
      | Employer details           | Address line 3                           | Addr3                               |
      | Employer details           | Postcode                                 | te12 3st                            |
      | Payment terms              | Collection order                         | No                                  |
      | Payment terms              | Make collection order today              | true                                |
      | Payment terms              | Payment term                             | Lump sum plus instalments           |
      | Payment terms              | Lump sum amount                          | 150                                 |
      | Payment terms              | Instalment amount                        | 50                                  |
      | Payment terms              | Payment frequency                        | Monthly                             |
      | Payment terms              | Start date                               | 2 weeks in the future               |
      | Payment terms              | Request payment card                     | Yes                                 |
      | Payment terms              | There are days in default                | Yes                                 |
      | Payment terms              | Date days in default were imposed        | 1 weeks in the past                 |
      | Payment terms              | Default days                             | 100                                 |
      | Payment terms              | Add enforcement action                   | Yes                                 |
      | Payment terms              | Enforcement action option                | Hold enforcement on account (NOENF) |
      | Payment terms              | Enforcement reason                       | Reason                              |
      | Account comments and notes | Comment                                  | This is a test comment              |
      | Account comments and notes | Note                                     |                                     |

    When I check the manual account details for account header "FNAME LNAME{uniq}"
    Then I see the manual review "Court details" summary:
      | Sending area or Local Justice Area (LJA) | Avon & Somerset Magistrates' Court (1450) |
      | Prosecutor Case Reference (PCR)          | ABCD1234A                                 |
      | Enforcement court                        | ATCM Test (828)                           |
    And I see the manual review "Defendant details" summary:
      | Title                     | Mr                      |
      | First names               | FNAME                   |
      | Last name                 | LNAME{uniq}             |
      | Address                   | Addr1  TE1 1ST          |
      | Date of birth             | 01 January 1990 (Adult) |
      | Vehicle make and model    | FORD FOCUS              |
      | National Insurance number | QQ 12 34 56 C           |
      | Registration number       | AB12CDE                |
    And I see the manual review "Contact details" summary:
      | Primary email address   | P@EMAIL.COM   |
      | Secondary email address | S@EMAIL.COM   |
      | Mobile telephone number | 07123 456 789 |
      | Home telephone number   | 07123 456 789 |
      | Work telephone number   | 07123 456 789 |
    And the manual review offence table contains:
      | imposition | creditor    | amountImposed | amountPaid | balanceRemaining |
      | Costs      | DVLA (DVL2) | 125           | 10         | 115              |
    And I see the manual review "Payment terms" summary:
      | Has a collection order been made? | No                                  |
      | Make collection order today       | Yes                                 |
      | Payment terms                     | Lump sum plus instalments           |
      | Lump sum                          | £150                                |
      | Instalment                        | £50                                 |
      | Frequency                         | Monthly                             |
      | Request payment card              | Yes                                 |
      | Days in default                   | 100 days                            |
      | Enforcement action                | Hold enforcement on account (NOENF) |
      | Reason account is on NOENF        | Reason                              |
    And I see the manual review "Employer details" summary:
      | Employer name          | Test Corp                     |
      | Employee reference     | AB123456C                     |
      | Employer email address | employer@example.com          |
      | Employer telephone     | 012 3456 7890                 |
      | Employer address       | Addr1  Addr2  Addr3  TE12 3ST |
    And I see the manual review "Account comments and notes" summary:
      | Comment | This is a test comment |

    When I submit the manual account for review
    Then the submitted manual account has telephone numbers without spaces
    And I should see the header containing text "Create accounts"
    And I am logged in with email "opal-test-10@dev.platform.hmcts.net"
    When I open Check and Validate Draft Accounts
    Then I open the draft account for "LNAME{uniq}, FNAME" and see header "Mr FNAME LNAME{uniq}"
    And I see the manual review "Contact details" summary:
      | Mobile telephone number | 07123456789 |
      | Home telephone number   | 07123456789 |
      | Work telephone number   | 07123456789 |
    And I see the manual review "Employer details" summary:
      | Employer telephone | 01234567890 |
    And the draft review history contains the status "Submitted"

  @JIRA-EPIC:PO-2220 @R1A @JIRA-STORY:PO-11611
  Scenario: Rejected Fine can be resubmitted after changing a hold to custody
    Given I create a "adultOrYouthOnly" draft account with the following details and set status "Submitted":
      | account.defendant.surname          | TEST{uniq}                                                                                                       |
      | account.defendant.forenames        | Custody                                                                                                          |
      | account.defendant.dob              | 1990-01-01                                                                                                       |
      | account.collection_order_made      | false                                                                                                            |
      | account.payment_terms.enforcements | [{"result_id":"NOENF","enforcement_result_responses":[{"parameter_name":"reason","response":"Review pending"}]}] |
    And I am logged in with email "opal-test-10@dev.platform.hmcts.net"
    When I open Check and Validate Draft Accounts
    And I open the draft account for "TEST{uniq}, Custody" and see header "Mr Custody TEST{uniq}"
    And I record the following decision on the draft account:
      | Decision | Reject                     |
      | Reason   | Update enforcement details |
    And I am logged in with email "opal-test@dev.platform.hmcts.net"
    And I open Create and Manage Draft Accounts
    And I view the "Rejected" tab on the Create and Manage Draft Accounts page
    And I open the draft account for defendant "TEST{uniq}, Custody"
    And I view the "Payment terms" task for "Custody TEST{uniq}"
    And I complete manual payment terms:
      | Enforcement action option   | Defendant is in custody (PRIS) |
      | Earliest release date (EDR) | 12/10/2027                     |
      | Prison and prison number    | HMP Example A1234BC            |
    And I return to account details
    And I check the manual account details for account header "Custody TEST{uniq}"
    Then I see the manual review "Payment terms" summary:
      | Enforcement action          | Defendant is in custody (PRIS) |
      | Earliest release date (EDR) | 12 October 2027                |
      | Prison and prison number    | HMP Example A1234BC            |

    When I submit the manual account for review
    Then I should see the header containing text "Create accounts"
    When I am logged in with email "opal-test-10@dev.platform.hmcts.net"
    And I open Check and Validate Draft Accounts
    And I open the draft account for "TEST{uniq}, Custody" and see header "Mr Custody TEST{uniq}"
    Then the draft review history item 1 is:
      | title | Submitted |
    And the draft review history item 2 is:
      | title | Rejected |
    And I see the manual review "Payment terms" summary:
      | Enforcement action          | Defendant is in custody (PRIS) |
      | Earliest release date (EDR) | 12 October 2027                |
      | Prison and prison number    | HMP Example A1234BC            |

  @JIRA-EPIC:PO-2220 @R1A @JIRA-STORY:PO-11446
  Scenario: Checker-rejected adult account retains days in default when date of birth changes
    Given I create a "adultOrYouthOnly" draft account with the following details and set status "Submitted":
      | account.defendant.surname                  | LNAME{uniq} |
      | account.defendant.forenames                | FNAME       |
      | account.defendant.dob                      | 1990-01-01  |
      | account.suspended_committal_date           | 2020-02-01  |
      | account.payment_terms.default_days_in_jail | 42          |
    And I am logged in with email "opal-test-10@dev.platform.hmcts.net"
    When I open Check and Validate Draft Accounts
    Then I open the draft account for "LNAME{uniq}, FNAME" and see header "Mr FNAME LNAME{uniq}"
    When I record the following decision on the draft account:
      | Decision | Reject                          |
      | Reason   | Days in default regression test |
    And I am logged in with email "opal-test@dev.platform.hmcts.net"
    And I open Create and Manage Draft Accounts
    And I view the "Rejected" tab on the Create and Manage Draft Accounts page
    And I open the draft account for defendant "LNAME{uniq}, FNAME"
    Then I should see the header containing text "Mr FNAME LNAME{uniq}"
    When I check the manual account details for account header "FNAME LNAME{uniq}"
    Then I see the manual review "Payment terms" summary:
      | There are days in default         | Yes              |
      | Date days in default were imposed | 01 February 2020 |
      | Days in default                   | 42 days          |
    When I return to account details from check account details
    And I view the "Personal details" task for "FNAME LNAME{uniq}"
    And I complete manual personal details:
      | Date of birth | 01/01/1991 |
    And I return to account details
    When I check the manual account details for account header "FNAME LNAME{uniq}"
    Then I see the manual review "Defendant details" summary:
      | Date of birth | 01 January 1991 (Adult) |
    And I see the manual review "Payment terms" summary:
      | There are days in default         | Yes              |
      | Date days in default were imposed | 01 February 2020 |
      | Days in default                   | 42 days          |

  @JIRA-EPIC:PO-2220 @R1A @JIRA-STORY:PO-640 @JIRA-TEST-KEY:PO-3881
  Scenario: Rejected parent or guardian to pay account can be edited and resubmitted
    Given I create a "pgToPay" draft account with the following details and set status "Rejected":
      | account.defendant.surname   | TEST{uniq}              |
      | account.defendant.forenames | Rejected-PO-640-pgToPay |
    And I open Create and Manage Draft Accounts

    When I view the "Rejected" tab on the Create and Manage Draft Accounts page
    And I open the draft account for defendant "TEST{uniq}, Rejected-PO-640-pgToPay"
    Then I should see the header containing text "Miss Rejected-PO-640-pgToPay TEST{uniq}"

    When I complete manual account creation with the following fields and defaults for account header "Miss Rejected-PO-640-pgToPay TEST{uniq}":
      | Section                    | Field                                    | Value                           |
      | Court details              | Sending area or Local Justice Area (LJA) | Avon & Somerset                 |
      | Court details              | Prosecutor Case Reference (PCR)          | abcd1234a                       |
      | Court details              | Enforcement court                        | Court 777 Camberwell CH09 (777) |
      | Personal details           | Title                                    | Miss                            |
      | Personal details           | First names                              | fname                           |
      | Personal details           | Last name                                | lname{uniq}                     |
      | Personal details           | Address line 1                           | Addr1                           |
      | Personal details           | Postcode                                 | rg12 8eu                        |
      | Personal details           | Date of birth                            | 01/01/2010                      |
      | Personal details           | National insurance number                | AB122398B                       |
      | Parent or guardian         | First names                              | parent fname                    |
      | Parent or guardian         | Last name                                | parent lname{uniq}              |
      | Parent or guardian         | Date of birth                            | 01/01/1980                      |
      | Parent or guardian         | National Insurance number                | QW123456C                       |
      | Parent or guardian         | Address line 1                           | Addr1                           |
      | Parent or guardian         | Address line 2                           | Addr2                           |
      | Parent or guardian         | Address line 3                           | Addr3                           |
      | Parent or guardian         | Postcode                                 | AB12 3CD                        |
      | Parent or guardian         | Vehicle make                             | Ford Focus                      |
      | Parent or guardian         | Registration number                      | AB12CDE                        |
      | Parent or guardian         | addAliases                               | true                            |
      | Parent or guardian         | alias1.firstNames                        | alias fname                     |
      | Parent or guardian         | alias1.lastName                          | alias lname{uniq}               |
      | Contact details            | Primary email address                    | P@EMAIL.COM                     |
      | Contact details            | Secondary email address                  | S@EMAIL.COM                     |
      | Contact details            | Mobile telephone number                  | 07123 456 789                   |
      | Contact details            | Home telephone number                    | 07123 456 789                   |
      | Contact details            | Work telephone number                    | 07123 456 789                   |
      | Employer details           | Employer name                            | XYZ Company                     |
      | Employer details           | Employee reference                       | ab123456c                       |
      | Employer details           | Employer email address                   | employer@example.com            |
      | Employer details           | Employer telephone                       | 01234567890                     |
      | Employer details           | Address line 1                           | Employer Addr1                  |
      | Employer details           | Address line 2                           | Employer Addr2                  |
      | Employer details           | Address line 3                           | Employer Addr3                  |
      | Employer details           | Postcode                                 | TE12 3ST                        |
      | Payment terms              | Payment term                             | Lump sum plus instalments       |
      | Payment terms              | Lump sum amount                          | 150                             |
      | Payment terms              | Instalment amount                        | 50                              |
      | Payment terms              | Payment frequency                        | Monthly                         |
      | Payment terms              | Start date                               | 2 weeks in the future           |
      | Payment terms              | There are days in default                | Yes                             |
      | Payment terms              | Date days in default were imposed        | 01/02/2020                      |
      | Payment terms              | Default days                             | 42                              |
      | Account comments and notes | Comment                                  | This is a test comment          |
      | Account comments and notes | Note                                     |                                 |

    When I check the manual account details for account header "fname lname{uniq}"
    Then I see the manual review "Payment terms" summary:
      | There are days in default         | Yes              |
      | Date days in default were imposed | 01 February 2020 |
      | Days in default                   | 42 days          |
    When I return to account details from check account details
    And I view the "Personal details" task for "fname lname{uniq}"
    And I complete manual personal details:
      | Date of birth | 01/01/2011 |
    And I return to account details
    When I check the manual account details for account header "fname lname{uniq}"
    Then I see the manual review "Court details" summary:
      | Sending area or Local Justice Area (LJA) | Avon & Somerset Magistrates' Court (1450) |
      | Prosecutor Case Reference (PCR)          | ABCD1234A                                 |
      | Enforcement court                        | Court 777 Camberwell CH09 (777)           |
    And I see the manual review "Defendant details" summary:
      | Title                     | Miss                    |
      | First names               | fname                   |
      | Last name                 | LNAME{uniq}             |
      | Address                   | Addr1  RG12 8EU         |
      | Date of birth             | 01 January 2011 (Youth) |
      | National Insurance number | AB 12 23 98 B           |
    And I see the manual review "Parent or guardian details" summary:
      | Forenames                 | parent fname                  |
      | Surname                   | PARENT LNAME{uniq}            |
      | Aliases                   | alias fname ALIAS LNAME{uniq} |
      | Date of birth             | 01 January 1980               |
      | National Insurance number | QW 12 34 56 C                 |
      | Address                   | Addr1  Addr2  Addr3  AB12 3CD |
      | Vehicle make and model    | Ford Focus                    |
      | Registration number       | AB12CDE                      |
    And I see the manual review "Contact details" summary:
      | Primary email address   | P@EMAIL.COM   |
      | Secondary email address | S@EMAIL.COM   |
      | Mobile telephone number | 07123 456 789 |
      | Home telephone number   | 07123 456 789 |
      | Work telephone number   | 07123 456 789 |
    And the manual review offence table contains:
      | Imposition   | Creditor       | Amount imposed | Amount paid | Balance remaining |
      | Compensation | Mr FNAME LNAME | 300            | 100         | 200               |
    And I see the manual review "Payment terms" summary:
      | Payment terms                     | Lump sum plus instalments |
      | Lump sum                          | £150                      |
      | Instalment                        | £50                       |
      | Frequency                         | Monthly                   |
      | There are days in default         | Yes                       |
      | Date days in default were imposed | 01 February 2020          |
      | Days in default                   | 42 days                   |
    And I see the manual review "Employer details" summary:
      | Employer name          | XYZ Company                                              |
      | Employee reference     | AB123456C                                                |
      | Employer email address | employer@example.com                                     |
      | Employer telephone     | 01234567890                                              |
      | Employer address       | Employer Addr1  Employer Addr2  Employer Addr3  TE12 3ST |
    And I see the manual review "Account comments and notes" summary:
      | Comment | This is a test comment |

    When I submit the manual account for review
    Then I should see the header containing text "Create accounts"

  @JIRA-EPIC:PO-2220 @R1A @JIRA-STORY:PO-640 @JIRA-TEST-KEY:PO-3882
  Scenario: Back navigation confirms before leaving a rejected account
    Given I create a "company" draft account with the following details and set status "Rejected":
      | account.defendant.company_name | TEST Rejected-PO-640-BackButton-{uniq} |
    And I open Create and Manage Draft Accounts

    When I view the "Rejected" tab on the Create and Manage Draft Accounts page
    And I open the draft account for defendant "TEST Rejected-PO-640-BackButton-{uniq}"
    Then I should see the header containing text "TEST Rejected-PO-640-BackButton-{uniq}"

    When I view the "Court details" task for "TEST Rejected-PO-640-BackButton-{uniq}"
    And I complete manual court details:
      | Prosecutor Case Reference (PCR) | Updated PCR |
    When I return to account details

    When I go back to Create and Manage Draft Accounts
    Then I should see the header containing text "Create accounts"

    When I view the "Rejected" tab on the Create and Manage Draft Accounts page
    And I open the draft account for defendant "TEST Rejected-PO-640-BackButton-{uniq}"
    Then I should see the header containing text "TEST Rejected-PO-640-BackButton-{uniq}"

    When I view the "Court details " task for "TEST Rejected-PO-640-BackButton-{uniq}"
    And I complete manual court details:
      | Prosecutor Case Reference (PCR) | Another PCR Update |
    When I return to account details

    When I go back to Create and Manage Draft Accounts
    Then I should see the header containing text "Create accounts"

  @JIRA-EPIC:PO-2220 @R1A @R1BOff @JIRA-STORY:PO-607 @JIRA-STORY:PO-3720
  Scenario: Approved tab lists recent accounts - Text
    Given I open Create and Manage Draft Accounts
    And I create a "company" approved account with the following details:
      | account_snapshot.defendant_name | TEST New Company Ltd {uniq} |
    And I create a "adultOrYouthOnly" approved account with the following details:
      | account_snapshot.defendant_name | Smith{uniq}, James |

    When I view the "Approved" tab on the Create and Manage Draft Accounts page
    Then I should see the header containing text "Create accounts"
    Then the manual draft table row 1 has values:
      | Account       | FP123456                    |
      | Defendant     | TEST New Company Ltd {uniq} |
      | Date of birth | -                           |
      | Approved      | days ago                    |
      | Account type  | Fixed Penalty               |
      | Business unit | Business Unit B             |
    And the manual draft table row 2 has values:
      | Account       | FINE123456         |
      | Defendant     | Smith{uniq}, James |
      | Date of birth | 15 May 1990        |
      | Approved      | days ago           |
      | Account type  | Fine               |
      | Business unit | Business Unit A    |
    And the approved draft account number "FP123456" is shown as text
    And the approved draft account number "FINE123456" is shown as text

  @JIRA-EPIC:PO-855 @JIRA-EPIC:PO-10769 @R1A @JIRA-STORY:PO-1804 @JIRA-STORY:PO-11031 @JIRA-TEST-KEY:PO-3884
  Scenario: Fixed penalty individual accounts are accessible from In Review drafts
    Given I open Create and Manage Draft Accounts
    And I create a "fixedPenalty" draft account with the following details and set status "In review":
      | account.defendant.forenames | FakeFixed      |
      | account.defendant.surname   | FAKELAST{uniq} |

    When I view the "In Review" tab on the Create and Manage Draft Accounts page
    When I open the draft account in row containing "FAKELAST{uniq}, FakeFixed" in the manual draft column "Defendant"
    Then I should see the header containing text "Mr FakeFixed FAKELAST{uniq}"

  @JIRA-EPIC:PO-855 @JIRA-EPIC:PO-10769 @R1A @JIRA-STORY:PO-1804 @JIRA-STORY:PO-11031 @JIRA-TEST-KEY:PO-3885
  Scenario: Fixed penalty company accounts are accessible from In Review drafts
    Given I open Create and Manage Draft Accounts
    And I create a "fixedPenaltyCompany" draft account with the following details and set status "In review":
      | account.defendant.company_name | TestFixedPenaltyCompany{uniq} |

    When I view the "In Review" tab on the Create and Manage Draft Accounts page
    When I open the draft account in row containing "TestFixedPenaltyCompany{uniq}" in the manual draft column "Defendant"
    Then I should see the header containing text "TestFixedPenaltyCompany{uniq}"

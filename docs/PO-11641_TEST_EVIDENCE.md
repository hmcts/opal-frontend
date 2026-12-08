# PO-11641 defendant enforcement journeys

Ticket: [PO-11641](https://hmcts.atlassian.net/browse/PO-11641). Epic: **PO-11478**, confirmed by the user.

Status: **Not Agent Complete**. Five functional journeys are written, and two existing accessibility scenarios have
been extended. The user reports the extended hold-removal accessibility case passed; the bilingual case remains blocked.
Remaining live execution stays with the user. The repository-wide Cypress TypeScript check
has 31 baseline diagnostics and no additional diagnostics from this change. No live Acceptance Criterion is claimed verified.

At the user's request, the functional bilingual scenario and accessibility case PO-7555 are tagged
`@skip @JIRA-DEFECT:PO-12667`. Remove these skip tags after the backend Welsh-header defect is fixed; retain the defect
reference. Both scenarios remain required coverage and are not considered passed or complete.

The COLLO-with-changed-payment-terms functional scenario is also tagged `@skip @JIRA-DEFECT:PO-12668` at the user's
request, replacing its local `@only` focus. Remove that skip after the competing-radio-group defect is fixed and verified.

## Running the affected journeys

Use Node from `.nvmrc` and Yarn through Corepack. Start the existing frontend connected to the real Docker test backend.
Use the existing R1B account-enquiry/enforcement configuration; no new runtime configuration or flags are introduced.
The user confirmed PO-11640 is complete. BU 36 submit/check memberships, the publisher, current WDN/COLLO reference data
and the existing testing-support deletion endpoint must be available.

Run the five functional journeys and the two extended existing accessibility scenarios:

```sh
TAGS='@enforcementJourneyAccount and not @skip' corepack yarn test:functional:tags --browser=chrome
```

Expected active selection: **4 scenarios**, with **3 further scenarios excluded by `@skip` for PO-12667/PO-12668**.
There are seven lifecycle-tagged scenarios in total. This tag selects the shared BU 36 setup/cleanup consumers. The two
existing accessibility scenarios retain their original Jira stories, epics and test keys, so selecting PO-11641 alone
runs only the five new functional scenarios.

Run just the functional journeys (three active; the bilingual and changed-payment-terms scenarios are skipped):

```sh
corepack yarn test:functional:serial --browser=chrome --spec 'cypress/e2e/functional/opal/features/release1b/fineAccountEnquiry/defendant/adult-youth/DefendantEnforcementJourneys.feature'
```

Use existing `TEST_URL` configuration if the frontend is not at the default `http://localhost:4000/`.
Keep real account reads, enforcement saves, hold removals and payment-term persistence enabled. New intercepts only
observe real responses. Record browser/runtime versions, target alias, retries, workers, passes, failures, skips,
pending cases and cleanup results. No browser or worker results are available from this session. Discovery is not
browser evidence; local diagnostic counts do not replace running either caller group.

## Acceptance criteria and assertions

| Acceptance criterion | Functional scenario | Implemented assertions awaiting live execution |
| --- | --- | --- |
| Add an enforcement action | Add an enforcement action and reload its saved details | Add permitted WDN through the UI; visible confirmation; finish without another action; successful real POST; reload; exact persisted result/reason and visible summary. |
| Add Welsh details | Add an action with English and Welsh details and reload both versions | Publish CY document/hearing preferences; propose COLLO; both language controls visible; supply both reserve-term versions; successful real POST; reload; both exact saved responses and each value in its own labelled row. |
| COLLO and changed terms | Add a collection order with changed payment terms and reload both | Prove original by-date terms first; add weekly instalments of £10 starting fourteen days ahead; successful real POST; reload; saved COLLO/reason/collection type and collection-order flag; reload Payment terms and verify amount, frequency, start date and fresh latest-terms response. |
| Remove a hold | Remove an enforcement hold without another action and reload the removal note | Prove original NOENF; remove through the UI; successful real PATCH and confirmation; decline another action; reload and verify hold/removal control absent; reload history; exact reason saved as a Note and visible; no enforcement POST occurred. |
| Remove hold and add action | Remove an enforcement hold and add a persisted enforcement action | Independent NOENF account; remove and continue with another action; add COLLO through the UI; successful real PATCH/POST; reload; saved action/details and no enforcement hold. |

WDN exercises the existing confirmation banner and additional-action prompt. COLLO exercises its real
language-dependent `reserveterms`/`reserveterms_cy` parameters; its Reason parameter is not language dependent.
Each displayed detail is checked against its parameter-specific row, associated label and exact value, so English and
Welsh values cannot swap rows while the test passes. Known raw and prompt-based labels are supported.

## Accessibility consolidation and retained coverage

The initial implementation added three overlapping accessibility journeys. Those local, unkeyed additions have been
removed. No established accessibility scenario was removed or renamed, and no established Jira/Zephyr identity changed.
`AdultYouthDefendantAccountEnforcementsAccessibility.feature` is restored byte-for-byte to HEAD.

The existing `AdultYouthFineAccountEnquiryAccessibility.feature` owns the extensions:

| Existing scenario/test key | Preserved coverage | Extension and intentional setup changes |
| --- | --- | --- |
| Confirm enforcement action page accessibility — PO-7555 | COLLO dynamic details form, including its common reason control, remains scanned. | Use independent BU 36 bilingual data under the required submit/check users; check both language controls; scan the form with Welsh fields and again with the revised-payment section expanded. No enforcement save is added to this accessibility case. |
| Remove enforcement hold page accessibility — PO-10029 | Removal form for an account with a real NOENF remains scanned. | Use independent BU 36 data under the required users; remove through the UI; check the real PATCH/confirmation; scan the post-removal additional-action prompt. |

Only `@enforcementJourneyAccount` was added to these two scenarios' metadata. Their original release, story, epic,
NFR and Jira test-key tags remain. The tag applies strict API cleanup after failures as well as successful execution.
The original Background and other scenarios in the feature are unchanged.

Mapping from each removed local scenario to retained assertions:

| Removed local scenario | Retained coverage |
| --- | --- |
| Defendant collection orders support accessible bilingual and revised-payment states | PO-7555 retains the form scan and adds the bilingual/expanded-payment scans. PO-5464 covers action selection; PO-5459 covers Enforcement; PO-10013 covers Payment terms. Functional Welsh/COLLO scenarios retain successful real saves, exact bilingual values, labelled rows, collection-order status, revised terms and reload checks. |
| Defendant hold removal supports accessible confirmation and saved-note states | PO-10029 retains the removal-form scan and now covers the confirmation/prompt. PO-5459 retains the Enforcement scan; PO-9563 retains History and notes scanning. The functional removal-only scenario retains the real removal, cleared hold, exact saved note, reload and no-additional-POST assertions. |
| Defendant enforcement withdrawals support accessible details and confirmation | WDN uses the same reason control as COLLO; its different title and absence of optional COLLO controls do not introduce an extra control requiring a separate audit. PO-7555 covers the common form control, PO-10029 the shared additional-action prompt, and PO-5459 Enforcement. The functional WDN scenario retains the WDN-specific success banner, real save, No decision and persisted result/reason. |

Existing History and notes accessibility coverage uses controlled history data; that remains unchanged. It is UI
accessibility evidence, not evidence of live persistence. The new functional removal-note check still uses real reads.
No assertion or response was mocked to replace a required live functional outcome.

Shared Axe bindings/exemptions are unchanged. The user reports the extended hold-removal audit passed; the bilingual
audit is blocked before scanning its form. These results are partial accessibility evidence.
Keyboard/focus and assistive-technology verification remain pending; no WCAG conformance is claimed. Before/after
product screenshots are not applicable because application markup, styles and runtime behaviour did not change.

## Setup, isolation and cleanup

- The seven lifecycle-tagged scenarios create/submit independent adult drafts as `opal-test-5` and approve/publish as
  `opal-test-8`. Enforcement interactions use that checker. The two updated accessibility scenarios restore the submit
  user after their existing Background. The header verifies BU 36, code 0113 and LCIS (South + Mid Glamorgan).
- Setup reads `/opal-fines-service/courts?business_unit=36` and
  `/opal-fines-service/major-creditors?businessUnit=36`, selecting a non-CPS creditor for FCOST. The maintained adult
  fixture supplies its transfer-in originator/offence. Names are generated; no real personal data is added.
- Submission and approval use POST `/opal-fines-service/draft-accounts` and PATCH
  `/opal-fines-service/draft-accounts/{draftId}` through the maintained helper. No direct database writes are used.
- The creator retains the draft ID immediately after POST, before approval can fail, and keeps its existing evidence.
  Setup polls publication and captures the published ID directly, avoiding search-index dependencies.
- Before/After hooks are scoped to `@enforcementJourneyAccount`, rather than a Jira story, so existing test identities
  can reuse the same cleanup. After also runs following failed setup/assertions. It waits for a pending publisher,
  deletes the published account and associated data via DELETE
  `/opal-fines-service/testing-support/defendant-accounts/{accountId}`, then deletes the draft with its current ETag.
  Unexpected cleanup statuses fail the scenario. Existing shared cleanup tolerates already-deleted accounts.
- A stopped browser/process or unavailable backend can prevent hooks completing. Retain IDs and inspect cleanup errors
  before rerunning; an interrupted run does not prove cleanup.

## Changed files and review

- `DefendantEnforcementJourneys.feature`: five declarative functional journeys; names preserved; confirmed PO-11478 epic.
- `AdultYouthFineAccountEnquiryAccessibility.feature`: extend PO-7555 and PO-10029 without adding accessibility scenarios.
- `enforcement-journey.steps.ts`: business-level delegates and lifecycle hooks; four unused accessibility-only bindings removed.
- `enforcement-journey.flow.ts`: compose UI journeys and validate business tables; redundant withdrawal wrappers removed.
- `details.enforcement-journey.actions.ts`: observing intercepts, labelled-row assertions and real persisted outcomes.
- `enforcement-journey.setup.ts`: supported API setup and strict scenario cleanup.
- `account.enquiry.enforcement-journey.locators.ts`: centralized existing DOM hooks; unused details-list selector removed.

Applied the local E2E authoring/review skills from `../opal-dev-agent-skills/skills/frontend/` and the repository guides.
Final static review found no further qualifying introduced defect or material conformance gap. All application files,
dependencies, lockfiles, shared accessibility helpers and existing shared functional bindings remain unchanged.
No smoke consumer was migrated. Live backend/browser compatibility remains unverified.

## Local verification

User-reported runs initially failed during publication because the backend used Legacy mode and the gateway rejected
the BU 36 checker. After switching the backend to Opal mode, the header check reached a numeric `business_unit_id`
(`36`) rather than the documented string (`"36"`). The test now normalizes that identifier for comparison, accepting
either representation while still requiring BU 36, code 0113 and the expected unit name.

The user subsequently reported PO-10029 passing and PO-7555 timing out on the Welsh reserve-terms control. The checked-out
backend's `DefendantAccountHeaderSummaryMapper.toBusinessUnitSummary` hardcodes `welshSpeaking` to `N`, and the frontend
creates Welsh controls only when `business_unit_summary.welsh_speaking === 'Y'`. This explains the reported behaviour;
the live response value has not been independently captured here. Bilingual setup now explicitly asserts this real
header flag, while retaining the Welsh DOM assertion. A backend developer must correct the mapping to return the actual
Welsh BU value; no backend/application change or response stub was introduced in this test-only task. After that change,
rerun PO-7555 and the functional bilingual journey, checking the real header and COLLO language-dependent reference data.

The user next reported failures in the COLLO-with-revised-terms and removal-note functional scenarios. The attached
backend log shows no enforcement POST for the former and successful hold removal followed by real history reads for
the latter. Two test-helper errors were corrected:

- The COLLO form requires an amount with exactly two decimal places. The helper supplied `10`, and the shared input
  formatter does not format whole numbers on blur. The helper now supplies `10.00` explicitly and verifies the selected
  frequency and visible amount/date values. Write assertions surface any form-error summary before waiting for the
  real request; timeouts and retries are unchanged.
- The current generated history API returns `historyItems`, not `history_items`. The note assertion now reads the
  typed current response and requires an array before searching for the exact Note/reason. It does not substitute an
  empty array or stub the response when data is missing.

Targeted Prettier and ESLint checks passed for the action and selector files; the compiler comparison still reports
31 baseline diagnostics and no new diagnostics. Live reruns remain pending. The user's two local `@only` tags were
preserved; the full-selection counts above describe the complete suite without that local focus.

The latest user rerun reaches the Weekly control but fails its checked-state assertion. Static investigation found
that the add-action template instantiates `instalmentFields` for both instalment-only and lump-sum-plus-instalment
options. Conditional sections are CSS-hidden rather than removed, and both frequency groups use the same radio name,
values and FormControl. Angular's radio registry updates the matching hidden Weekly radio too, allowing native radio
group exclusivity to clear the visible Weekly selection. The error's `ng-valid` state is consistent with that binding
conflict. No browser DOM snapshot confirming the hidden radio's state was collected by the agent.

This requires a frontend implementation fix: render the instalment fields once for the active option, or otherwise
prevent inactive duplicated controls from participating in the same radio group while preserving form state. The
visible checked-state assertion remains. No hidden control is selected, no check is forced and no application code
was changed within this test-only task. COLLO-with-revised-terms verification remains blocked; no further skip tag was
added without the user's instruction.

Environment: macOS; Node **24.7.0**, Corepack **0.34.0**, pinned Yarn **4.17.1**. Available Node differs from `.nvmrc`
(**24.22.1**); repeat checks with that version for authoritative runtime evidence.

| Command | Result |
| --- | --- |
| `corepack yarn prettier` | Passed; touched TypeScript also checked after consolidation cleanup. |
| `corepack yarn lint:cypress` | Passed. |
| `corepack yarn exec prettier --check cypress/e2e/functional/opal/actions/account-details/details.enforcement-journey.actions.ts` | Passed after the header identifier correction. |
| `corepack yarn exec eslint cypress/e2e/functional/opal/actions/account-details/details.enforcement-journey.actions.ts` | Passed after the header identifier correction. |
| `corepack yarn check:jira:test-metadata` | Passed; 2,557 covered component/functional tests checked. |
| `corepack yarn find:duplicate:scenarios` | Passed; no duplicate scenario names. |
| `corepack yarn exec tsc --project e2e.tsconfig.json --noEmit` | Failed: 31 baseline diagnostics in existing code/declarations. Output retained at `/tmp/po11641-consolidation-tsc.log`. |
| `node /tmp/po11641-check-types.cjs` | Compiler-API comparison with the same project options: baseline 31, final 31, introduced 0, removed 0; all five new Cypress TypeScript files included. Does not make the project check pass. |
| `node /tmp/po11641-check-bindings.cjs` | Across the functional, amended accessibility and restored accessibility files: 16 → 13 expanded scenarios; 23 → 11 Axe scan steps; 90 final steps match exactly one of 904 definitions. Lifecycle selection is seven scenarios. Retained names/Jira/Zephyr identities are preserved; only the lifecycle tag is added. No remaining callers of four removed bindings across 132 features. |
| `git diff --check` | Passed; untracked-file whitespace also checked. |

The `/tmp` scripts are local diagnostic aids, not committed runner infrastructure or browser tests. Raw pre-edit files
are retained under `/tmp/po11641-before-accessibility-consolidation`. The binding script uses installed Gherkin/Cucumber
libraries and compares names, tags and steps. Counts are supplemented by the assertion mapping above. No runtime
improvement is claimed. The agent did not run browser journeys, per the user's instruction. User-reported results are
recorded above; no complete seven-scenario selection, serial/parallel, retry or independently verified cleanup result
is claimed.

## Definition of Done and remaining work

- Every criterion has an independent expected outcome and implementation. BDD wording, labelled details, epic provenance
  and accessibility reuse were reviewed. The reduced scans are mapped to existing audits or retained functional assertions.
- **Verification unmet:** run the seven lifecycle-tagged scenarios, including the two extended existing accessibility
  tests and their cleanup. Resolve baseline TypeScript failures and rerun the project check. Keep real functional reads
  and writes enabled. Browser execution remains with the user under their explicit instruction.
- Supplement Axe with keyboard/focus and assistive-technology checks of selection, dynamic/bilingual fields, expanded
  terms, confirmation, disclosure and history. Expect usable controls, visible focus, correct labels/announcements and
  retained values. Scans and these checks remain pending, not passed or not applicable.
- Unit tests, component suites, Angular lint and production build are not applicable to the changed area: application
  and component-test code are unchanged. Cypress checks are listed above.
- External Sonar new-code coverage and coverage-gap/exclusion records are not applicable: changes are outside configured
  `sonar.sources=src/`; coverage settings/exclusions are unchanged. Future CI/Sonar gates are not claimed passed.
- Security/privacy review found no new secrets, credentials, real personal data, unsafe content sinks or permission
  changes. Dependency auditing/security-exception records are not applicable: no dependencies, vulnerability suppressions
  or runtime configuration changed. No direct database-write path was added or used.
- Reviewer approval, QA sign-off, CI, deployment, target-environment verification, flag activation and ticket closure
  remain pending. The user has requested a commit, explicit feature-branch push and PR; use a draft PR while the known
  defects and verification limits remain. No temporary application changes or unrelated edits remain.

## Prepared PR content

Title: `test(PO-11641): cover persisted defendant enforcement journeys`

Jira: [PO-11641](https://hmcts.atlassian.net/browse/PO-11641), epic PO-11478.

Add five declarative frontend journeys against the real backend for enforcement actions, bilingual reserve terms,
COLLO with changed terms and both hold-removal choices. Publish independent BU 36 data under the required users,
verify labelled values after reload and clean up through supported APIs, including after failures. Extend the existing
COLLO-details and hold-removal accessibility cases with missing states, preserving their Jira/Zephyr identities.

Testing: formatting, Cypress lint, metadata, duplicate names and static binding checks pass. Project TypeScript retains
31 baseline diagnostics and adds none. The user reports the hold-removal accessibility case passed; bilingual coverage
is blocked by the header's Welsh-support mapping and the remaining live verification is pending.

Security Vulnerability Assessment — CVE suppression:

- [ ] Yes
- [x] No

PR checklist:

- [ ] All Acceptance Criteria verified against the real backend.
- [x] Functional journeys added; existing accessibility coverage extended with consolidation mapping.
- [x] Review feedback addressed and ticket epic confirmed.
- [x] Security Vulnerability Assessment prepared; no application code or breaking changes.
- [ ] Required checks green; baseline TypeScript failures resolved.
- [ ] Functional/accessibility browser evidence and cleanup results complete.
- [ ] Conventional commit and draft PR publication completed.

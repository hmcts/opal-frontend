# Cypress E2E Testing

Use this guide when writing or updating Cypress E2E tests and Cucumber feature files in opal-frontend.

## Required References

Read this guide's Feature Layout and Tags, Accessibility Coverage, Step Definitions, Actions, Flows, and Selectors,
and execution sections together with [AGENTS.md](../AGENTS.md), [REPO_GUIDELINES.md](REPO_GUIDELINES.md),
[SONAR.md](SONAR.md), and [CONTRIBUTING.md](CONTRIBUTING.md). These repository-contained rules are authoritative and require no installed skills.

## Feature Layout and Tags

See [Cypress release selection](CYPRESS_RELEASE_SELECTION.md) for release folders, tags, and run commands, and
[Extended test runs](EXTENDED_TEST_RUNS.md) for the shared `@extendedTest` policy.

- Preferred home is `cypress/e2e/functional/opal`.
- Feature files live under capability folders (for example, `features/release1a/manualAccountCreation/**`, `features/release1b/fineAccountEnquiry/**`).
- Tag scenarios with `@functional`, `@smoke`, and Jira IDs so suites can target subsets.
- New scenarios belong in the `opal` layout. The historical `Old_functional_E2E_Tests` path remains excluded by Cypress; do not recreate it for new coverage.

### Journey-Based Organisation

- Keep each feature file focused on one user journey or closely related behaviour. Do not combine unrelated account types or user journeys solely because they use the same screen.
- For account enquiry coverage, group scenarios by the account journey where practical, such as adult/youth defendant, parent/guardian-to-pay defendant, company defendant, minor creditor, and major creditor.
- Keep scenarios that intentionally exercise more than one journey in a clearly named shared feature rather than assigning them to one journey arbitrarily.
- Keep search-form validation, shared state behaviour, business-unit filters, and feature-toggle coverage separate from end-to-end journey features unless the scenario is specifically proving that journey.

For example, Release 1B Search and Matches journeys are organised as:

```
cypress/e2e/functional/opal/features/release1b/searchAndMatches/
  defendant/adult-youth/
  defendant/company/
  defendant/shared/
  minor-creditor/
  legacy-data/
```

### Legacy Data Scenarios

- Keep scenarios tagged `@LegacyData` together in a dedicated `legacy-data` feature file within the relevant capability.
- Retain the `@skip` and `@LegacyData` tags until the required seeded data is available.
- `@LegacyData` scenarios remain under `functional/opal`; they are distinct from the historical excluded legacy-suite path.

### Feature File Size and Execution

- Cypress executes and schedules work at the feature-file level. Split large, mixed feature files into focused journey files when doing so preserves clear behaviour boundaries.
- Focused feature files make test intent easier to locate and allow the execution environment to distribute independent journeys across workers more effectively.
- Do not split a feature merely by scenario count. Keep setup, assertions, and business intent coherent, and preserve scenario content when performing a structural reorganisation.

## Accessibility Coverage

- Accessibility specs live alongside features and should navigate to each page, inject `axe-core`, run scans, and assert no violations.
- When a new page or view is added to a feature, add or update its accessibility spec.

## Step Definitions

- Step definitions in `cypress/support/step_definitions/**` must be thin shims.
- Each Given, When, Then should delegate to a single Action or Flow method.
- Shared DB or setup logic belongs in `databaseSteps` or `support/utils`, not in steps.

## Actions, Flows, and Selectors

- Actions in `cypress/e2e/functional/opal/actions/**` wrap interactions, API stubs, and navigation using selectors from `cypress/shared/selectors/**`.
- Make the business outcome visible through an explicit `Then` step delegating to an expectation method. An action
  may wait for navigation or readiness, but should not be the only place that proves the scenario's outcome.
  When separating an existing action from its assertions, preserve the assertions and migrate every functional and
  accessibility caller. A page heading alone must not replace record identity, mode, permission, or no-write checks.
- Flows in `cypress/e2e/functional/opal/flows/**` compose actions into business journeys and are the verbs exposed to steps. Component specs use the direct script/helper style in the component-testing guide.
- Selectors are centralized. Add hooks in Angular templates and document them in `cypress/shared/selectors/**`. Avoid positional CSS.

### Shared fixtures and request setup

- Put reusable response builders and scenario data under the capability's `mocks/**`, and shared request wiring under
  `setup/**` or `intercept/**`. Actions should import these directly rather than importing another feature's Action
  module solely to reuse its fixtures or stubs. Do not introduce barrel exports.
- Extract only genuinely shared contracts. Preserve endpoint/method matching, query handling, aliases, and response
  semantics; leave scenario-specific selected-record behaviour with its owner. Keep business assertions in explicit
  expectation methods and mutable scenario data independent.
- Controlled reference responses prove frontend behaviour against those contracts. They do not establish deployed
  provider behaviour, live authentication, or permissions. Preserve the scenario's existing live/controlled boundary.

## Reusing feature-file steps

Apply this sequence when adding or modifying steps; existing unrelated features do not need a rewrite.
Component specs retain their direct script/helper style.

1. Search the step catalogue/source, Flows and Actions for the process and its synonyms. Start with the shared
   [authentication](../cypress/support/step_definitions/auth.steps.ts),
   [accessibility](../cypress/support/step_definitions/accessibility/accessibility.steps.ts) and
   [common assertions](../cypress/support/step_definitions/common.steps.ts).
2. Reuse an existing phrase when its preconditions, interaction and observable outcome match. Common heading, text
   and URL phrases already accept business values; do not add a feature-specific equivalent. Preserve business
   assertions that also check retained data, permissions, store state or API requests.
3. Parameterise varying business values with constrained expressions or validated DataTables. Reject unknown choices
   and columns rather than silently ignoring them. Keep scenario-specific input visible when it matters to the AC.
4. Share an existing Action/Flow when similar steps have different business intent. Add a phrase only for a different
   responsibility or outcome. Keep reuse local to the capability until multiple maintained capabilities need it.
5. Keep one delegate per binding. Flows own business orchestration and table interpretation; Actions own UI, network
   and confirmation details. Keep selectors out of Gherkin and do not infer page context from an available element.
   When changing a shared common assertion, move its existing body unchanged into a CommonActions method, retaining
   its logging, match strictness, selector and timeout; leave untouched assertions alone.
6. Before removing a binding, migrate every caller and check for undefined or ambiguous matches across the loaded
   registry. Cucumber matches text across Given/When/Then, so changing a keyword does not prevent ambiguity. Preserve
   scenario names, tags, Examples rows, Zephyr identity and independent setup.
7. Run browser journeys for every affected caller group and compare expanded scenario names, counts and tags before
   and after. Keep live and controlled data sources and keyboard interactions intact. Fewer bindings do not mean
   fewer tests or faster execution. Discovery/dry runs prove selection and binding only.

For changes to shared bindings, inventory every functional, accessibility, and smoke caller group. Compare selection
and run actual affected browser journeys before and after, using their configured prerequisites; do not substitute
mocks for unavailable live data. Preserve keyboard, confirmation, retained-state and no-write assertions.
Also run `corepack yarn lint:cypress`, `corepack yarn exec tsc --project e2e.tsconfig.json --noEmit`,
`corepack yarn check:jira:test-metadata`, and `corepack yarn find:duplicate:scenarios`.
Search all Cypress callers for removed phrases. Duplicate-scenario scanning supplements discovery; it does not prove
expression unambiguity. Preserve raw evidence before a runner resets its outputs.

### Keeping regression growth proportionate

Use component tests for exhaustive form-state rendering and validation, and retain E2E
coverage for complete journeys and meaningful integration boundaries. Before removing an
apparently duplicated scenario, map its assertions, data source, tags and external identity
to retained coverage. Mocked responses and live-service evidence are different contracts.

Reuse existing Steps, Flows and Actions, while giving each scenario independent mutable
state. Use focused spec/Story selections for development feedback without reducing required
full regressions. Report expanded examples, failures, retries, missing cases and wall time;
a successful runner exit alone does not prove a complete passing suite.

[Test-maintenance evidence](CONTRIBUTING.md#test-maintenance-evidence) applies to consolidated scenarios, changes to
shared fixtures or steps, and runtime claims.

### Reading functional timings in Jenkins

Search the console for `[functional-timing]`. The functional runner emits one JSON record per timing event in
`cypress run`, including serial and parallel executions. Group records by `worker` and project-relative `spec`.
`at` is Unix time in milliseconds on the worker. Feature bundles identify their `spec` even when preprocessing
starts before the feature hook. Early support-file and browser-launch events can be identified by worker and time.
Paths outside the project are recorded as `<external>`.

| Console event                         | What it measures                                                                                                                                                                                                                                |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cypress `Running:` → `before:spec`    | Time until the browser runner reaches the feature hook. A `before:browser:launch` event marks a new browser process launch when one occurs.                                                                                                     |
| `before:spec` → `before:spec:end`     | The first Cucumber before-spec handler call for that feature.                                                                                                                                                                                   |
| `preprocess:start` → `preprocess:end` | Each Webpack request for a support file or feature, including cached requests. `durationMs` is the elapsed wait for its result.                                                                                                                 |
| `after:spec`                          | `beforeTestsMs` runs from the first before-spec hook to Cypress's reported test start. `testsMs` is Cypress's test duration. `afterTestsMs` runs from the reported test end to the Node after-spec hook. Unavailable timing fields are omitted. |
| `spec:end`                            | `afterSpecHookMs` covers the Cucumber result handler and evidence cleanup. `specElapsedMs` runs from the first before-spec hook through that cleanup. Cypress subsequently prints its results table.                                            |

Compare the Jenkins `Running:` and result timestamps for the same feature when checking the whole interval.
Support and feature preprocessing can overlap each other and the before-spec hook. Read those spans alongside the
test window. Adding them to `beforeTestsMs` would double-count work. If Jenkins interrupts the run, the last event
for each worker shows which boundary it reached. Use the existing Cypress and Cucumber reports for test outcomes.

To investigate the end of the functional stage, group the following intervals by `worker` alone. The serial
runner uses `serial`. Parallel runs use the same worker numbers as the per-feature records.

| Interval                            | What it measures                                                                                                                                                                                                    |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Last `spec:end` → `after:run:start` | Time before Cypress enters that worker's run-finalization hook.                                                                                                                                                     |
| `after:run:start` → `after:run:end` | The complete hook. Each of `after:run:account-capture`, `after:run:cucumber`, `after:run:release-lock` and `after:run:screenshot-cleanup` emits its own `:start` and `:end`. Each end record includes `durationMs`. |
| `after:run:end` → `worker:exit`     | Time from hook completion until the shared runner observes its Cypress CLI child exit. The exit record contains the child's `exitCode` and `signal`.                                                                |

The Cucumber phase includes writing that worker's report. The suite-wide report merge runs after the workers exit.
An end marker means the phase returned or threw. If Jenkins stops the worker or its parent, the last recorded marker
gives a lower bound on progress. A missing end or exit marker leaves the completion time unknown.

## Running a feature and accessibility checks

Run an existing accessibility feature through the configured runner:

```bash
corepack yarn test:functional:serial --browser=chrome --spec 'cypress/e2e/functional/opal/features/release1b/searchAndMatches/searchAndMatchesAccessibility.feature'
```

Select other functional, accessibility, or smoke scenarios with the existing scripts in `package.json`.
Use the release guide for release-on/off and UAT Technical runs. Preserve their tag selection. Supply the configured test target
and authorised test accounts through the existing environment; never put credentials in documentation or evidence.
Record browser version, safe environment alias, command, selected/expanded scenario count, passes, failures, retries,
and skipped or pending cases. Zero executed scenarios or a successful discovery run is not passing browser evidence.

`test:a11y` and `pa11y` only print a message. They do not validate accessibility. Run the relevant accessibility features
and component checks; Axe is partial evidence, supplemented by keyboard/focus, screen-reader and native-browser checks
where applicable. Do not claim full WCAG 2.2 AA compliance from automated scans alone.

Every covered functional scenario requires exactly one `@JIRA-EPIC` and at least one `@JIRA-STORY`, `@JIRA-NFR`, or
`@JIRA-DEFECT`. Run `corepack yarn check:jira:test-metadata`; smoke and the configured dummy-feature exemption retain
their existing policy. Preserve Zephyr identities and do not invent tags to make the check pass.

## Confirmation and native leave-site dialogs

Application `window.confirm` and a browser's native `beforeunload` prompt are different boundaries. For application
confirmation tests, register the handler before triggering the action, assert its warning and invocation, and verify
the resulting route and retained state. A handler that was never called must not allow a false pass. Clean Cancel
paths must assert that no confirmation occurs. Keep native leave-site verification separate; `window:confirm` does
not prove native Leave/Cancel behaviour, and clearing `onbeforeunload` does not remove registered event listeners.

Cypress-launched Chromium browsers disable `DeprecateUnload` so Cypress can clean up and reinstall its window handlers
across navigation. Existing launch flags are preserved. Fully relaunch the browser after changing launch settings;
reassess this compatibility setting on a Cypress upgrade. Production confirmation and guard behaviour is unchanged.
Do not introduce global unload suppression into component tests or claim that suppressed native prompts were tested.

## Handling real product defects

- Record the failing scenario and evidence. Fix application behaviour only when that change is within the requested scope.
- Do not weaken assertions or skip required coverage merely to obtain a passing run.
- Report unavailable live prerequisites and required skipped, pending, or failing tests as incomplete verification.
- Apply the frontend Definition of Done; never claim agent completion while an applicable required check remains unmet.

# OPAL Frontend

This is an [Angular SSR](https://angular.dev/guide/ssr) application. There are two main reasons for this:

- the web server for when the app is deployed in Kubernetes.

- to proxy API requests to internally-facing backend API services, such as the [opal-fines-service](https://github.com/hmcts/opal-fines-service).

## Contents

- [Getting Started](#getting-started)
- [Engineering and Agent Guidance](#engineering-and-agent-guidance)
- [Local Development Strategy](#local-development-strategy)
- [Production Server](#5-production-server)
- [Dynatrace runtime configuration](#dynatrace-runtime-configuration)
- [Running Unit Tests](#running-unit-tests)
- [Running End-to-End Tests](#running-end-to-end-tests)
- [Running Tests Against JCDE Payloads](#running-tests-against-jcde-payloads)
- [Accessibility Tests](#running-accessibility-tests)
- [Switching Between Local and Published Common Libraries](#switching-between-local-and-published-common-libraries)
- [OpenAPI reference models](#openapi-reference-models)
- [OpenAPI docs](#openapi-docs)

## Getting Started

### Prerequisites

Running the application requires the following tools to be installed in your environment:

- [Node.js](https://nodejs.org/) at the version declared in `.nvmrc`.

- [Yarn](https://yarnpkg.com/) through Corepack, using the version declared by `package.json#packageManager`.

- [Docker](https://www.docker.com)

### Install Dependencies

Install dependencies by executing the following command:

```bash

yarn

```

### Engineering and Agent Guidance

Start with [AGENTS.md](AGENTS.md). The required workflows are self-contained in this repository; no additional skill
installation or sibling instruction repository is required.

- [Implementation standards](docs/REPO_GUIDELINES.md)
- [Contribution and review workflow](docs/CONTRIBUTING.md)
- [Code review guidelines](docs/CODE_REVIEW_GUIDELINES.md)
- [Component testing](docs/CYPRESS_COMPONENT_TESTING.md)
- [E2E and accessibility testing](docs/CYPRESS_E2E_TESTING.md)
- [Sonar quality requirements](docs/SONAR.md)
- [Frontend Definition of Done](docs/FRONTEND_DEFINITION_OF_DONE.md)

### Local Development Strategy

#### 1. Clone Backend Repositories

**IMPORTANT:** All repositories must be cloned into the same parent directory. For example, if you have a `GitHub` folder in your `Documents` directory, all of the following repositories should be cloned directly inside that `GitHub` folder:

```
Documents/
└── GitHub/
  ├── opal-shared-infrastructure/
  ├── opal-fines-service/
  ├── opal-user-service/
  ├── opal-logging-service/
  └── opal-frontend/
```

Clone the [opal-shared-infrastructure](https://github.com/hmcts/opal-shared-infrastructure) repository and follow the instructions in there to get it up and running. This is required for the below repositories:
Clone the [opal-fines-service](https://github.com/hmcts/opal-fines-service) repository and follow the instructions in there to get it up and running. This is required by the front end to make local Fines API requests.
Clone the [opal-user-service](https://github.com/hmcts/opal-user-service) repository and follow the instructions in there to get it up and running. This is required by the front end to make local User API requests.
Clone the [opal-logging-service](https://github.com/hmcts/opal-logging-service) repository and follow the instructions in there to get it up and running. This is required by the opal-fines-service to make local Logging API requests.

#### 2. Clone opal-frontend-common-ui-lib

Clone the [opal-frontend-common-ui-lib](https://github.com/hmcts/opal-frontend-common-ui-lib) repository and run:

```bash
yarn
yarn pack:local
```

This is required if you want to develop the frontend against the local version of the UI library using `yarn dev:local-lib:ssr`. It generates a local `.tgz` package in the repository root.

#### 3. Clone opal-frontend-common-node-lib

Clone the [opal-frontend-common-node-lib](https://github.com/hmcts/opal-frontend-common-node-lib) repository and run:

```bash
yarn
yarn pack:local
```

This is required if you want to develop the frontend against the local version of the Node library using `yarn dev:local-lib:ssr`. It generates a local `.tgz` package in the repository root.

#### 4. Development server

There are two ways to run the Angular SSR application depending on whether you are developing against local or published versions of the common libraries:

- To use the **published** versions of the libraries:

  ```bash
  yarn dev:ssr
  ```

  This starts the SSR dev server using the versions pinned in your `package.json`/`yarn.lock`. No packages are reinstalled.

- To use **local** versions of the libraries:

  First, ensure you've run `yarn pack:local` in both libraries and set the environment variables:

  ```bash
  export COMMON_UI_LIB_PATH="[INSERT PATH TO COMMON UI LIB REPOSITORY ROOT]"
  export COMMON_NODE_LIB_PATH="[INSERT PATH TO COMMON NODE LIB REPOSITORY ROOT]"
  ```

  **Ensure you've run `yarn pack:local` in both libraries and exported the environment variables before running this command.**

  Then run:

  ```bash
  yarn dev:local-lib:ssr
  ```

  This will install local `.tgz` packages and start the SSR dev server with those versions.

The application's home page will be available at **http://localhost:4200**.

**Note** this is running the [Angular SSR](https://angular.dev/guide/ssr) application and expects the [opal-fines-service](https://github.com/hmcts/opal-fines-service) to also be running locally to function correctly.

#### 5. Production server

There are two options depending on whether you're working with local or published versions of the common libraries. This command builds the [Angular SSR](https://angular.dev/guide/ssr) application for production and serves it. You will **not** have hot reloading in this mode.

- To build and serve the application using the **published** libraries:

  ```bash
  yarn build:serve:ssr
  ```

  This will:
  - Build the application for production using the versions pinned in your `package.json`/`yarn.lock`
  - Serve it on **http://localhost:4000**

- To build and serve the application using **local** libraries:

  First, ensure you've run `yarn pack:local` in both common libraries and set the environment variables:

  ```bash
  export COMMON_UI_LIB_PATH="[INSERT PATH TO COMMON UI LIB REPOSITORY ROOT]"
  export COMMON_NODE_LIB_PATH="[INSERT PATH TO COMMON NODE LIB REPOSITORY ROOT]"
  ```

  **Ensure you've run `yarn pack:local` in both libraries and exported the environment variables before running this command.**

  Then run:

  ```bash
  yarn build:serve:local-lib:ssr
  ```

  This will:
  - Install local `.tgz` packages for the common libraries
  - Build the application for production
  - Serve it on **http://localhost:4000**

The application's home page will be available at **http://localhost:4000**.

**Note** this is running the [Angular SSR](https://angular.dev/guide/ssr) application and expects the [opal-fines-service](https://github.com/hmcts/opal-fines-service) to also be running locally to function correctly.

##### Server rendering and session checks

Angular renders the full public error pages at `/error/concurrency-failure`, `/error/permission-denied` and `/error/internal-server`. For other document URLs, including direct links and unknown paths, it renders the Fines shell with an empty router outlet. The browser then runs the application routes and checks the session before showing protected content. Express continues to handle authentication, APIs, assets and health checks.

To verify that the production server renders the shell without making session or account requests, run the following from the repository root on a system with Unix sockets. The tests use a local listener and need no backend services.

```bash
corepack yarn build:ssr && node --test scripts/ssr-session.test.cjs
```

#### 6. Redis (Optional)

By default Redis is disabled for local development. If desired, start up a Redis instance locally:

```bash

docker run -p 6379:6379 -it redis/redis-stack-server:latest

```

And enable Redis integration within the application by setting the environment variable `FEATURES_REDIS_ENABLED` to `true`. The application will connect to Redis on the next startup.

#### 7. Launch Darkly (Optional)

By default Launch Darkly is disabled by default for local development. To enable set the following environment variables. Replace `XXXXXXXXXXXX` with the project client id.

```bash

export FEATURES_LAUNCH_DARKLY_ENABLED=true
export LAUNCH_DARKLY_CLIENT_ID=XXXXXXXXXXXX

```

The streaming of flags is disabled by default, if you would like to enable set the following environment variable.

```bash

export FEATURES_LAUNCH_DARKLY_STREAM=true

```

#### 8. Local feature flag overrides

Feature flag defaults are configured in `config/default.json` under `features.feature-flags`.

The `override` setting controls where the UI gets its feature flags from:

- `false` means Launch Darkly is used.
- `true` means the UI uses the configured `releases` values instead of Launch Darkly.

For local development, set `FEATURE_FLAGS_OVERRIDE` to `true` and set the release flags you need. The environment variable mappings are defined in `config/custom-environment-variables.json`, so these can be exported from your shell, including `~/.zshrc`.

For example:

```bash

export FEATURE_FLAGS_OVERRIDE=true
export RELEASE_1A_ENABLED=true
export RELEASE_1B_ENABLED=true

```

After updating `~/.zshrc`, reload your shell or run:

```bash

source ~/.zshrc
yarn dev:ssr

```

Leave `FEATURE_FLAGS_OVERRIDE` unset or set to `false` in deployed environments so Launch Darkly remains the source of truth.

The same-day payment card warning requires both `is-legacy-mode` and `release-1b-1-1` to be set to boolean `true` in Launch Darkly.

## Build

Run `yarn build:ssr` to build the project. The build artifacts will be stored in the `dist/opal-frontend` directory. This compiles both the node.js server-side code and angular code.

## Code style

We use [ESLint](https://github.com/typescript-eslint/typescript-eslint) and [Prettier](https://prettier.io/).

Running the linting:

```bash

yarn lint

```

You can fix prettier formatting issues using:

```bash

yarn  prettier:fix

```

There is a custom lint rule for member ordering to ensure members in the code are ordered in the following format:

```json
[
  "private-static-field",
  "protected-static-field",
  "public-static-field",
  "private-instance-field",
  "protected-instance-field",
  "public-instance-field",
  "constructor",
  "private-static-method",
  "protected-static-method",
  "public-static-method",
  "private-instance-method",
  "protected-instance-method",
  "public-instance-method"
]
```

## Running unit tests

Run `yarn test` to execute the unit tests via [Vitest](https://vitest.dev/).

Run `yarn test:watch` to execute unit tests in watch mode.

To check code coverage, run `yarn test:coverage`.
Code coverage can then be found in the `coverage` folder of the repository locally.

## Running end-to-end tests

We are using [cypress](https://www.cypress.io/) for our end-to-end tests (Cucumber `.feature` files).

### Prerequisites

- Start the SSR app locally. The default base URL is `http://localhost:4000/`.
- Override the base URL with `TEST_URL` if needed, for example when running against a deployed environment.
- Generic test runs default to `edge`. In CI, the pipeline falls back to `chrome` if Edge is unavailable. Explicit browser runs still fail if the requested browser is not installed.

### Opal mode (default)

Run `yarn test:smoke` to execute the end-to-end smoke tests in Opal mode.

```bash

yarn test:smoke

```

See [Cypress release selection](docs/CYPRESS_RELEASE_SELECTION.md) for release folders, tags, and run commands, and
[Extended test runs](docs/EXTENDED_TEST_RUNS.md) for the shared `@extendedTest` policy.

Run `yarn test:functional` to execute the end-to-end functional tests in Opal mode.

```bash

yarn test:functional

```

To filter scenarios by tag locally, set `TAGS` and use the tagged runner:

```bash

TAGS=@UAT-Technical yarn test:functional:tags
TAGS=@R1BDrop1UatTechJCDE yarn test:functional:tags
TAGS=@R1BDrop2UatTechJCDE yarn test:functional:tags
TAGS=@R1BDrop1UatTechPreprod yarn test:functional:tags
TAGS=@R1BDrop2UatTechPreprod yarn test:functional:tags

```

Run `yarn test:component` to execute the Cypress component suite.

### Running Tests Against JCDE Payloads

Some test environments require a different draft-account payload for JCDE. Set
`JCDE_OVERRIDE=true` to make the Cypress draft-account helpers load payloads
from `cypress/fixtures/draftAccounts/jcde/` instead of the default fixture
directory:

```bash
JCDE_OVERRIDE=true yarn test:functional
```

or

```bash
JCDE_OVERRIDE=true yarn cypress
```

The override is disabled by default. It applies to draft-account payloads
resolved by `getDraftPayloadFile`; approved-account fixtures and other Cypress
fixtures are unchanged. Add a matching file under
`cypress/fixtures/draftAccounts/jcde/` when a payload needs a JCDE-specific
version. For example, the current `adultOrYouthOnly` payload is available at
`cypress/fixtures/draftAccounts/jcde/adultOrYouthOnlyPayload.json`.

#### Release-scoped runners

The default functional runner excludes `@UAT-Technical`, `@R1BDrop1UatTechJCDE`, `@R1BDrop1UatTechPreprod`, `@R1BDrop2UatTechJCDE`, `@R1BDrop2UatTechPreprod`, `@skip`, and the off-state release tags, so the normal pipeline picks up the enabled-path coverage without automatically running the disabled-path scenarios.

Use these functional scripts when you need a release-aligned run locally or in a dedicated CI stage:

- `yarn test:functional:r1a`: current `R1A` positive coverage only
- `yarn test:functional:r1a_1_1`: `release-1a-1-1` enabled coverage only
- `yarn test:functional:r1a_1_1Off`: `release-1a-1-1` disabled coverage only
- `yarn test:functional:r1a_1_2`: `release-1a-1-2` enabled coverage only
- `yarn test:functional:r1a_1_3`: `release-1a-1-3` enabled coverage only
- `yarn test:functional:r1a_1_2Off`: `release-1a-1-2` disabled coverage only
- `yarn test:functional:r1a_1_3`: `release-1a-1-3` enabled coverage only
- `yarn test:functional:r1a_1_3Off`: `release-1a-1-3` disabled coverage only
- `yarn test:functional:r1a_and_r1b_drop1`: current `R1A` + `R1BDrop1` positive coverage only
- `yarn test:functional:r1ab`: current `R1A` + `R1B` positive coverage only
- `yarn test:functional:r1b_drop1`: current `R1BDrop1` coverage only
- `yarn test:functional:r1b_drop2`: current `R1BDrop2` coverage only
- `yarn test:functional:r1b_drop1_and_r1b_drop2`: combined `R1BDrop1` + `R1BDrop2` coverage only
- `yarn test:functional:all_flags_off`: technical disabled scenarios for `R1A`, `R1B`, `R1CWriteOff`, `R1CEnforcementOperationalReporting`, `R1CAdministration`, and `R1CFinancialMovements`

Use `yarn test:component` for all component coverage. Component tests mock responses, so they can run in any release environment. To run the component coverage for a single release, use `yarn test:component:r1a`, `yarn test:component:r1b`, or `yarn test:component:r1c`.

All three top-level runners accept:

- `--browser=<chrome|edge|firefox>` for an explicit browser
- `--mode=<opal|legacy>` for suite mode selection
- `--parallel` or `--serial` to override the default execution style

Examples:

```bash

yarn test:component --browser=chrome --parallel
yarn test:smoke --mode=legacy --serial
yarn test:functional --browser=firefox --mode=opal --parallel
yarn test:functional:r1ab --browser=chrome
yarn test:component --browser=edge
yarn test:component:r1b --browser=chrome

```

### Legacy app mode

To run the UAT-Technical-tagged functional tests against legacy app mode locally:
This keeps the functional suite on the normal OPAL spec tree and only switches the app/helpers into legacy mode.

```bash

yarn test:functional:uat_legacy
yarn test:functional:uat_legacy_r1a
yarn test:functional:uat_legacy_r1b_drop1_jcde
yarn test:functional:uat_legacy_r1b_drop1_preprod
yarn test:functional:uat_legacy_r1b_drop2_jcde
yarn test:functional:uat_legacy_r1b_drop2_preprod
yarn test:functional:uat_legacy_r1b_drop1_and_r1b_drop2_jcde
yarn test:functional:uat_legacy_r1b_drop1_and_r1b_drop2_preprod
yarn test:functional:uat_legacy_r1a_and_r1b_drop1_preprod
yarn test:functional:uat_legacy_r1a_and_r1b_preprod

```

The `*_jcde` variants enable `JCDE_OVERRIDE=true` so
draft-account payloads resolve from `cypress/fixtures/draftAccounts/jcde/`.

### Dev-JCDE (CI / PR builds)

If you do not add a selector label, the CNP pipeline uses its normal default functional selection:

- functional tags: `not (@UAT-Technical or @R1BDrop1UatTechJCDE or @R1BDrop1UatTechPreprod or @R1BDrop2UatTechJCDE or @R1BDrop2UatTechPreprod or @R1BDrop3UatTechJCDE or @R1BDrop3UatTechPreprod) and not @skip and not (@R1AOff or @R1A1_1Off or @R1A1_2Off or @R1A1_3Off or @R1BOff or @R1CWriteOffOff or @R1CEnforcementOperationalReportingOff)`
- functional specs: all functional features, unless one or more `test_*` routing labels are present

PR labels supported by the CNP pipeline:

- `run_release:r1a`: run the current `R1A` positive suite only
- `run_release:r1a_1_1`: run the `release-1a-1-1` enabled scenarios only
- `run_release:r1a_1_1_off`: run the `release-1a-1-1` disabled scenarios only
- `run_release:r1a_1_2`: run the `release-1a-1-2` enabled scenarios only
- `run_release:r1a_1_2_off`: run the `release-1a-1-2` disabled scenarios only
- `run_release:r1a_1_3`: run the `release-1a-1-3` enabled scenarios only
- `run_release:r1a_1_3_off`: run the `release-1a-1-3` disabled scenarios only
- `run_release:r1ab`: run the current `R1A` + `R1B` positive suite only
- `run_release:r1a_off`: run the `release-1a` disabled technical scenarios only
- `run_release:r1b_off`: run the `release-1b` disabled technical scenarios only
- `run_release:r1c_write_off_off`: run the `release-1c-write-off` disabled technical scenarios only
- `run_release:r1c_enforcement_operational_reporting_off`: run the `release-1c-enforcement-operational-reporting` disabled technical scenarios only
- `run_tag:<expression>`: run a tagged functional subset; the pipeline always appends `not @skip`
- `enable_legacy_mode`: switch the dev environment to legacy mode and point the legacy gateway at JCDE
- `debug_cypress`: enable browser-startup and spec-compilation diagnostics in the Jenkins console for PR builds; preserves any existing `DEBUG` setting. Add or remove the label before rebuilding to enable or disable these extra diagnostics.
- `debug_cypress_chrome`: run the existing CNP test selection in Chrome with the same diagnostics enabled, to compare an Edge failure. Requires Chrome on the agent. Remove the label before rebuilding to restore normal browser selection. Both debug labels exclude launcher environment dumps.
- `test_authorisation`: route the default CNP functional selection to the `authorisation` functional area
- `test_enq`: route the default CNP functional selection to the `accountEnquiry` / `fineAccountEnquiry` functional area
- `test_remo`: route the default CNP functional selection to the `reciprocalMaintenance` functional area
- `test_mac`: route the default CNP functional selection to the `manualAccountCreation` functional area
- `skip_opal_component`: skip the opal component stage in CNP

For release-scoped PR runs, use one of the `run_release:*` labels listed above instead of
`run_tag:<expression>`.

`run_release` skips smoke tests automatically. It also scopes component execution to the matching current-release package where supported, so an `r1a` run does not execute `R1B` or `R1C` component coverage. Off-state release selectors run the functional off-state coverage only. Do not combine `run_release` with `run_tag` or `enable_legacy_mode`.

When legacy mode is enabled in CI, you must also provide a `run_tag:<expression>` label, for example `run_tag:@UAT-Technical`, `run_tag:@R1BDrop1UatTechJCDE`, `run_tag:@R1BDrop2UatTechJCDE`, or `run_tag:@R1BDrop3UatTechJCDE`, to scope the suite. The pipeline always appends `not @skip`.

Drop 3 follows the Drop 2 CNP selection pattern: `@R1BDrop3UatTechJCDE` and `@R1BDrop3UatTechPreprod` are excluded from default functional runs, and selecting the JCDE tag automatically enables `JCDE_OVERRIDE`. The R1A-only suite excludes `@R1BDrop3` alongside Drops 1 and 2.

For JCDE PR builds, `enable_legacy_mode` passes `IS_LEGACY_MODE=true` to both the frontend and fines service and enables `FEATURE_FLAGS_OVERRIDE`. The frontend maps `IS_LEGACY_MODE` to the boolean `is-legacy-mode` feature flag, whose configured default is `false`. For local legacy mode, set both `FEATURE_FLAGS_OVERRIDE=true` and `IS_LEGACY_MODE=true`. When feature flag overrides are disabled, Launch Darkly controls `is-legacy-mode`.

The `test_*` routing labels only affect the normal CNP path. If `run_release:<suite>` is present, the release suite decides both the tags and the spec selection.

### Nightly pipeline stages

The nightly Jenkins pipeline runs its stages in this order after checkout and test setup:

- `Component Tests` runs when `Component=true`.
- `Smoke Tests` runs when `Smoke=true`.
- `Functional Tests` runs when `Functional=true`.
- `LEGACY_DEMO_SUITE` selects which optional demo legacy stage runs. The supported values are `R1A_AND_R1B_DROP1` (default), `R1A`, `R1A_AND_R1B`, `R1B_OFF`, `R1A_OFF`, `R1A_AND_R1B_OFF`, and `NONE`.
- `R1A Legacy Demo` runs when `LEGACY_DEMO_SUITE=R1A`. It points `TEST_URL` at `https://opal-frontend.demo.apps.hmcts.net/`, switches app mode to legacy, and runs `yarn test:functional:r1a`.
- `R1A and R1B Drop1 Legacy Demo` runs when `LEGACY_DEMO_SUITE=R1A_AND_R1B_DROP1`. It uses the same demo legacy flow and runs `yarn test:functional:r1a_and_r1b_drop1`.
- `R1A and R1B Legacy Demo` runs when `LEGACY_DEMO_SUITE=R1A_AND_R1B`. It uses the same demo legacy flow and runs `yarn test:functional:r1ab`, including R1B Drops 1, 2 and 3.
- `RunUatTech=true` enables the selected nightly UAT-Technical suite.
- `UAT_TECHNICAL_SUITE=R1A` runs `yarn test:functional:uat_legacy_r1a`.
- `UAT_TECHNICAL_SUITE=R1BDrop1` with `LEGACY_URL=DEV` runs `yarn test:functional:uat_legacy_r1b_drop1_jcde`.
- `UAT_TECHNICAL_SUITE=R1BDrop1` with `LEGACY_URL=PRE-PROD` runs `yarn test:functional:uat_legacy_r1b_drop1_preprod`.
- `UAT_TECHNICAL_SUITE=R1BDrop2` with `LEGACY_URL=DEV` runs `yarn test:functional:uat_legacy_r1b_drop2_jcde`.
- `UAT_TECHNICAL_SUITE=R1BDrop2` with `LEGACY_URL=PRE-PROD` runs `yarn test:functional:uat_legacy_r1b_drop2_preprod`.
- `UAT_TECHNICAL_SUITE=R1BDrop1AndR1BDrop2AndR1BDrop3` with `LEGACY_URL=DEV` runs `yarn test:functional:uat_legacy_r1b_drop1_and_r1b_drop2_and_r1b_drop3_jcde`.
- `UAT_TECHNICAL_SUITE=R1BDrop1AndR1BDrop2AndR1BDrop3` with `LEGACY_URL=PRE-PROD` runs `yarn test:functional:uat_legacy_r1b_drop1_and_r1b_drop2_and_r1b_drop3_preprod`.
- `UAT_TECHNICAL_SUITE=R1AAndR1BDrop1` runs `yarn test:functional:uat_legacy_r1a_and_r1b_drop1_preprod` and uses the pre-prod legacy gateway.
- `UAT_TECHNICAL_SUITE=R1AAndR1B` runs `yarn test:functional:uat_legacy_r1a_and_r1b_preprod`, including R1A and R1B Drops 1, 2 and 3, and uses the pre-prod legacy gateway.
- JCDE-only UAT Technical runs are handled through the CNP pipeline rather than the nightly combined R1A/R1B options.
- `Legacy Tests` runs only when `Legacy=true`. It runs the general functional suite in legacy mode.
- `RunChrome=true` switches the selected nightly stages to Chrome instead of the default browser.
- `RunFirefox=true` switches the selected nightly stages to Firefox instead of the default browser.

Notes for the nightly pipeline:

- The nightly pipeline uses Edge by default. If Edge is unavailable on the Jenkins agent, it falls back to Chrome.
- `RunChrome` and `RunFirefox` are mutually exclusive browser overrides for the selected stages.
- Selecting `RunChrome` or `RunFirefox` does not add any extra test stages. It only changes the browser used by the stages enabled for that run.
- Nightly demo and UAT-Technical stages make a best-effort attempt to capture full `opal-frontend` and `opal-fines-service` pod logs into the stage artifact directory under `pod-logs/`. The namespace is inferred from the stage URL (`opal-demo` or `opal-staging`) and can be overridden with `NIGHTLY_POD_LOG_NAMESPACE`; set `NIGHTLY_POD_LOG_TAIL_LINES` to capture only the last N lines.
- If no other parameters are changed, the default-enabled nightly stages still run, using the selected browser override when one is set.
- `LEGACY_URL` defaults to `PRE-PROD`.
- `LEGACY_URL=PRE-PROD` points the legacy gateway checks at `https://cloudgobgateway.test.platform.hmcts.net/opal`.
- `LEGACY_URL=DEV` uses the staging legacy DB stub, skips the pre-prod `getGmasTest` health check, and does not patch the demo `app-mode` LaunchDarkly flag to `legacy`.
- `ZephyrExecution=true`, or a Friday nightly run, enables the Zephyr reporting flow for the normal component and functional paths.

### Debugging

Run `yarn cypress` to open the Cypress console.

```bash

yarn cypress

```

Use `yarn cypress:legacy:jcde` to open the Cypress console in legacy mode with the JCDE payload override enabled.

### Reports

After a clean run, artifacts and reports are written to `functional-output/` and `smoke-output/`.
Replace `<browser>` with `chrome`, `edge`, or `firefox`.

```text
functional-output/
  component/
    <browser>/
      html/
        component-report.html
        assets/...
      zephyr/
        cypress-report-1.json
      json/
        .jsons/
          mochawesome*.json
      junit/
        component-test-output-*.xml
      screenshots/...
  prod/
    <browser>/
      opal-mode-test-output-*.xml
      <browser>-test-result.xml
      cucumber/
        OPAL-report-*.ndjson
        <browser>-report.ndjson
        <browser>-report.html
      zephyr/
        cucumber-report.json
        cypress-report-1.json
      legacy/
        legacy-mode-test-output-*.xml
        legacy-test-result.xml
        cucumber/
          LEGACY-report-*.ndjson
          legacy-report.ndjson
          legacy-report.html
        zephyr/
          cucumber-report.json
          cypress-report-1.json
      r1a-legacy-demo/
        r1a-legacy-demo-test-result.xml
        cucumber/
          r1a-legacy-demo-report.ndjson
          r1a-legacy-demo-report.html
        zephyr/
          cucumber-report.json
      all-flags-off-legacy-demo/
        all-flags-off-legacy-demo-test-result.xml
        cucumber/
          all-flags-off-legacy-demo-report.ndjson
          all-flags-off-legacy-demo-report.html
        zephyr/
          cucumber-report.json
      r1ab-legacy-demo/
        r1ab-legacy-demo-test-result.xml
        cucumber/
          r1ab-legacy-demo-report.ndjson
          r1ab-legacy-demo-report.html
        zephyr/
          cucumber-report.json
      r1b-drop1-legacy-demo/
        r1b-drop1-legacy-demo-test-result.xml
        cucumber/
          r1b-drop1-legacy-demo-report.ndjson
          r1b-drop1-legacy-demo-report.html
        zephyr/
          cucumber-report.json
      r1b-drop2-legacy-demo/
        r1b-drop2-legacy-demo-test-result.xml
        cucumber/
          r1b-drop2-legacy-demo-report.ndjson
          r1b-drop2-legacy-demo-report.html
        zephyr/
          cucumber-report.json
      r1b-drop1-and-r1b-drop2-legacy-demo/
        r1b-drop1-and-r1b-drop2-legacy-demo-test-result.xml
        cucumber/
          r1b-drop1-and-r1b-drop2-legacy-demo-report.ndjson
          r1b-drop1-and-r1b-drop2-legacy-demo-report.html
        zephyr/
          cucumber-report.json
      uat-technical-r1a/
        uat-technical-r1a-test-result.xml
        cucumber/
          uat-technical-r1a-report.ndjson
          uat-technical-r1a-report.html
        zephyr/
          cucumber-report.json
      uat-technical-r1b-drop1/
        uat-technical-r1b-drop1-test-result.xml
        cucumber/
          uat-technical-r1b-drop1-report.ndjson
          uat-technical-r1b-drop1-report.html
        zephyr/
          cucumber-report.json
      uat-technical-r1b-drop2/
        uat-technical-r1b-drop2-test-result.xml
        cucumber/
          uat-technical-r1b-drop2-report.ndjson
          uat-technical-r1b-drop2-report.html
        zephyr/
          cucumber-report.json
      uat-technical-r1b-drop1-and-r1b-drop2-and-r1b-drop3/
        uat-technical-r1b-drop1-and-r1b-drop2-and-r1b-drop3-test-result.xml
        cucumber/
          uat-technical-r1b-drop1-and-r1b-drop2-and-r1b-drop3-report.ndjson
          uat-technical-r1b-drop1-and-r1b-drop2-and-r1b-drop3-report.html
        zephyr/
          cucumber-report.json
  screenshots/
    <browser>/...
    <browser>/legacy/...
  videos/...
  zephyr/
    cypress-report-1.json
    cucumber-report.json
    temp/...
  account_evidence/...

smoke-output/
  prod/
    <browser>/
      opal-mode-test-output-*.xml
      <browser>-test-result.xml
      cucumber/
        OPAL-report-*.ndjson
        smoke-report.ndjson
        smoke-report.html
      zephyr/
        cucumber-report.json
      legacy/
        legacy-mode-test-output-*.xml
        legacy-test-result.xml
        cucumber/
          LEGACY-report-*.ndjson
          legacy-report.ndjson
          legacy-report.html
  screenshots/
    <browser>/...
    <browser>/legacy/...
  zephyr/
    cucumber-report.json
```

Notes:

- `functional-output/component/<browser>/json/.jsons/` is the raw Mochawesome JSON used to build `html/component-report.html`.
- Each nightly stage now copies its Zephyr JSON into that stage's own artifact directory as well as the shared root `*-output/zephyr/` location used by the existing scripts.
- `functional-output/prod/<browser>/legacy/` and `smoke-output/prod/<browser>/legacy/` are only created for legacy-mode runs.
- `functional-output/prod/<browser>/{r1a-legacy-demo,r1ab-legacy-demo,r1b-drop1-legacy-demo,r1b-drop2-legacy-demo,r1b-drop1-and-r1b-drop2-legacy-demo,uat-technical-r1a,uat-technical-r1b-drop1,uat-technical-r1b-drop2,uat-technical-r1b-drop1-and-r1b-drop2-and-r1b-drop3,uat-technical-r1a-and-r1b-drop1,uat-technical-r1a-and-r1b}/` are created by the dedicated nightly demo stages.
- `videos/` is only expected when using `yarn test:functionalOpalVideo`.
- `account_evidence/` is only expected when legacy evidence capture is enabled.
- These older component paths should not be recreated on a clean run: `functional-output/component-report/`, `functional-output/component-html/`, and `functional-output/prod/<browser>/component/`.

## Running accessibility tests

We are using [axe-core](https://github.com/dequelabs/axe-core) and [cypress-axe](https://github.com/component-driven/cypress-axe) to check the accessibility.
Run the production server and once running you can run the smoke or functional test commands.

> See [opal-frontend-common-ui-lib](https://github.com/hmcts/opal-frontend-common-ui-lib), [opal-frontend-common-node-lib](https://github.com/hmcts/opal-frontend-common-node-lib), and [opal-frontend-common-cypress-lib](https://github.com/hmcts/opal-frontend-common-cypress-lib) for usage and build instructions.

## Dynatrace runtime configuration

The SSR server reads `DYNATRACE_ENABLED` and `DYNATRACE_SCRIPT_URL` at startup. Both are optional; monitoring is off by default. Set `DYNATRACE_ENABLED=true` and provide the complete HTTPS JavaScript URL supplied for that deployment environment to include the script in the rendered `<head>`. The URL must use a `dynatrace.com` subdomain, which is already allowed by the shared CSP. An absent or invalid URL leaves the page unchanged. The script uses `async` so a failed download does not block application scripts.

The base Helm values disable Dynatrace and contain no URL. Supply the flag and environment-specific URL through deployment values; the development and staging templates accept `DYNATRACE_ENABLED` and `DYNATRACE_SCRIPT_URL`. Before enabling an environment, confirm its script URL, ingestion endpoints, and automatic-start setting with the Dynatrace team, then verify telemetry in that environment. The SSR integration only inserts the script and does not call `dtrum.enable()`.

Consent controls and persistence are outside PO-10538. Before adding them, agree whether the script may download before acceptance. That decision determines whether SSR loading can remain or must move behind consent.

## Switching Between Local and Published Common Libraries

This project supports switching between local and published versions of the `opal-frontend-common`, `opal-frontend-common-node`, and `opal-frontend-common-cypress` libraries using the following scripts:

### Switching to Local Versions

First, ensure you've run `yarn pack:local` in the library repos you want to use locally and exported the repository root paths (where the `.tgz` files are created):

```bash
# In your shell config file (.zshrc, .bash_profile, etc.)
export COMMON_UI_LIB_PATH="[INSERT PATH TO COMMON UI LIB FOLDER]"
export COMMON_NODE_LIB_PATH="[INSERT PATH TO COMMON NODE LIB FOLDER]"
export COMMON_CYPRESS_LIB_PATH="[INSERT PATH TO COMMON CYPRESS LIB FOLDER]"
```

Then, run the following scripts:

```bash
yarn import:local:common-ui-lib
yarn import:local:common-node-lib
yarn import:local:common-cypress-lib
```

These commands will remove the published versions and install local `.tgz` packages from each configured path.

### Switching to Published Versions

If you have installed local `.tgz` packages and want to return to npm-published packages, first ensure your `package.json` dependencies are semver values (not `file:` tarball paths), then reinstall.

```bash
yarn add @hmcts/opal-frontend-common@<VERSION> @hmcts/opal-frontend-common-node@<VERSION>
yarn add --dev @hmcts/opal-frontend-common-cypress@<VERSION>
yarn install
```

You can also use:

```bash
yarn import:published:common-ui-lib
yarn import:published:common-node-lib
yarn import:published:common-cypress-lib
```

These scripts read the target version from package.json.
If package.json still contains `file:...tgz` values, they will reinstall local tarballs rather than npm-published versions.

This is useful when you're no longer working on the libraries directly or want to verify against the published versions that your project is pinned to.

**Note:** Version upgrades should come via Renovate PRs. These commands do **not** upgrade to the latest; they reinstall the exact versions specified in `package.json`. For extra safety in CI, consider using `yarn install --immutable` to prevent lockfile drift.

### How Shared Cypress Scripts Work

The Cypress helper commands in `opal-frontend` now come from the shared package `@hmcts/opal-frontend-common-cypress`, not from source files stored in this repository.

1. How `opal-frontend` scripts find the commands:
   `opal-frontend/package.json` keeps the same script names, but the script bodies now call package binaries such as `opal-cypress-find-duplicate-scenarios` and `opal-cypress-find-unused-steps`. Those binary names are declared in `opal-frontend-common-cypress-lib/package.json` and are made available automatically by Yarn when `@hmcts/opal-frontend-common-cypress` is installed as a dev dependency.
2. Why the commands still operate on `opal-frontend` files:
   The shared binaries run from the consuming repository's working directory and use the paths passed in the script, for example `--root cypress/e2e/functional/opal/features`. So the code lives in the shared package, but the files being scanned or written are still the files in `opal-frontend`.
3. How the sibling repo is involved during local development:
   `opal-frontend` does not read sibling repositories directly during a normal script run. It only does so when you intentionally switch to a locally packed tarball by setting `COMMON_CYPRESS_LIB_PATH` and running `yarn import:local:common-cypress-lib`. After that install step, the same script names still work, but they execute the locally packed version of the shared package instead of the published npm version.

## OpenAPI reference models

- Run `yarn generate:openapi` to download and merge the fines-service specs, then emit reference-only models to `src/app/generated/api-client` and `src/app/flows/fines/services/opal-fines-service/{interfaces/generated,types/generated}`.
- The generated files are gitignored and excluded from TypeScript/Jasmine; they are **not** used by application code or tests.
- When schema changes are needed, copy shapes from the generated output into the hand-written interfaces under `src/app/flows/fines/services/opal-fines-service/interfaces` and adjust as required.

## OpenAPI docs

- Backend fines OpenAPI specs live in the fines service repo under `src/main/resources/openapi/` (DefendantAccount, MajorCreditor, MinorCreditor, common, types) and are merged via `openapi/openapi-merge-config.json`.
- The merged spec is written locally to `openapi/opal-merged.yaml` when you run `yarn generate:openapi`; open that file for endpoint/schema details or to copy shapes into the hand-cranked interfaces.

**Platform note:** `import:*` scripts use Unix shell commands (`rm`, `ls`, `grep`) and are intended for macOS/Linux environments.

## Angular code scaffolding

Run `yarn ng generate component component-name` to generate a new component. You can also use `yarn ng generate directive|pipe|service|class|guard|interface|enum|module`.

Note the requirement for prefixing the `ng` commands with `yarn`

# Zephyr Automation

Zephyr Automation is a tool for integrating test results and ticket management between Zephyr, Jira, and test frameworks (Cucumber, Cypress). It automates the creation and updating of Jira tickets and Zephyr executions based on test reports.

## Features

- Create or update Jira tickets from test results
- Create Zephyr executions
- Supports Cucumber and Cypress JSON reports

## Project Scripts (zephyr:\*)

- Zephyr scripts still use the JSON report paths listed below as their inputs. Their console output is also mirrored to `tmp/zephyr/*.log`, with each script overwriting its own log file on the next run. `/tmp` is gitignored.
- `zephyr:cypress:jira-create`: Create Jira tickets from the Cypress JSON report at `functional-output/zephyr/cypress-report-1.json`.
- `zephyr:cypress:jira-update`: Update Jira tickets using the Cypress JSON report at `functional-output/zephyr/cypress-report-1.json`.
- `zephyr:cypress:jira-execute`: Create a Zephyr execution from the Cypress JSON report at `functional-output/zephyr/cypress-report-1.json`.
- `zephyr:cucumber:functional:jira-create`: Create Jira tickets from the functional Cucumber JSON report at `functional-output/zephyr/cucumber-report.json`.
- `zephyr:cucumber:functional:jira-update`: Update Jira tickets using the functional Cucumber JSON report at `functional-output/zephyr/cucumber-report.json`.
- `zephyr:cucumber:functional:jira-execute`: Create a Zephyr execution from the functional Cucumber JSON report at `functional-output/zephyr/cucumber-report.json`.
- `zephyr:cucumber:smoke:jira-create`: Create Jira tickets from the smoke Cucumber JSON report at `smoke-output/zephyr/cucumber-report.json`.
- `zephyr:cucumber:smoke:jira-update`: Update Jira tickets using the smoke Cucumber JSON report at `smoke-output/zephyr/cucumber-report.json`.
- `zephyr:cucumber:smoke:jira-execute`: Create a Zephyr execution from the smoke Cucumber JSON report at `smoke-output/zephyr/cucumber-report.json`.
- `zephyr:test:component`: Reset outputs, run component tests, then create a Zephyr execution from the Cypress JSON report.
- `zephyr:test:functional`: Reset outputs, run functional tests, then create a Zephyr execution from the functional Cucumber JSON report.
- `zephyr:test:r1a_legacy_demo`: Reset outputs, run the R1A legacy demo functional suite, then create a Zephyr execution from the functional Cucumber JSON report.
- `zephyr:test:r1a_and_r1b_drop1_legacy_demo`: Reset outputs, run the R1A and R1BDrop1 legacy demo functional suite, then create a Zephyr execution from the functional Cucumber JSON report.
- `zephyr:test:r1ab_legacy_demo`: Reset outputs, run the R1A and R1B legacy demo functional suite, then create a Zephyr execution from the functional Cucumber JSON report.
- `zephyr:test:r1b_drop1_legacy_demo`: Reset outputs, run the R1BDrop1 legacy demo functional suite, then create a Zephyr execution from the functional Cucumber JSON report.
- `zephyr:test:r1b_drop2_legacy_demo`: Reset outputs, run the R1BDrop2 legacy demo functional suite, then create a Zephyr execution from the functional Cucumber JSON report.
- `zephyr:test:r1b_drop1_and_r1b_drop2_legacy_demo`: Reset outputs, run the combined R1BDrop1 and R1BDrop2 legacy demo functional suite, then create a Zephyr execution from the functional Cucumber JSON report.
- `zephyr:test:r1a_off_legacy_demo`: Reset outputs, run the all-flags-off legacy demo functional suite, then create a Zephyr execution from the functional Cucumber JSON report.
- `zephyr:test:smoke`: Reset outputs, run smoke tests, then create a Zephyr execution from the smoke Cucumber JSON report.
- `zephyr:test:uat_technical`: Reset outputs, run the R1A UAT-Technical legacy-mode functional suite, then create a Zephyr execution from the functional Cucumber JSON report.
- `zephyr:test:uat_technical_r1a`: Reset outputs, run the R1A UAT-Technical legacy-mode functional suite, then create a Zephyr execution from the functional Cucumber JSON report.
- `zephyr:test:uat_technical_r1b_drop1_jcde`: Reset outputs, run the R1BDrop1 JCDE UAT-Technical legacy-mode functional suite, then create a Zephyr execution from the functional Cucumber JSON report.
- `zephyr:test:uat_technical_r1b_drop1_preprod`: Reset outputs, run the R1BDrop1 PRE-PROD UAT-Technical legacy-mode functional suite, then create a Zephyr execution from the functional Cucumber JSON report.
- `zephyr:test:uat_technical_r1b_drop2_jcde`: Reset outputs, run the R1BDrop2 JCDE UAT-Technical legacy-mode functional suite, then create a Zephyr execution from the functional Cucumber JSON report.
- `zephyr:test:uat_technical_r1b_drop2_preprod`: Reset outputs, run the R1BDrop2 PRE-PROD UAT-Technical legacy-mode functional suite, then create a Zephyr execution from the functional Cucumber JSON report.
- `zephyr:test:uat_technical_r1b_drop1_and_r1b_drop2_jcde`: Reset outputs, run the combined R1BDrop1 and R1BDrop2 JCDE UAT-Technical legacy-mode functional suite, then create a Zephyr execution from the functional Cucumber JSON report.
- `zephyr:test:uat_technical_r1b_drop1_and_r1b_drop2_preprod`: Reset outputs, run the combined R1BDrop1 and R1BDrop2 PRE-PROD UAT-Technical legacy-mode functional suite, then create a Zephyr execution from the functional Cucumber JSON report.
- `zephyr:test:uat_technical_r1a_and_r1b_drop1_preprod`: Reset outputs, run the combined R1A and R1BDrop1 PRE-PROD UAT-Technical legacy-mode functional suite, then create a Zephyr execution from the functional Cucumber JSON report.
- `zephyr:test:uat_technical_r1a_and_r1b_preprod`: Reset outputs, run the combined R1A, R1BDrop1, and R1BDrop2 PRE-PROD UAT-Technical legacy-mode functional suite, then create a Zephyr execution from the functional Cucumber JSON report.
- `zephyr:test:legacy`: Reset outputs, run the legacy-mode functional suite, then create a Zephyr execution from the functional Cucumber JSON report.

## Test Metadata Maintenance

- `opal-cypress-find-tests-missing-epic`: Report executable Cypress tests that have no Jira epic metadata.
- `opal-cypress-resolve-placeholder-jira-epics`: Resolve placeholder epic values from `cypress/jira-epic-placeholders.json`. Add `--write` to update matching placeholders in test files.
- `opal-cypress-find-tests-with-multiple-epics`: Report executable Cypress tests that have more than one Jira epic reference.
- `yarn check:jira:test-metadata`: Scan all covered component specs and functional E2E feature files and validate Jira metadata on every executable test, including rejecting multiple `@JIRA-EPIC` values on a single test.
- `yarn find:duplicate:scenarios`: Report duplicate scenario names across the functional OPAL feature suite.
- `yarn find:unused:steps`: Report step definitions that are not referenced by the scanned feature files.
- `yarn extract:jira:po-keys-from-tests`: Extract Jira test keys from Cypress specs and feature files into `matches.csv`.
- The Jira metadata check also runs in the CI pipeline. Component tests must include `@JIRA-EPIC` and either `@JIRA-STORY` or `@JIRA-DEFECT`. Functional E2E tests must include `@JIRA-EPIC` and at least one of `@JIRA-STORY`, `@JIRA-NFR`, or `@JIRA-DEFECT`. Smoke tests are not checked here, and `dummyTest.feature` remains exempt.

### Supported Tags

The following tags can be used in your test scenarios to control ticket creation, linking, and metadata:

| Tag Prefix            | Example Value             | Description                                                        |
| --------------------- | ------------------------- | ------------------------------------------------------------------ |
| `@JIRA-TEST-KEY:`     | `@JIRA-TEST-KEY:PROJ-123` | Associates the test with an existing Jira issue key.               |
| `@JIRA-TEST-KEY:PO-*` | `@JIRA-TEST-KEY:PO-1234`  | Associates one executable test with one Zephyr PO test case key.   |
| `@JIRA-COMPONENT:`    | `@JIRA-COMPONENT:API`     | Adds the specified Jira component to the ticket.                   |
| `@JIRA-LABEL:`        | `@JIRA-LABEL:smoke`       | Adds the specified label to the Jira ticket.                       |
| `@JIRA-EPIC:`         | `@JIRA-EPIC:PROJ-456`     | Links the ticket to the specified Jira Epic.                       |
| `@JIRA-NFR:`          | `@JIRA-NFR:PROJ-789`      | Links the ticket to a Non-Functional Requirement (NFR) Jira issue. |
| `@JIRA-LINK:`         | `@JIRA-LINK:PROJ-321`     | Creates a generic link to another Jira issue.                      |
| `@JIRA-STORY:`        | `@JIRA-STORY:PROJ-654`    | Links the ticket to a Jira Story.                                  |
| `@JIRA-DEFECT:`       | `@JIRA-DEFECT:PROJ-987`   | Links the ticket to a Jira Defect.                                 |
| `@JIRA-IGNORE:`       | `@JIRA-IGNORE`            | Prevents ticket creation or update for this test.                  |

- Tags are case-sensitive and must be used exactly as shown.
- `yarn check:jira:test-metadata` uses `@hmcts/opal-frontend-common-cypress` to enforce the covered-test Jira metadata policy, including the single-epic rule.

## SSO renewal

With `FEATURES_SSO_ENABLED=false`, local and Cypress stub logins skip silent renewal.
With `FEATURES_SSO_ENABLED=true`, enable Redis session storage and configure the existing
managed Redis connection. The Node library stores the serialised MSAL cache and a temporary
renewal lock in the same Express session (`sess:<sessionId>`). Other pods can reuse the renewed
credentials. Logout destroys the session and its cache.

The Node library binds each SSO session to the origin of the configured `frontendHostname`
(scheme, host and port). Set `FRONTEND_HOSTNAME` consistently across pods for each deployment
and use distinct origins for Fines and RM. Changing the origin requires a new sign-in.

Session data includes refresh credentials and is stored without application-level encryption.
Restrict access to Redis session records. Keep their contents out of logs and browser responses.

The Node library renews access tokens before forwarding protected requests. For renewable SSO
sessions, the existing session expiry endpoint returns null for the expiry and warning threshold,
so the browser shows no countdown. Stub sessions keep their existing expiry behaviour.

The browser checks authentication before loading permissions. A sign-in response marked with
`X-Opal-Session: sign-in` (401) redirects the user to Microsoft when SSO is enabled. A full
sign-in can discard unsaved edits. A temporary outage marked with `X-Opal-Session: unavailable`
(503) keeps the current page and shows an error. If the first page has yet to load, the service
error page opens instead. The application never automatically replays a failed save.
The Variant Banking upload client reports temporary failures in the file list.

Users with an access-token-only session must sign in again after deployment.
Drain or invalidate renewable sessions before reverting to a server without renewal support.

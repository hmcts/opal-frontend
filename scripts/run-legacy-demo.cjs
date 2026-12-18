const path = require('node:path');
const { addCucumberPreprocessorPlugin } = require('@badeball/cypress-cucumber-preprocessor');
const { runOpalSuite } = require('@hmcts/opal-frontend-common-cypress');

const weightsFile = 'cypress/parallel/weights/r1ab-legacy-demo-parallel-weights.json';

async function selectLegacyDemoSpecs(cwd, env) {
  const tags = env.CYPRESS_TAGS ?? env.CYPRESS_tags ?? env.TAGS;
  if (!tags?.trim()) throw new Error('The parallel Legacy Demo requires the R1A/R1B tag selection.');

  const config = {
    projectRoot: cwd,
    specPattern: env.TEST_SPECS?.trim() || 'cypress/e2e/functional/opal/**/*.feature',
    excludeSpecPattern: ['cypress/e2e/DiscoPlus_accountEnquiry/**/*', 'cypress/e2e/Old_functional_E2E_Tests/**/*'],
    testingType: 'e2e',
    reporter: 'junit',
    env: {
      TAGS: env.EXCLUDE_EXTENDED_TESTS === 'true' ? `(${tags}) and not @extendedTest` : tags,
      filterSpecs: true,
    },
  };
  // Use the same Gherkin tag filter as Cypress before scheduling so strict mode can require every selected spec.
  await addCucumberPreprocessorPlugin(() => {}, config);
  return config.specPattern.map((spec) => path.relative(cwd, spec)).sort();
}

async function runLegacyDemo(args, cwd, env, runSuite = runOpalSuite) {
  if (args.some((arg) => !['functional', '--serial', '--legacy-demo-parallel', '--dry-run'].includes(arg))) {
    throw new Error('The parallel Legacy Demo only accepts --dry-run.');
  }

  const specs = await selectLegacyDemoSpecs(cwd, env);
  if (!specs.length) throw new Error('No feature files matched the R1A/R1B Legacy Demo selection.');

  // The demo runs OPAL feature files and reports against the demo environment's legacy app mode.
  const suiteArgs = ['functional', '--parallel', '--mode=opal'];
  if (args.includes('--dry-run')) suiteArgs.push('--dry-run');
  return runSuite(suiteArgs, cwd, { ...env, OPAL_LEGACY_DEMO_PARALLEL: 'true' }, { specs, weightsFile });
}

module.exports = { runLegacyDemo, selectLegacyDemoSpecs };

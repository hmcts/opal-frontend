const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const { runLegacyDemo, selectLegacyDemoSpecs } = require('./run-legacy-demo.cjs');

const demoArgs = ['functional', '--serial', '--legacy-demo-parallel'];
const demoWeights = 'cypress/parallel/weights/r1ab-legacy-demo-parallel-weights.json';

function fixture(t) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'opal-legacy-demo-test-'));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  function write(file, content) {
    const target = path.join(cwd, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content);
    return file;
  }
  const selected = write(
    'cypress/e2e/functional/opal/selected.feature',
    `
Feature: Mixed demo coverage
  Scenario Outline: A tagged example
    Given a fixture named <name>
    @R1BDrop3
    Examples:
      | name |
      | demo |
    @R1BDrop3 @skip
    Examples:
      | name    |
      | ignored |
`,
  );
  const extended = write(
    'cypress/e2e/functional/opal/extended.feature',
    `
@R1BDrop3 @extendedTest
Feature: Extended demo coverage
  Scenario: Extended example
    Given a fixture named extended
`,
  );
  write(
    'cypress/e2e/functional/opal/excluded.feature',
    `
@R1BDrop3 @skip
Feature: Excluded demo coverage
  Scenario: Ignored
    Given a fixture named ignored
`,
  );
  return { cwd, specs: [extended, selected] };
}

test('Legacy Demo scheduling uses the Cucumber tag selection, including tags on individual examples', async (t) => {
  const { cwd, specs } = fixture(t);
  const env = { TAGS: '@R1BDrop3 and not @skip' };
  assert.deepEqual(await selectLegacyDemoSpecs(cwd, env), specs);
  assert.deepEqual(await selectLegacyDemoSpecs(cwd, { ...env, EXCLUDE_EXTENDED_TESTS: 'true' }), [specs[1]]);
  await assert.rejects(runLegacyDemo(demoArgs, cwd, { TAGS: '@unknown' }), /No feature files matched/);
});

test('Legacy Demo passes its selected features, settings, and dedicated weights file to the shared runner', async (t) => {
  const { cwd, specs } = fixture(t);
  const env = { TAGS: '@R1BDrop3 and not @skip', DEFAULT_APP_MODE: 'legacy', LEGACY_ENABLED: 'true' };
  const runSuite = t.mock.fn(() => 7);

  assert.equal(await runLegacyDemo(demoArgs, cwd, env, runSuite), 7);
  assert.deepEqual(runSuite.mock.calls[0].arguments, [
    ['functional', '--parallel', '--mode=opal'],
    cwd,
    { ...env, OPAL_LEGACY_DEMO_PARALLEL: 'true' },
    { specs, weightsFile: demoWeights },
  ]);

  await runLegacyDemo([...demoArgs, '--dry-run'], cwd, env, runSuite);
  assert.ok(runSuite.mock.calls[1].arguments[0].includes('--dry-run'));
});

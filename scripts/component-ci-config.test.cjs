const assert = require('node:assert/strict');
const fs = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const Mocha = require('mocha');
const { parseStringPromise } = require('xml2js');
const component = require('../cypress.config.ts').default.component;

function setupWorker(t, worker, runDir) {
  for (const [key, value] of Object.entries({ CYPRESS_THREAD: worker, OPAL_COMPONENT_RUN_DIR: runDir })) {
    const original = process.env[key];
    t.after(() => {
      if (original === undefined) delete process.env[key];
      else process.env[key] = original;
    });
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  const handlers = {};
  const config = component.setupNodeEvents((event, handler) => (handlers[event] = handler), {
    testingType: 'component',
    projectRoot: process.cwd(),
    isTextTerminal: true,
    trashAssetsBeforeRuns: true,
    screenshotsFolder: 'functional-output/component/edge/screenshots',
    reporterOptions: structuredClone(component.reporterOptions),
    env: {},
  });
  return { handlers, config };
}

function runDirectory(t) {
  const dir = fs.mkdtempSync(path.join(tmpdir(), 'opal-component-ci-'));
  const cwd = process.cwd();
  process.chdir(dir);
  t.after(() => {
    process.chdir(cwd);
    fs.rmSync(dir, { recursive: true, force: true });
  });
  const workers = path.join(dir, 'workers');
  fs.mkdirSync(workers);
  fs.mkdirSync(path.join(dir, 'runner-results'));
  return workers;
}

for (const [description, worker, runDir] of [
  ['direct parallel', '1', undefined],
  ['serial', undefined, 'unused'],
  ['invalid worker', '1/2', 'unused'],
]) {
  test(`${description} component runs retain their cleanup and reporting hooks`, (t) => {
    const { config, handlers } = setupWorker(t, worker, runDir);
    assert.equal(config.trashAssetsBeforeRuns, true);
    assert.deepEqual(config.reporterOptions, component.reporterOptions);
    assert.equal(typeof handlers['before:run'], 'function');
    assert.equal(typeof handlers['after:run'], 'function');
  });
}

test('benchmark workers retain identical empty JUnit reports by full spec path', (t) => {
  const dir = runDirectory(t);
  const workers = ['1', '2'].map((id) => setupWorker(t, id, dir));
  const stagingFiles = workers.map(({ config }) => config.reporterOptions.mochaJunitReporterReporterOptions.mochaFile);
  assert.notEqual(stagingFiles[0], stagingFiles[1]);
  const junitDir = path.dirname(stagingFiles[0]);
  fs.mkdirSync(junitDir, { recursive: true });
  const emptyReport = '<testsuites tests="0" />';
  function finishSpec(workerIndex, folder) {
    fs.writeFileSync(stagingFiles[workerIndex], emptyReport);
    workers[workerIndex].handlers['after:spec']({ relative: `cypress/component/${folder}/Empty.cy.ts` });
    assert.equal(fs.existsSync(stagingFiles[workerIndex]), false);
  }
  finishSpec(0, 'finance');
  finishSpec(0, 'enquiry');
  finishSpec(1, 'account');
  const reports = fs.readdirSync(junitDir).sort();
  assert.equal(reports.length, 3);
  for (const report of reports) {
    assert.match(report, /^component-test-output-.*\.xml$/);
    assert.equal(fs.readFileSync(path.join(junitDir, report), 'utf8'), emptyReport);
  }
  finishSpec(1, 'finance');
  assert.deepEqual(fs.readdirSync(junitDir).sort(), reports);
});

test('benchmark JUnit contains a testcase for each passing and pending test', async (t) => {
  const { config, handlers } = setupWorker(t, '1', runDirectory(t));
  const options = config.reporterOptions.mochaJunitReporterReporterOptions;
  const mocha = new Mocha({ reporter: require('mocha-junit-reporter'), reporterOptions: options });
  const suite = Mocha.Suite.create(mocha.suite, 'Component example');
  suite.file = 'cypress/component/Example.cy.ts';
  suite.addTest(new Mocha.Test('passes', () => {}));
  suite.addTest(new Mocha.Test('pending'));
  assert.equal(await new Promise((resolve) => mocha.run(resolve)), 0);
  handlers['after:spec']({ relative: suite.file });

  const junitDir = path.dirname(options.mochaFile);
  const reports = fs.readdirSync(junitDir);
  assert.equal(reports.length, 1);
  const { testsuites } = await parseStringPromise(fs.readFileSync(path.join(junitDir, reports[0]), 'utf8'));
  assert.equal(testsuites.$.tests, '2');
  assert.equal(testsuites.$.skipped, '1');
  const cases = testsuites.testsuite.flatMap((entry) => entry.testcase ?? []);
  assert.equal(cases.length, 2);
  assert.deepEqual(
    cases.filter((entry) => entry.skipped).map((entry) => entry.$.name),
    ['Component example pending'],
  );
});

test('a CI worker preserves shared evidence and publishes every completed spec, including empty specs', (t) => {
  const dir = runDirectory(t);
  const { config, handlers } = setupWorker(t, '2', dir);
  assert.equal(config.trashAssetsBeforeRuns, false);
  assert.equal(config.screenshotsFolder, 'functional-output/component/edge/screenshots');
  assert.equal(handlers['before:run'], undefined);

  const specs = ['cypress/component/finance/Review.cy.ts', 'cypress/component/enquiry/Review.cy.ts'];
  const results = {
    totalFailed: 0,
    runs: specs.map((relative, tests) => ({
      spec: { relative },
      error: null,
      stats: {
        tests,
        passes: tests,
        pending: 0,
        failures: 0,
        startedAt: '2026-01-01T00:00:00.000Z',
        endedAt: '2026-01-01T00:00:00.023Z',
        duration: tests ? 157 : undefined,
      },
    })),
  };
  handlers['after:run'](results);
  const target = path.join(dir, 'worker-2.json');
  const first = fs.readFileSync(target, 'utf8');
  assert.deepEqual(JSON.parse(first), {
    worker: '2',
    failed: false,
    specs: [
      { path: specs[0], tests: 0 },
      { path: specs[1], tests: 1 },
    ],
  });
  const timings = fs
    .readdirSync('runner-results')
    .map((name) => JSON.parse(fs.readFileSync(path.join('runner-results', name))));
  assert.deepEqual(timings.map(({ file, duration, passes }) => [file, duration, passes]).sort(), [
    [specs[1], 157, 1],
    [specs[0], 23, 0],
  ]);
  assert.deepEqual(fs.readdirSync(dir), ['worker-2.json']);
  assert.throws(() => handlers['after:run'](results), { code: 'EEXIST' });
  assert.equal(fs.readFileSync(target, 'utf8'), first);
  assert.equal(fs.readdirSync(dir).length, 2);
});

for (const [description, results] of [
  [
    'test failure',
    {
      totalFailed: 1,
      runs: [
        { spec: { relative: 'failed.cy.ts' }, stats: { tests: 1, passes: 0, failures: 1, pending: 0, duration: 7 } },
      ],
    },
  ],
  [
    'spec execution error',
    { totalFailed: 0, runs: [{ spec: { relative: 'broken.cy.ts' }, error: 'browser stopped' }] },
  ],
  ['Cypress startup failure', { status: 'failed', failures: 1, message: 'startup failed' }],
]) {
  test(`a CI worker records a ${description}`, (t) => {
    const dir = runDirectory(t);
    const { handlers } = setupWorker(t, '1', dir);
    handlers['after:run'](results);
    const entry = JSON.parse(fs.readFileSync(path.join(dir, 'worker-1.json'), 'utf8'));
    assert.equal(entry.failed, true);
    const timings = fs
      .readdirSync('runner-results')
      .map((file) => JSON.parse(fs.readFileSync(path.join('runner-results', file))));
    assert.deepEqual(
      timings.map((row) => row.failures),
      description === 'test failure' ? [1] : [],
    );
  });
}

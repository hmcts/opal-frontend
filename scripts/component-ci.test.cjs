const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { runComponentCi, runComponentLeaf } = require('./run-component-ci.cjs');

const specs = ['cypress/component/a/Same.cy.ts', 'cypress/component/b/Same.cy.ts', 'cypress/component/Empty.cy.ts'];

const completedSpecs = specs.map((spec, index) => ({ path: spec, tests: index < 2 ? 1 : 0 }));
const weightsFile = 'cypress/parallel/weights/component-parallel-weights.json';
const validWeights = {
  [specs[0]]: { time: 40, weight: 12 },
  [specs[1]]: { time: 60, weight: 18 },
  [specs[2]]: { time: 0, weight: 0 },
};

function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value));
}

function fixture(t) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'opal-ci-test-'));
  t.after(() => fs.rmSync(cwd, { force: true, recursive: true }));
  for (const spec of specs) writeJson(path.join(cwd, spec), '');
  return cwd;
}

function finishedRun(directory, cwd) {
  writeJson(path.join(cwd, weightsFile), validWeights);
  specs.forEach((spec, index) => {
    const worker = String(index + 1);
    writeJson(path.join(cwd, 'runner-results', `worker-${worker}-0.json`), {
      file: spec,
      duration: validWeights[spec].time,
    });
    writeJson(path.join(directory, `worker-${worker}.json`), { worker, failed: false, specs: [completedSpecs[index]] });
    writeJson(path.join(directory, `exit-${worker}.json`), 0);
    const reportDir = path.join(cwd, 'functional-output/component/edge');
    const count = index < 2 ? 1 : 0;
    const junit = path.join(reportDir, 'junit', `component-test-output-${worker}.xml`);
    fs.mkdirSync(path.dirname(junit), { recursive: true });
    const testSuite = count ? `<testsuite file="${spec}"><testcase name="matches"/></testsuite>` : '';
    fs.writeFileSync(junit, `<testsuites tests="${count}">${testSuite}</testsuites>`);
    writeJson(path.join(reportDir, 'json/.jsons', `mochawesome_${worker}.json`), {
      stats: { tests: count },
      results: [count ? { file: spec, suites: [], tests: [{ fullTitle: 'matches' }] } : false],
    });
    fs.mkdirSync(path.join(reportDir, 'html'), { recursive: true });
    fs.writeFileSync(path.join(reportDir, 'html/component-report.html'), '<html>Component report</html>');
    if (index < 2) {
      writeJson(path.join(cwd, 'functional-output/zephyr/temp', worker, 'cypress-report-Same.json'), {
        meta: { reporter: 'zephyr-json' },
        stats: { tests: 1 },
        tests: [{ file: spec, fullTitle: 'matches', status: 'passed', tags: ['@PO-1'] }],
      });
    }
  });
}

function mergedReports(cwd) {
  return fs.globSync('functional-output/zephyr/cypress-report-*.json', { cwd });
}

test('runs the full parallel suite, accepts an empty spec and merges both workers’ identically named tests', (t) => {
  const cwd = fixture(t);
  const summaries = t.mock.method(console, 'info', () => {});
  let directory;
  const result = runComponentCi((args, project, env) => {
    assert.deepEqual(args, ['component', '--parallel']);
    assert.equal(project, cwd);
    directory = env.OPAL_COMPONENT_RUN_DIR;
    assert.ok(path.isAbsolute(directory));
    finishedRun(directory, cwd);
    return 0;
  }, cwd);
  assert.equal(result, 0);
  assert.deepEqual(
    summaries.mock.calls.map((call) => call.arguments[0]),
    ['Verified 3 component specs across 3 workers.'],
  );
  const reports = mergedReports(cwd);
  assert.equal(reports.length, 1);
  const report = JSON.parse(fs.readFileSync(path.join(cwd, reports[0])));
  assert.deepEqual(report.tests.map((row) => row.file).sort(), specs.slice(0, 2));
  assert.equal(fs.existsSync(directory), false);
});

const invalidWeights = {
  'a stale duration from a prior run': { ...validWeights, [specs[0]]: { time: 41, weight: 12 } },
  'an empty weights file': {},
  'a missing empty spec': { [specs[0]]: validWeights[specs[0]], [specs[1]]: validWeights[specs[1]] },
  'an additional spec': { ...validWeights, 'other.cy.ts': { time: 10, weight: 1 } },
  'a renamed spec': {
    [specs[0]]: validWeights[specs[0]],
    [specs[1]]: validWeights[specs[1]],
    'Empty.cy.ts': validWeights[specs[2]],
  },
  'a negative time': { ...validWeights, [specs[0]]: { time: -1, weight: 1 } },
  'an invalid time': { ...validWeights, [specs[0]]: { time: null, weight: 1 } },
  'a negative weight': { ...validWeights, [specs[0]]: { time: 10, weight: -1 } },
  'a nonnumeric weight': { ...validWeights, [specs[0]]: { time: 10, weight: '1' } },
  'no positive weight for a timed suite': Object.fromEntries(
    specs.map((spec) => [spec, { ...validWeights[spec], weight: 0 }]),
  ),
};
for (const [reason, weights] of Object.entries(invalidWeights)) {
  test(`rejects component scheduling weights with ${reason} after a successful run`, (t) => {
    const cwd = fixture(t);
    const result = runComponentCi((_args, _cwd, env) => {
      finishedRun(env.OPAL_COMPONENT_RUN_DIR, cwd);
      writeJson(path.join(cwd, weightsFile), weights);
      return 0;
    }, cwd);
    assert.notEqual(result, 0);
  });
}

for (const [name, change] of Object.entries({
  missing: (dir) => fs.unlinkSync(path.join(dir, 'worker-3-0.json')),
  duplicate: (dir) =>
    writeJson(path.join(dir, 'worker-1-1.json'), { file: specs[0], duration: validWeights[specs[0]].time }),
  unexpected: (dir) => writeJson(path.join(dir, 'worker-1-1.json'), { file: 'unknown.cy.ts', duration: 0 }),
})) {
  test(`rejects ${name} native timing records before accepting the weights`, (t) => {
    const cwd = fixture(t);
    const result = runComponentCi((_args, _cwd, env) => {
      finishedRun(env.OPAL_COMPONENT_RUN_DIR, cwd);
      change(path.join(cwd, 'runner-results'));
      return 0;
    }, cwd);
    assert.notEqual(result, 0);
  });
}

const badRuns = {
  'missing empty spec': (d) => writeJson(path.join(d, 'worker-3.json'), { worker: '3', failed: false, specs: [] }),
  'duplicate spec': (d) =>
    writeJson(path.join(d, 'worker-3.json'), {
      worker: '3',
      failed: false,
      specs: [completedSpecs[0], completedSpecs[2]],
    }),
  'unexpected spec': (d) =>
    writeJson(path.join(d, 'worker-3.json'), {
      worker: '3',
      failed: false,
      specs: [completedSpecs[2], { path: 'other.cy.ts', tests: 0 }],
    }),
  'failed Cypress run': (d) =>
    writeJson(path.join(d, 'worker-3.json'), { worker: '3', failed: true, specs: [completedSpecs[2]] }),
  'lost Cypress process': (d) => fs.unlinkSync(path.join(d, 'worker-2.json')),
  'missing leaf exit': (d) => fs.unlinkSync(path.join(d, 'exit-2.json')),
  'duplicate worker marker': (d) => writeJson(path.join(d, 'duplicate-2.json'), {}),
  'unexpected worker ID': (d) =>
    writeJson(path.join(d, 'worker-3.json'), { worker: '2', failed: false, specs: [completedSpecs[2]] }),
  'missing worker even though all specs were recorded': (d) => {
    fs.unlinkSync(path.join(d, 'exit-3.json'));
    fs.unlinkSync(path.join(d, 'worker-3.json'));
    writeJson(path.join(d, 'worker-2.json'), { worker: '2', failed: false, specs: completedSpecs.slice(1) });
  },
};
for (const [name, damage] of Object.entries(badRuns)) {
  test(`rejects a false green result with ${name} and still merges the reports`, (t) => {
    const cwd = fixture(t);
    const code = runComponentCi((_args, _cwd, env) => {
      finishedRun(env.OPAL_COMPONENT_RUN_DIR, cwd);
      damage(env.OPAL_COMPONENT_RUN_DIR);
      return 0;
    }, cwd);
    assert.notEqual(code, 0);
    assert.equal(mergedReports(cwd).length, 1);
  });
}

test('preserves a failed suite or leaf status and merges partial evidence', (t) => {
  for (const [suite, leaf, expected] of [
    [8, 7, 8],
    [0, 7, 7],
  ]) {
    const cwd = fixture(t);
    const code = runComponentCi((_args, _cwd, env) => {
      finishedRun(env.OPAL_COMPONENT_RUN_DIR, cwd);
      writeJson(path.join(env.OPAL_COMPONENT_RUN_DIR, 'exit-1.json'), leaf);
      return suite;
    }, cwd);
    assert.equal(code, expected);
    assert.equal(mergedReports(cwd).length, 1);
  }
});

test('merges partial reports after a thrown suite failure', (t) => {
  const cwd = fixture(t);
  const code = runComponentCi((_args, _cwd, env) => {
    finishedRun(env.OPAL_COMPONENT_RUN_DIR, cwd);
    throw new Error('runner terminated');
  }, cwd);
  assert.notEqual(code, 0);
  assert.equal(mergedReports(cwd).length, 1);
});

test('fails when the Zephyr library silently skips missing or invalid report inputs', (t) => {
  for (const damaged of ['missing', 'invalid']) {
    const cwd = fixture(t);
    const result = runComponentCi((_args, _cwd, env) => {
      finishedRun(env.OPAL_COMPONENT_RUN_DIR, cwd);
      const temp = path.join(cwd, 'functional-output/zephyr/temp');
      if (damaged === 'missing') fs.rmSync(temp, { recursive: true });
      else writeJson(path.join(temp, '1/cypress-report-Same.json'), {});
      return 0;
    }, cwd);
    assert.notEqual(result, 0);
  }
});

test('the leaf forwards normal CLI arguments unchanged and records its actual exit only in CI', (t) => {
  const directory = fixture(t);
  const forwarded = ['--spec', specs[0], '--reporter-options', 'configFile=parallel.json', '--config', 'retries=1'];
  const leaf = (args) => {
    assert.deepEqual(args, ['component', '--serial', '--no-reports', '--no-reset', ...forwarded]);
    return 7;
  };
  assert.equal(runComponentLeaf(forwarded, leaf, {}), 7);
  assert.equal(fs.existsSync(path.join(directory, 'exit-1.json')), false);
  assert.equal(
    runComponentLeaf(forwarded, undefined, { OPAL_COMPONENT_RUN_DIR: directory, CYPRESS_THREAD: '1' }, (args) => {
      assert.deepEqual(args, forwarded);
      return 7;
    }),
    7,
  );
  assert.equal(JSON.parse(fs.readFileSync(path.join(directory, 'exit-1.json'))), 7);
});

test('prevents a duplicate leaf from overwriting successful completion evidence', (t) => {
  const directory = fixture(t);
  const env = { OPAL_COMPONENT_RUN_DIR: directory, CYPRESS_THREAD: '2' };
  assert.equal(
    runComponentLeaf([], undefined, env, () => 0),
    0,
  );
  assert.throws(() => runComponentLeaf([], undefined, env, () => 7), { code: 'EEXIST' });
  assert.equal(JSON.parse(fs.readFileSync(path.join(directory, 'exit-2.json'))), 0);
  assert.ok(fs.existsSync(path.join(directory, 'exit-2.json.duplicate')));
});

test('keeps the suite failure code even when the merge has no inputs', (t) => {
  assert.equal(
    runComponentCi(() => 9, fixture(t)),
    9,
  );
});

for (const missing of [
  'zephyr/temp/1/cypress-report-Same.json',
  'component/edge/junit/component-test-output-2.xml',
  'component/edge/junit/component-test-output-3.xml',
  'component/edge/json/.jsons/mochawesome_2.json',
  'component/edge/json/.jsons/mochawesome_3.json',
  'component/edge/html/component-report.html',
]) {
  test(`rejects lost evidence at ${missing}`, (t) => {
    const cwd = fixture(t);
    const result = runComponentCi((_args, _cwd, env) => {
      finishedRun(env.OPAL_COMPONENT_RUN_DIR, cwd);
      fs.unlinkSync(path.join(cwd, 'functional-output', missing));
      return 0;
    }, cwd);
    assert.notEqual(result, 0);
  });
}

test('a cleanup failure warns without replacing the suite status', (t) => {
  const cwd = fixture(t);
  let directory;
  const original = fs.rmSync;
  t.mock.method(fs, 'rmSync', (target, options) => {
    if (target === directory) throw new Error('cleanup failed');
    return original(target, options);
  });
  t.after(() => {
    if (directory) original(directory, { recursive: true, force: true });
  });
  const warnings = t.mock.method(console, 'warn', () => {});
  const result = runComponentCi((_args, _cwd, env) => {
    directory = env.OPAL_COMPONENT_RUN_DIR;
    finishedRun(directory, cwd);
    return 7;
  }, cwd);
  assert.equal(result, 7);
  assert.equal(warnings.mock.callCount(), 1);
});

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { runOpalSuite } = require('@hmcts/opal-frontend-common-cypress');

// The shared component runner assigns up to three workers, numbered from one.
const componentWorkers = 3;
const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));

function runComponentLeaf(args, runSuite = runOpalSuite, env = process.env, runCypress) {
  if (!env.OPAL_COMPONENT_RUN_DIR)
    return runSuite(['component', '--serial', '--no-reports', '--no-reset', ...args], process.cwd(), env);
  const execute = runCypress || require('./component-cypress-process.cjs').runComponentCypressProcess;
  const code = execute(args, process.cwd(), env);
  const worker = env.CYPRESS_THREAD;
  if (!/^[1-9]\d*$/.test(worker)) throw new Error('Missing component worker ID');
  const receipt = path.join(env.OPAL_COMPONENT_RUN_DIR, `exit-${worker}.json`);
  try {
    fs.writeFileSync(receipt, JSON.stringify(code), { flag: 'wx' });
  } catch (error) {
    if (error.code === 'EEXIST') fs.writeFileSync(`${receipt}.duplicate`, '');
    throw error;
  }
  return code;
}

function checkWorkers(directory, remaining, testCounts) {
  const specCount = remaining.size;
  const workers = Math.min(componentWorkers, specCount);
  const entries = fs.readdirSync(directory);
  if (workers === 0 || entries.length !== 2 * workers) {
    throw new Error(
      `Expected two completion records from each of ${workers} component workers, found ${entries.join(', ')}`,
    );
  }
  let failed = 0;
  for (let id = 1; id <= workers; id++) {
    const manifest = readJson(path.join(directory, `worker-${id}.json`));
    const code = readJson(path.join(directory, `exit-${id}.json`));
    if (manifest.worker !== String(id) || typeof manifest.failed !== 'boolean' || !Array.isArray(manifest.specs)) {
      throw new Error(`Invalid Cypress result for component worker ${id}`);
    }
    if (!Number.isInteger(code) || code < 0 || code > 255)
      throw new Error(`Invalid exit code for component worker ${id}`);
    if (code || manifest.failed) {
      console.error(`Component worker ${id} failed (Cypress failure: ${manifest.failed}, leaf exit: ${code})`);
      failed ||= code || 1;
    }
    for (const { path: spec, tests } of manifest.specs) {
      if (!Number.isInteger(tests) || tests < 0) throw new Error(`Invalid test count for ${spec}`);
      testCounts.set(spec, tests);
      if (!remaining.delete(spec)) throw new Error(`Unexpected or duplicate component spec: ${spec}`);
    }
  }
  if (remaining.size) throw new Error(`Missing component specs: ${[...remaining].join(', ')}`);
  if (!failed) console.info(`Verified ${specCount} component specs across ${workers} workers.`);
  return failed;
}

// Empty JUnit and Mochawesome reports have no path. Their count must match the verified empty specs.
function checkCounts(reporter, expected, records) {
  const remaining = new Map(expected);
  let anonymous = 0;
  for (const [file, count] of records) {
    if (!file && count === 0) {
      anonymous++;
    } else if (!remaining.has(file) || remaining.get(file) !== count) {
      throw new Error(`${reporter}: unexpected spec or test count for ${file} (${count})`);
    } else {
      remaining.delete(file);
    }
  }
  if (remaining.size !== anonymous || [...remaining.values()].some((count) => count !== 0)) {
    throw new Error(`${reporter}: missing component results for ${[...remaining.keys()].join(', ')}`);
  }
}

function junitCounts(file) {
  let record;
  // xml2js supports synchronous callbacks; the suite and parent use synchronous exit codes.
  require('xml2js').parseString(fs.readFileSync(file), { async: false }, (error, document) => {
    if (error) throw error;
    const { $, testsuite = [] } = document.testsuites;
    const cases = testsuite.reduce((sum, suite) => sum + (suite.testcase?.length || 0), 0);
    if (Number($.tests) !== cases) throw new Error(`Incorrect JUnit testcase count in ${file}`);
    record = [testsuite.find((suite) => suite.$?.file)?.$.file, cases];
  });
  return record;
}

function mochaCounts(file) {
  const { stats, results } = readJson(file);
  const [root] = results;
  if (results.length !== 1) throw new Error(`Invalid Mochawesome suite in ${file}`);
  const countTests = (suite) => suite.tests.length + suite.suites.reduce((sum, child) => sum + countTests(child), 0);
  const cases = root === false ? 0 : countTests(root);
  if (stats.tests !== cases) throw new Error(`Incorrect Mochawesome test count in ${file}`);
  return [root && (root.file || root.fullFile), cases];
}

function checkComponentReports(cwd, expected) {
  const component = path.join(cwd, 'functional-output/component');
  const junitDirs = fs.globSync('*/junit', { cwd: component });
  if (junitDirs.length !== 1) throw new Error('Expected one component JUnit directory');
  const browserDir = path.dirname(path.join(component, junitDirs[0]));
  const reports = (glob) => fs.globSync(glob, { cwd: browserDir }).map((file) => path.join(browserDir, file));
  checkCounts('JUnit', expected, reports('junit/component-test-output-*.xml').map(junitCounts));
  // The shared HTML builder prefers .jsons, then falls back to the report directory itself.
  let inputs = reports('json/.jsons/*.json');
  if (!inputs.length) inputs = reports('json/*.json');
  checkCounts('Mochawesome', expected, inputs.map(mochaCounts));
  if (!fs.statSync(path.join(browserDir, 'html/component-report.html')).size)
    throw new Error('Empty component HTML report');
}

function mergeReports(cwd, expected) {
  // Zephyr's published ESM entry contains extensionless imports.
  const { mergeZephyrReports } = require('tsx/cjs/api').require('@hmcts/zephyr-automation-nodejs/cypress', __filename);
  const rootDir = path.join(cwd, 'functional-output');
  mergeZephyrReports({ rootDir, dedupe: true, allowMergeOnAllThreads: true });
  // The library warns and returns when inputs are missing, and skips malformed shards.
  const dir = path.join(rootDir, 'zephyr');
  const merged = fs.globSync('cypress-report-*.json', { cwd: dir });
  if (merged.length !== 1) throw new Error('Expected one merged component Zephyr report');
  const shards = fs.globSync('temp/**/cypress-report-*.json', { cwd: dir });
  if (!shards.length) throw new Error('No component Zephyr reports to merge');
  const nonempty = [...expected].filter(([, tests]) => tests > 0);
  for (const files of [shards, merged]) {
    const counts = new Map();
    for (const file of files) {
      const report = readJson(path.join(dir, file));
      if (
        report?.meta?.reporter !== 'zephyr-json' ||
        !Array.isArray(report.tests) ||
        report.stats?.tests !== report.tests.length
      ) {
        throw new Error(`Invalid component Zephyr report: ${file}`);
      }
      for (const test of report.tests) counts.set(test.file, (counts.get(test.file) || 0) + 1);
    }
    checkCounts('Zephyr', nonempty, counts);
  }
}

function checkComponentWeights(cwd, specs) {
  const weights = readJson(path.join(cwd, 'cypress/parallel/weights/component-parallel-weights.json'));
  if (Object.keys(weights ?? {}).length !== specs.length || !specs.every((spec) => Object.hasOwn(weights, spec))) {
    throw new Error('Component scheduling weights do not cover exactly the selected specs');
  }
  let hasDuration = false;
  let hasWeight = false;
  for (const spec of specs) {
    const { time, weight } = weights[spec] ?? {};
    if (!Number.isFinite(time) || time < 0 || !Number.isFinite(weight) || weight < 0) {
      throw new Error(`Invalid component scheduling time or weight for ${spec}`);
    }
    hasDuration ||= time > 0;
    hasWeight ||= weight > 0;
  }
  if (hasDuration && !hasWeight) throw new Error('Timed component suite has no positive scheduling weights');
  // The scheduler can report success when writing the new weights failed and the old file survived.
  const remaining = new Set(specs);
  const results = path.join(cwd, 'runner-results');
  for (const record of fs.globSync('worker-*-*.json', { cwd: results })) {
    const { file, duration } = readJson(path.join(results, record));
    if (!remaining.delete(file) || weights[file].time !== duration) {
      throw new Error(`Component scheduling weights do not match this run's timing for ${file}`);
    }
  }
  if (remaining.size) throw new Error(`Missing native component timings for ${[...remaining].join(', ')}`);
}

function runComponentCi(runSuite = runOpalSuite, cwd = process.cwd()) {
  const specs = fs.globSync('cypress/component/**/*.cy.ts', { cwd }).map((spec) => spec.split(path.sep).join('/'));
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'opal-component-run-'));
  const testCounts = new Map();
  let code = 0;
  try {
    try {
      code = runSuite(['component', '--parallel'], cwd, { ...process.env, OPAL_COMPONENT_RUN_DIR: directory });
      const workersCode = checkWorkers(directory, new Set(specs), testCounts);
      code ||= workersCode;
    } catch (error) {
      console.error(error.message);
      code ||= 1;
    }
    try {
      mergeReports(cwd, testCounts);
      checkComponentReports(cwd, testCounts);
      if (!code) checkComponentWeights(cwd, specs);
    } catch (error) {
      console.error(error.message);
      code ||= 1;
    }
  } finally {
    try {
      fs.rmSync(directory, { recursive: true, force: true });
    } catch (error) {
      console.warn(`Could not clean up component worker records: ${error.message}`);
    }
  }
  return code;
}

if (require.main === module) {
  const args = process.argv.slice(2);
  try {
    if (args[0] === '--leaf') process.exitCode = runComponentLeaf(args.slice(1));
    else if (args.length === 0) process.exitCode = runComponentCi();
    else throw new Error('The component CI runner runs the full suite and takes no options');
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

module.exports = { runComponentCi, runComponentLeaf };

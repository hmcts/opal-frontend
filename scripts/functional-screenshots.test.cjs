const assert = require('node:assert/strict');
const fs = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const config = require('../cypress.config.ts').default;

test('parallel runs prune stale serial and unused worker screenshots without removing current evidence', async (t) => {
  const temp = fs.mkdtempSync(path.join(tmpdir(), 'opal-screenshot-test-'));
  t.after(() => fs.rmSync(temp, { recursive: true, force: true }));
  const cwd = process.cwd();
  process.chdir(temp);
  t.after(() => process.chdir(cwd));
  const screenshots = path.join(temp, 'functional-output', 'screenshots', 'edge');
  const markers = fs.mkdtempSync(path.join(temp, 'workers-'));
  const external = path.join(temp, 'external');
  const workerEnv = ['TEST_STAGE', 'CYPRESS_THREAD', 'OPAL_FUNCTIONAL_SCREENSHOT_WORKERS'];
  const original = workerEnv.map((key) => process.env[key]);
  t.after(() => {
    workerEnv.forEach((key, index) => {
      if (original[index] === undefined) delete process.env[key];
      else process.env[key] = original[index];
    });
  });
  process.env.TEST_STAGE = 'functional';
  process.env.OPAL_FUNCTIONAL_SCREENSHOT_WORKERS = markers;

  async function worker(id, folder, trashAssetsBeforeRuns = true) {
    if (id) process.env.CYPRESS_THREAD = id;
    else delete process.env.CYPRESS_THREAD;
    const setup = await config.e2e.setupNodeEvents(() => {}, {
      projectRoot: temp,
      reporter: config.reporter,
      screenshotsFolder: folder,
      trashAssetsBeforeRuns,
      isTextTerminal: true,
      testingType: 'e2e',
      env: {},
    });
    return setup.screenshotsFolder;
  }

  assert.equal(await worker('1', false), false);
  assert.equal(await worker(null, screenshots), screenshots);
  assert.equal(await worker('3', screenshots, false), path.join(screenshots, 'worker-3'));
  assert.equal(await worker('4', path.join(temp, 'custom')), path.join(temp, 'custom', 'worker-4'));
  assert.deepEqual(fs.readdirSync(markers), []);

  function image(relative) {
    const file = path.join(screenshots, relative);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, 'fixture');
    return file;
  }

  const stale = [
    'finance/old.feature/serial.png',
    'worker-3/spec.feature/old.png',
    'worker-4/spec.feature/old.png',
  ].map(image);
  const retained = ['worker-1/spec.feature/current.png', 'worker-2/spec.feature/current.png', 'notes.txt'].map(image);
  fs.mkdirSync(external);
  fs.writeFileSync(path.join(external, 'external.png'), 'fixture');
  fs.symlinkSync(external, path.join(screenshots, 'linked'), 'dir');
  fs.symlinkSync(path.join(external, 'external.png'), path.join(screenshots, 'linked.png'));
  assert.equal(await worker('1', screenshots), path.join(screenshots, 'worker-1'));
  assert.equal(await worker('2', screenshots), path.join(screenshots, 'worker-2'));

  // Include an unused folder written by a separate invocation after this one started.
  const start = Date.now() + 1000;
  const overlapping = image('worker-4/spec.feature/overlapping.png');
  fs.utimesSync(overlapping, new Date(start + 1000), new Date(start + 1000));
  require('./run-functional-suite.cjs').removeStaleScreenshots(markers, start);
  for (const file of stale) assert.equal(fs.existsSync(file), false);
  for (const file of [...retained, overlapping, path.join(external, 'external.png')]) assert.ok(fs.existsSync(file));
  assert.ok(fs.lstatSync(path.join(screenshots, 'linked.png')).isSymbolicLink());
});

test('incomplete or unsafe worker markers leave screenshots and project files untouched', (t) => {
  const root = fs.mkdtempSync(path.join(tmpdir(), 'opal-marker-test-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const project = path.join(root, 'project');
  fs.mkdirSync(project);
  const cwd = process.cwd();
  process.chdir(project);
  t.after(() => process.chdir(cwd));
  fs.writeFileSync('unrelated.png', 'project asset');
  const screenshots = path.join(project, 'functional-output', 'screenshots', 'edge');
  fs.mkdirSync(screenshots, { recursive: true });
  const evidence = path.join(screenshots, 'prior.png');
  fs.writeFileSync(evidence, 'fixture');
  const markers = fs.mkdtempSync(path.join(root, 'workers-'));
  const valid = path.join(markers, 'worker-1');
  fs.writeFileSync(valid, path.join(screenshots, 'worker-1'));
  const invalid = path.join(markers, 'worker-2');
  const startedAt = Date.now() + 1000;
  const readDirectory = fs.readdirSync;
  t.mock.method(fs, 'readdirSync', (directory, ...args) => {
    assert.equal(directory, markers, 'An invalid marker must prevent every asset-directory traversal');
    return readDirectory(directory, ...args);
  });

  function protect() {
    require('./run-functional-suite.cjs').removeStaleScreenshots(markers, startedAt);
    assert.ok(fs.existsSync(evidence));
    assert.ok(fs.existsSync('unrelated.png'));
  }

  const alias = path.join(screenshots, 'alias-to-project');
  fs.symlinkSync(project, alias, 'dir');
  for (const value of [
    '',
    path.join(screenshots, 'work'),
    path.join(project, 'worker-2'),
    path.join(path.parse(project).root, 'worker-2'),
    path.join(alias, 'worker-2'),
  ]) {
    fs.writeFileSync(invalid, value);
    protect();
  }
  fs.unlinkSync(invalid);
  fs.symlinkSync(valid, invalid);
  protect();
  fs.unlinkSync(invalid);
  fs.writeFileSync(path.join(markers, 'worker-2.tmp'), path.join(screenshots, 'worker-2'));
  protect();
});

test('a stale screenshot cleanup error warns and preserves the suite exit code', (t) => {
  const { runFunctionalSuite } = require('./run-functional-suite.cjs');
  const warnings = t.mock.method(console, 'warn', () => {});
  t.mock.method(fs, 'readdirSync', () => {
    throw new Error('EACCES reading worker markers');
  });

  for (const exitCode of [0, 7]) {
    let markerDirectory;
    const result = runFunctionalSuite(['functional'], (_args, _cwd, env) => {
      markerDirectory = env.OPAL_FUNCTIONAL_SCREENSHOT_WORKERS;
      return exitCode;
    });

    assert.equal(result, exitCode);
    assert.equal(fs.existsSync(markerDirectory), false);
  }
  assert.equal(warnings.mock.callCount(), 2);
  for (const call of warnings.mock.calls) assert.match(call.arguments.join(' '), /stale screenshots.*EACCES/);
});

test('a marker removal error warns and preserves the suite exit code or exception', (t) => {
  const { runFunctionalSuite } = require('./run-functional-suite.cjs');
  const warnings = t.mock.method(console, 'warn', () => {});
  const remove = fs.rmSync;
  t.mock.method(fs, 'rmSync', (directory, options) => {
    t.after(() => remove(directory, options));
    throw new Error('EACCES removing worker markers');
  });

  for (const exitCode of [0, 7]) {
    assert.equal(
      runFunctionalSuite(['functional'], () => exitCode),
      exitCode,
    );
  }
  const runnerError = new Error('suite failed before returning');
  assert.throws(
    () =>
      runFunctionalSuite(['functional'], () => {
        throw runnerError;
      }),
    (error) => error === runnerError,
  );
  assert.equal(warnings.mock.callCount(), 3);
  for (const call of warnings.mock.calls) assert.match(call.arguments.join(' '), /worker markers.*EACCES/);
});

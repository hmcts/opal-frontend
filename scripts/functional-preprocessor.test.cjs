const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { mkdtemp, readFile, rm } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const config = require('../cypress.config.ts').default;

test('functional workers can compile the same support file and retain separate screenshots', async (t) => {
  const temp = await mkdtemp(path.join(tmpdir(), 'opal-functional-preprocessor-'));
  t.after(() => rm(temp, { recursive: true, force: true }));
  const projectRoot = path.resolve(__dirname, '..');
  const filePath = path.join(projectRoot, 'cypress/support/e2e.ts');
  const outputPath = path.join(temp, 'e2e.js');
  const screenshotsFolder = path.join(temp, 'screenshots');
  const workers = [];

  for (const worker of ['1', '2']) {
    const events = new Map();
    const previousStage = process.env.TEST_STAGE;
    const previousWorker = process.env.CYPRESS_THREAD;
    process.env.TEST_STAGE = 'functional';
    process.env.CYPRESS_THREAD = worker;
    try {
      const result = await config.e2e.setupNodeEvents((event, fn) => events.set(event, fn), {
        projectRoot,
        reporter: config.reporter,
        screenshotsFolder,
        isTextTerminal: true,
        testingType: 'e2e',
        env: {},
      });
      assert.equal(result.screenshotsFolder, path.join(screenshotsFolder, `worker-${worker}`));
      workers.push(events.get('file:preprocessor'));
    } finally {
      if (previousStage === undefined) delete process.env.TEST_STAGE;
      else process.env.TEST_STAGE = previousStage;
      if (previousWorker === undefined) delete process.env.CYPRESS_THREAD;
      else process.env.CYPRESS_THREAD = previousWorker;
    }
  }

  const bundles = await Promise.all(
    workers.map((preprocess) =>
      preprocess(Object.assign(new EventEmitter(), { filePath, outputPath, shouldWatch: false })),
    ),
  );
  assert.notEqual(bundles[0], bundles[1]);
  for (const bundle of bundles) {
    assert.match(await readFile(bundle, 'utf8'), /sourceMappingURL=data:application\/json;base64,/);
  }
});

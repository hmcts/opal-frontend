const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const { runComponentCypressProcess } = require('./component-cypress-process.cjs');

const workerArgs = [
  '--spec',
  'cypress/component/a.cy.ts,cypress/component/b.cy.ts',
  '--reporter',
  'cypress-multi-reporters',
];

// cypress-parallel appends these two arguments after the selected spec and reporter.
const assignedArgs = [
  ...workerArgs,
  '--reporter-options',
  `configFile=${path.join(os.tmpdir(), 'opal-component-parallel-edge.json')}`,
];

function fixture(t) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'component-process-test-'));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  const pkg = path.join(cwd, 'node_modules/cypress');
  fs.mkdirSync(pkg, { recursive: true });
  fs.writeFileSync(path.join(pkg, 'package.json'), JSON.stringify({ bin: { cypress: 'fake-cli.cjs' } }));
  fs.writeFileSync(
    path.join(pkg, 'fake-cli.cjs'),
    `#!/usr/bin/env node
    require('node:fs').writeFileSync('invocation.json', JSON.stringify({
      args: process.argv.slice(2), stage: process.env.TEST_STAGE, browser: process.env.BROWSER_TO_RUN,
      expose: process.env.CYPRESS_EXPOSE, thread: process.env.CYPRESS_THREAD
    }));
    if (process.env.TEST_CHILD_SIGNAL) process.kill(process.pid, process.env.TEST_CHILD_SIGNAL);
    process.exitCode = Number(process.env.TEST_CHILD_STATUS || 0);
  `,
    { mode: 0o755 },
  );
  return cwd;
}

function workerEnv() {
  return {
    PATH: process.env.PATH,
    BROWSER_TO_RUN: 'edge',
    TEST_STAGE: 'component',
    TEST_MODE: 'OPAL',
    CYPRESS_THREAD: '2',
    CYPRESS_EXPOSE: '{"grep-tags":"@R1A","keep":true}',
  };
}

for (const excludeExtended of ['true', 'false']) {
  test(`uses the project reporter settings and preserves the assigned specs and selectors with EXCLUDE_EXTENDED_TESTS=${excludeExtended}`, (t) => {
    const cwd = fixture(t);
    const env = { ...workerEnv(), EXCLUDE_EXTENDED_TESTS: excludeExtended };
    const selectionArgs = ['--env', 'item=1', '--expose', 'grepTags=@R1B'];
    assert.equal(runComponentCypressProcess([...assignedArgs, ...selectionArgs], cwd, env), 0);
    const invocation = JSON.parse(fs.readFileSync(path.join(cwd, 'invocation.json'), 'utf8'));
    assert.deepEqual(invocation, {
      args: [
        'run',
        '--browser',
        'edge',
        '--component',
        '--config',
        'screenshotsFolder=functional-output/component/edge/screenshots',
        ...workerArgs,
        ...(excludeExtended === 'true'
          ? ['--env', '{"item":1,"__opalExcludeExtendedTests":true}', '--expose', '{"keep":true,"grepTags":"@R1B"}']
          : selectionArgs),
      ],
      stage: 'component',
      browser: 'edge',
      expose: env.CYPRESS_EXPOSE,
      thread: '2',
    });
  });
}

test('preserves the Cypress process exit code', (t) => {
  assert.equal(runComponentCypressProcess(assignedArgs, fixture(t), { ...workerEnv(), TEST_CHILD_STATUS: '7' }), 7);
});

test('reports a Cypress process killed by SIGKILL as failed', { skip: process.platform === 'win32' }, (t) => {
  assert.equal(
    runComponentCypressProcess(assignedArgs, fixture(t), { ...workerEnv(), TEST_CHILD_SIGNAL: 'SIGKILL' }),
    137,
  );
});

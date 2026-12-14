const { spawnSync } = require('node:child_process');
const { createRequire } = require('node:module');
const { constants } = require('node:os');
const path = require('node:path');

// Shared runner 0.0.6 exports the Cypress config hook but keeps its matching CLI preparation private.
const runnerRequire = createRequire(require.resolve('@hmcts/opal-frontend-common-cypress'));
const { prepareExtendedTestSelection } = runnerRequire('./runner/extended-test-selection');

function runComponentCypressProcess(args, cwd, env) {
  // The shared parallel parent selects the browser, stage, specs and reporter.
  const browser = env.BROWSER_TO_RUN;
  const consumerRequire = createRequire(path.join(cwd, 'package.json'));
  const packagePath = consumerRequire.resolve('cypress/package.json');
  const executable = path.resolve(path.dirname(packagePath), consumerRequire(packagePath).bin.cypress);
  const commandArgs = [
    executable,
    'run',
    '--browser',
    browser,
    '--component',
    '--config',
    `screenshotsFolder=functional-output/component/${browser}/screenshots`,
    ...prepareExtendedTestSelection('component', args, env),
  ];
  // cypress-multi-reporters gives configFile precedence over our per-worker JUnit and timing configuration.
  const reporterOptions = commandArgs.indexOf('--reporter-options');
  if (reporterOptions !== -1 && commandArgs[reporterOptions + 1]?.startsWith('configFile=')) {
    commandArgs.splice(reporterOptions, 2);
  }
  const result = spawnSync(process.execPath, commandArgs, { cwd, env, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.signal) {
    console.error(`Component Cypress process terminated by ${result.signal}`);
    return 128 + constants.signals[result.signal];
  }
  return result.status ?? 1;
}

module.exports = { runComponentCypressProcess };

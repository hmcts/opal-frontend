/**
 * @file cypress.config.ts
 * @description Cypress configuration, plugin wiring, and reporting setup for Opal.
 */
import { defineConfig } from 'cypress';
import createBundler from '@bahmutov/cypress-esbuild-preprocessor';
import { createEsbuildPlugin } from '@badeball/cypress-cucumber-preprocessor/esbuild';
import { applyExtendedTestSelection } from '@hmcts/opal-frontend-common-cypress';
import { mergeZephyrReports, cleanZephyrReports } from '@hmcts/zephyr-automation-nodejs';
import { linkSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

import {
  addCucumberPreprocessorPlugin,
  beforeRunHandler,
  afterRunHandler,
  afterSpecHandler,
  afterScreenshotHandler,
} from '@badeball/cypress-cucumber-preprocessor';
import TsconfigPathsPlugin from 'tsconfig-paths-webpack-plugin';
import * as path from 'node:path';
import {
  ensureAccountCaptureFile,
  initializeAccountCapture,
  registerAccountCaptureTasks,
  resetEvidenceForRun,
  releaseEvidenceResetLock,
} from './cypress/support/tasks/accountCaptureTask';
import { cleanupEmptyScreenshotDirs, registerScreenshotTasks } from './cypress/support/tasks/screenshotTask';

type InstallLogsPrinter = (
  on: Cypress.PluginEvents,
  options: {
    printLogsToFile: string;
    outputRoot: string;
    specRoot: string;
    outputTarget: Record<string, string>;
  },
) => void;

let installLogsPrinter: InstallLogsPrinter | null = null;

try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  installLogsPrinter = require('cypress-terminal-report/src/installLogsPrinter') as InstallLogsPrinter;
} catch (error) {
  // eslint-disable-next-line no-console
  console.warn(
    'cypress-terminal-report is unavailable; continuing without terminal log file output.',
    error instanceof Error ? error.message : error,
  );
}

// eslint-disable-next-line @typescript-eslint/no-var-requires
const webpackPreprocessor = require('@cypress/webpack-preprocessor');

interface IAngularWorkspaceProjectBuildOptions {
  tsConfig?: string;
  assets?: unknown[];
  styles?: string[];
  stylePreprocessorOptions?: {
    includePaths?: string[];
  };
  scripts?: string[];
  allowedCommonJsDependencies?: string[];
  inlineStyleLanguage?: string;
  [key: string]: unknown;
}

interface IAngularWorkspaceProject {
  root?: string;
  sourceRoot: string;
  architect: {
    build: {
      options: IAngularWorkspaceProjectBuildOptions;
      configurations?: {
        development?: Record<string, unknown>;
      };
    };
  };
}

interface IAngularWorkspaceConfig {
  projects: Record<string, IAngularWorkspaceProject>;
}

const resolveBrowserToRun = (): string => (process.env.BROWSER_TO_RUN || 'edge').trim().toLowerCase();
const resolvedBrowserToRun = resolveBrowserToRun();
const componentTsconfigPath = path.resolve(__dirname, 'cypress/tsconfig.json');
const componentStylesPath = path.resolve(__dirname, 'cypress/support/component-styles.scss');
const angularWorkspace = JSON.parse(
  readFileSync(path.resolve(__dirname, 'angular.json'), 'utf8'),
) as IAngularWorkspaceConfig;
const angularProject = angularWorkspace.projects['opal-frontend'];
const componentProjectConfig = {
  root: angularProject.root || '.',
  sourceRoot: angularProject.sourceRoot,
  buildOptions: {
    ...angularProject.architect.build.options,
    ...(angularProject.architect.build.configurations?.development || {}),
    styles: [path.relative(__dirname, componentStylesPath)],
  },
};

/**
 * Register browser launch hooks to standardize window size in headless runs.
 * @param on - Cypress plugin event emitter.
 * @returns void
 */
function setupBrowserLaunch(on: Cypress.PluginEvents): void {
  on('before:browser:launch', (browser: Cypress.Browser, launchOptions: Cypress.BeforeBrowserLaunchOptions) => {
    // eslint-disable-next-line no-console
    console.log('launching browser %s is headless? %s', browser.name, browser.isHeadless);

    const width = 3640;
    const height = 2560;

    if (browser.family === 'chromium') {
      // Cypress relies on unload to reinstall window:confirm after page transitions.
      // Preserve existing Chromium flags while opting out of Chrome's unload deprecation.
      const disabledFeaturesIndex = launchOptions.args.findIndex((arg) => arg.startsWith('--disable-features='));
      if (disabledFeaturesIndex === -1) {
        launchOptions.args.push('--disable-features=DeprecateUnload');
      } else {
        launchOptions.args[disabledFeaturesIndex] += ',DeprecateUnload';
      }
    }

    // eslint-disable-next-line no-console
    console.log('setting the browser window size to %d x %d', width, height);

    if (browser.name === 'chrome' && browser.isHeadless) {
      launchOptions.args = [
        ...(launchOptions.args ?? []),
        `--window-size=${width},${height}`,
        '--force-device-scale-factor=1',
      ];
    }

    if (browser.name === 'electron' && browser.isHeadless) {
      launchOptions.preferences = {
        ...launchOptions.preferences,
        width,
        height,
      } as typeof launchOptions.preferences;
    }

    if (browser.name === 'firefox' && browser.isHeadless) {
      launchOptions.args = [...(launchOptions.args ?? []), `--width=${width}`, `--height=${height}`];
    }

    return launchOptions;
  });
}

/**
 * Configure Cypress node event handlers, plugins, and per-run evidence tasks.
 * @param on - Cypress plugin event emitter.
 * @param config - Cypress plugin configuration.
 * @returns Cypress plugin configuration after setup.
 */
async function setupNodeEvents(
  on: Cypress.PluginEvents,
  config: Cypress.PluginConfigOptions,
): Promise<Cypress.PluginConfigOptions> {
  applyExtendedTestSelection(config);
  const e2eTsconfigPath = path.resolve(__dirname, 'e2e.tsconfig.json');
  const useFunctionalBundler = process.env.TEST_STAGE === 'functional' && config.isTextTerminal;
  const worker = process.env.CYPRESS_THREAD;
  const workerFolder = useFunctionalBundler && worker && /^\d+$/.test(worker) ? `worker-${worker}` : undefined;
  if (workerFolder && typeof config.screenshotsFolder === 'string' && config.screenshotsFolder) {
    // Each Cypress process clears its screenshots folder at startup.
    const root = path.resolve(config.projectRoot, config.screenshotsFolder);
    config.screenshotsFolder = path.join(root, workerFolder);
    const markers = process.env.OPAL_FUNCTIONAL_SCREENSHOT_WORKERS;
    const screenshotsBase = path.resolve(config.projectRoot, 'functional-output', 'screenshots');
    const relative = path.relative(screenshotsBase, root);
    if (
      markers &&
      config.trashAssetsBeforeRuns &&
      relative &&
      !relative.startsWith('..') &&
      !path.isAbsolute(relative)
    ) {
      const marker = path.join(markers, workerFolder);
      writeFileSync(marker + '.tmp', config.screenshotsFolder);
      renameSync(marker + '.tmp', marker);
    }
  }

  await addCucumberPreprocessorPlugin(on, config, {
    omitAfterScreenshotHandler: true,
    omitAfterSpecHandler: true,
  });
  // Evidence reset is handled in before:run with a per-run lock.
  // Register tasks so Cypress can write the per-run created-accounts artifact.
  registerAccountCaptureTasks(on);
  // Register tasks to relocate scenario evidence screenshots.
  registerScreenshotTasks(on, config);
  // Relay selected logs to the terminal for CI troubleshooting.
  on('task', {
    'contentDigest:sha512Base64': (payload: unknown) => {
      if (typeof payload !== 'string') {
        throw new TypeError('contentDigest:sha512Base64 expects a string payload');
      }

      return createHash('sha512').update(payload, 'utf8').digest('base64');
    },
    'log:message': (payload: unknown) => {
      if (typeof payload === 'string') {
        // eslint-disable-next-line no-console
        console.log(payload);
        return null;
      }
      if (payload && typeof payload === 'object') {
        const record = payload as { message?: unknown; details?: unknown };
        if (typeof record.message === 'string') {
          // eslint-disable-next-line no-console
          console.log(record.message);
        }
        if (typeof record.details !== 'undefined') {
          try {
            // eslint-disable-next-line no-console
            console.log(typeof record.details === 'string' ? record.details : JSON.stringify(record.details));
          } catch {
            // eslint-disable-next-line no-console
            console.log(record.details);
          }
        }
      }
      return null;
    },
  });

  const createWebpackPreprocessor = () =>
    webpackPreprocessor({
      webpackOptions: {
        // IMPORTANT: use a valid sourcemap mode, not false,
        // to avoid broken Base64 / "length must be multiple of 4" errors.
        devtool: 'eval',
        resolve: {
          extensions: ['.ts', '.js'],
          plugins: [
            new TsconfigPathsPlugin({
              configFile: e2eTsconfigPath,
            }),
          ],
        },
        module: {
          rules: [
            {
              test: /\.ts$/,
              exclude: [/node_modules/],
              use: [
                {
                  loader: 'ts-loader',
                  options: {
                    context: __dirname,
                    configFile: e2eTsconfigPath,
                    // keep transpileOnly to speed up bundling for Cypress
                    transpileOnly: true,
                    compilerOptions: {
                      rootDir: __dirname,
                      // TS sourcemaps are optional; Webpack devtool handles
                      // bundle-level sourcemaps for Cucumber.
                      sourceMap: false,
                      inlineSourceMap: false,
                      inlineSources: false,
                    },
                  },
                },
              ],
            },
            {
              test: /\.feature$/,
              include: [/cypress\/e2e/],
              use: [
                {
                  loader: '@badeball/cypress-cucumber-preprocessor/webpack',
                  options: config,
                },
              ],
            },
          ],
        },
      },
    });

  const preprocess = useFunctionalBundler
    ? createBundler({
        absWorkingDir: config.projectRoot,
        tsconfig: e2eTsconfigPath,
        target: 'es2022',
        plugins: [createEsbuildPlugin(config, { prettySourceMap: true })],
      })
    : createWebpackPreprocessor();

  on('file:preprocessor', (file) => {
    if (workerFolder) {
      // Workers bundle the same support file. Give each source-map writer its own directory.
      file.outputPath = path.join(path.dirname(file.outputPath), workerFolder, path.basename(file.outputPath));
    }
    return preprocess(file);
  });

  setupBrowserLaunch(on);

  // Initialize the artifact at run start and flush it at run end.
  on('before:run', async () => {
    await beforeRunHandler(config);
    // The parallel demo runner clears evidence once before starting any of its workers.
    if (process.env.OPAL_LEGACY_DEMO_PARALLEL !== 'true') {
      await resetEvidenceForRun();
    }
    await initializeAccountCapture();
  });

  // Flush the artifact to disk once the entire run completes.
  on('after:run', async (results) => {
    await ensureAccountCaptureFile();
    try {
      await afterRunHandler(config, results);
    } finally {
      await releaseEvidenceResetLock();
      await cleanupEmptyScreenshotDirs(config.screenshotsFolder);
    }
  });

  // In open mode, clean up per-run locks after each spec execution.
  on('after:spec', async (spec, results) => {
    try {
      await afterSpecHandler(config, spec, results);
    } finally {
      await releaseEvidenceResetLock();
      await cleanupEmptyScreenshotDirs(config.screenshotsFolder);
    }
  });

  // Only attach screenshots for failed steps (evidence screenshots attach separately).
  on('after:screenshot', async (details) => {
    if (!details?.testFailure) {
      return details;
    }
    return afterScreenshotHandler(config, details);
  });

  const browserToRun = resolveBrowserToRun();

  // OPAL runs keep browser-specific artifacts for all browsers and stages.
  if (process.env.TEST_MODE === 'OPAL') {
    const baseOutputDir = `${process.env.TEST_STAGE}-output/prod/${browserToRun}`;
    config.env.messagesOutput = `${baseOutputDir}/cucumber/${process.env.TEST_MODE}-report-${process.env.CYPRESS_THREAD}.ndjson`;
  } else if (process.env.TEST_MODE === 'LEGACY') {
    config.env.messagesOutput =
      `${process.env.TEST_STAGE}-output/prod/${browserToRun}/legacy/cucumber/` +
      `${process.env.TEST_MODE}-report-${process.env.CYPRESS_THREAD}.ndjson`;
  }

  if (installLogsPrinter) {
    installLogsPrinter(on, {
      printLogsToFile: 'onFail',
      outputRoot: `functional-output/logs/${resolvedBrowserToRun}`,
      specRoot: 'cypress/e2e',
      outputTarget: {
        'cypress-terminal|txt': 'txt',
      },
    });
  }

  return config;
}

export default defineConfig({
  viewportWidth: 2560,
  viewportHeight: 2560,
  reporter: 'junit',
  // Keep failure screenshots in a browser-specific output location by default.
  screenshotsFolder: `functional-output/screenshots/${resolvedBrowserToRun}`,

  e2e: {
    baseUrl: process.env.TEST_URL || 'http://localhost:4000/',
    specPattern: 'cypress/e2e/**/*.feature',
    excludeSpecPattern: [
      '**/*/*.cy.ts',
      'cypress/e2e/DiscoPlus_accountEnquiry/**/*',
      'cypress/e2e/Old_functional_E2E_Tests/**/*',
    ],
    setupNodeEvents,
    retries: { runMode: 1, openMode: 0 },
    // make sure our support file always loads
    supportFile: 'cypress/support/e2e.ts',
  },

  experimentalModifyObstructiveThirdPartyCode: true,
  chromeWebSecurity: false,

  env: {
    CYPRESS_TEST_EMAIL: process.env.OPAL_TEST_USER_EMAIL,
    CYPRESS_TEST_PASSWORD: process.env.OPAL_TEST_USER_PASSWORD,
    TEST_MODE: process.env.TEST_MODE || 'OPAL',
    TAGS: process.env.TAGS || '',
    DEV_DEFAULT_APP_MODE: process.env.DEV_DEFAULT_APP_MODE || '',
    DEFAULT_APP_MODE: process.env.DEFAULT_APP_MODE || '',
    LEGACY_ENABLED: process.env.LEGACY_ENABLED === 'true',
    JCDE_OVERRIDE: process.env.JCDE_OVERRIDE || 'false',
    omitFiltered: true,
    filterSpecs: true,
  },

  component: {
    devServer: {
      framework: 'angular',
      bundler: 'webpack',
      options: {
        projectConfig: componentProjectConfig,
      },
      webpackConfig: {
        optimization: {
          // Keep references stable as incremental compilation changes the component spec graph.
          moduleIds: 'named',
        },
        devServer: {
          port: Number(`809${process.env.CYPRESS_THREAD || '0'}`),
        },
        resolve: {
          extensions: ['.ts', '.js'],
          alias: {
            // Resolve component stylesheet URLs through the Angular image asset sources.
            '../../src/assets/images': [
              path.resolve(__dirname, 'src/assets/images'),
              path.resolve(__dirname, 'node_modules/@ministryofjustice/frontend/moj/assets/images'),
              path.resolve(__dirname, 'node_modules/govuk-frontend/dist/govuk/assets/images'),
            ],
          },
          plugins: [
            new TsconfigPathsPlugin({
              configFile: componentTsconfigPath,
              baseUrl: __dirname,
            }),
          ],
        },
      },
    },
    specPattern: 'cypress/component/**/*.cy.ts',
    reporter: 'cypress-multi-reporters',
    reporterOptions: {
      reporterEnabled:
        'cypress-mochawesome-reporter, mocha-junit-reporter, @hmcts/zephyr-automation-nodejs/cypress/ZephyrReporter',
      mochaJunitReporterReporterOptions: {
        mochaFile: `functional-output/component/${resolvedBrowserToRun}/junit/component-test-output-[hash].xml`,
        toConsole: false,
      },
      cypressMochawesomeReporterReporterOptions: {
        reportDir: `functional-output/component/${resolvedBrowserToRun}/json`,
        overwrite: false,
        html: false,
        json: true,
      },
    },
    /**
     * Configure component testing plugins and reporters.
     * @param on - Cypress plugin event emitter.
     * @param config - Cypress plugin configuration.
     * @returns Cypress plugin configuration after setup.
     */
    setupNodeEvents(on, config) {
      applyExtendedTestSelection(config);
      setupBrowserLaunch(on);
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const { plugin: cypressGrepPlugin } = require('@cypress/grep/plugin');
      cypressGrepPlugin(config);
      config.env.messagesOutput = `${process.env.TEST_STAGE}-output/prod/cucumber/${process.env.TEST_MODE}-report-${process.env.CYPRESS_THREAD}.ndjson`;

      const worker = process.env.CYPRESS_THREAD;
      const runDirectory = process.env.OPAL_COMPONENT_RUN_DIR;
      if (config.isTextTerminal && runDirectory && worker && /^[1-9]\d*$/.test(worker)) {
        // The CI parent clears the shared evidence directories and merges reports once all workers exit.
        config.trashAssetsBeforeRuns = false;

        // Mocha has no spec path for an empty suite. Cypress supplies it after the reporter finishes.
        const junitOptions = config.reporterOptions.mochaJunitReporterReporterOptions;
        const junitDirectory = path.resolve(config.projectRoot, path.dirname(junitOptions.mochaFile));
        const workerXml = path.join(junitDirectory, `.worker-${worker}.xml`);
        junitOptions.mochaFile = workerXml;
        junitOptions.includePending = true;
        on('after:spec', (spec) => {
          const specHash = createHash('sha256').update(spec.relative.split(path.sep).join('/')).digest('hex');
          renameSync(workerXml, path.join(junitDirectory, `component-test-output-${specHash}.xml`));
        });

        on('after:run', (results) => {
          const runs = 'runs' in results ? results.runs : [];
          const failed =
            !('runs' in results) ||
            results.totalFailed > 0 ||
            runs.some((run) => Boolean(run.error) || run.stats?.failures !== 0);
          const specs = runs.map((run) => ({
            path: run.spec.relative.split(path.sep).join('/'),
            tests: run.stats?.tests ?? null,
          }));
          const manifest = path.join(runDirectory, `worker-${worker}.json`);
          const temporary = `${manifest}.${process.pid}.tmp`;
          writeFileSync(temporary, JSON.stringify({ worker, failed, specs }), { flag: 'wx' });
          // Publish complete JSON exclusively. An interrupted or duplicate worker leaves evidence for the parent.
          linkSync(temporary, manifest);
          // The scheduler reads these timing records to weight the next run. Mocha omits empty specs.
          runs.forEach((run, index) => {
            if (!run.stats) return;
            const file = specs[index].path;
            const { startedAt, endedAt } = run.stats;
            const duration = run.stats.duration ?? Date.parse(endedAt) - Date.parse(startedAt);
            if (!Number.isFinite(duration) || duration < 0) throw new Error(`Invalid Cypress duration for ${file}`);
            const timing = path.join(config.projectRoot, 'runner-results', `worker-${worker}-${index}.json`);
            writeFileSync(timing, JSON.stringify({ ...run.stats, file, duration }), { flag: 'wx' });
          });
          unlinkSync(temporary);
        });
        return config;
      }

      // eslint-disable-next-line @typescript-eslint/no-var-requires
      require('cypress-mochawesome-reporter/plugin')(on);

      on('before:run', () => {
        cleanZephyrReports({
          rootDir: 'functional-output',
        });
      });
      on('after:run', () => {
        mergeZephyrReports({
          rootDir: 'functional-output',
          dedupe: true,
        });
      });
      return config;
    },
  },
});

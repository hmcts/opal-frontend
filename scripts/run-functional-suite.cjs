const fs = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { runOpalSuite } = require('@hmcts/opal-frontend-common-cypress');

function removeOldScreenshots(directory, activeFolders, startedAt) {
  if (activeFolders.has(directory) || !fs.lstatSync(directory, { throwIfNoEntry: false })?.isDirectory()) return;
  let entries;
  try {
    entries = fs.readdirSync(directory, { withFileTypes: true });
  } catch (error) {
    if (error.code === 'ENOENT') return;
    throw error;
  }
  for (const entry of entries) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      removeOldScreenshots(file, activeFolders, startedAt);
    } else if (entry.isFile() && entry.name.endsWith('.png')) {
      const stat = fs.lstatSync(file, { throwIfNoEntry: false });
      if (stat?.isFile() && Math.max(stat.ctimeMs, stat.mtimeMs) < startedAt) {
        fs.rmSync(file, { force: true });
      }
    }
  }
}

function removeStaleScreenshots(markerDirectory, startedAt) {
  const project = fs.realpathSync(process.cwd());
  const screenshotsBase = path.join(project, 'functional-output', 'screenshots');
  const activeFolders = new Set();
  for (const marker of fs.readdirSync(markerDirectory, { withFileTypes: true })) {
    // A cancelled worker may leave an incomplete marker. Keep the evidence in that case.
    if (!marker.isFile() || !/^worker-\d+$/.test(marker.name)) return;
    const folder = fs.readFileSync(path.join(markerDirectory, marker.name), 'utf8');
    if (!path.isAbsolute(folder) || path.normalize(folder) !== folder || path.basename(folder) !== marker.name) return;
    const root = path.dirname(folder);
    const stat = fs.lstatSync(root, { throwIfNoEntry: false });
    if (!stat) continue;
    if (!stat.isDirectory()) return;
    const canonicalRoot = fs.realpathSync(root);
    const relative = path.relative(screenshotsBase, canonicalRoot);
    if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) return;
    // Resolve OS aliases above the checkout, but never traverse a redirect below it.
    if (!root.endsWith(path.sep + path.join('functional-output', 'screenshots', relative))) return;
    activeFolders.add(path.join(canonicalRoot, marker.name));
  }
  // Each active worker already applied Cypress's native asset cleanup to its own folder.
  for (const root of new Set(Array.from(activeFolders, (folder) => path.dirname(folder)))) {
    removeOldScreenshots(root, activeFolders, startedAt);
  }
}

function attemptCleanup(action, cleanup) {
  try {
    cleanup();
  } catch (error) {
    console.warn(`Warning: could not ${action}:`, error instanceof Error ? error.message : error);
  }
}

function runFunctionalSuite(args, runSuite = runOpalSuite) {
  const startedAt = Date.now();
  const markers = fs.mkdtempSync(path.join(tmpdir(), 'opal-screenshot-workers-'));
  try {
    const exitCode = runSuite(args, process.cwd(), {
      ...process.env,
      OPAL_FUNCTIONAL_SCREENSHOT_WORKERS: markers,
    });
    attemptCleanup('remove stale screenshots', () => removeStaleScreenshots(markers, startedAt));
    return exitCode;
  } finally {
    attemptCleanup('remove screenshot worker markers', () => fs.rmSync(markers, { recursive: true, force: true }));
  }
}

async function main(args) {
  if (args.includes('--legacy-demo-parallel')) {
    const { runLegacyDemo } = require('./run-legacy-demo.cjs');
    return runLegacyDemo(args, process.cwd(), process.env);
  }
  return runFunctionalSuite(args);
}

if (require.main === module) {
  main(process.argv.slice(2))
    .then((code) => {
      process.exitCode = code;
    })
    .catch((error) => {
      console.error(error instanceof Error ? error.message : error);
      process.exitCode ||= 1;
    });
}

module.exports = { removeStaleScreenshots, runFunctionalSuite };

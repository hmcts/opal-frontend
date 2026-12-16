import 'zone.js/node';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Logger } from '@hmcts/nodejs-logging';
import { addDynatraceScript } from '@hmcts/opal-frontend-common-node/dynatrace';
import config from 'config';
import bootstrap from './src/main.server';
import { createApp } from './server/app';

const domino = require('domino-ext');
const distFolder = join(process.cwd(), 'dist/opal-frontend/browser');
const indexHtmlPath = existsSync(join(distFolder, 'index.original.html'))
  ? join(distFolder, 'index.original.html')
  : join(distFolder, 'index.html');
const indexHtmlDocument = addDynatraceScript(readFileSync(indexHtmlPath, 'utf8'), {
  enabled: config.has('dynatrace.enabled') && String(config.get('dynatrace.enabled')).toLowerCase() === 'true',
  scriptUrl: config.has('dynatrace.scriptUrl') ? config.get<string>('dynatrace.scriptUrl') : undefined,
});

const win = domino.createWindow(indexHtmlDocument);

// Add requires shims here...
global['window'] = win;
global['document'] = win.document;
global['self'] = win;

const serverLogger = Logger.getLogger('server');

async function run(): Promise<void> {
  const port = process.env['PORT'] || 4000;

  // Start up the Node server
  const { server, closeSecurityHeaders } = await createApp({ bootstrap, distFolder, indexHtmlDocument });

  const listener = server.listen(port, () => {
    serverLogger.info(`Server listening on http://localhost:${port}`);
  });
  listener.once('close', closeSecurityHeaders);
}

// Webpack will replace 'require' with '__webpack_require__'
// '__non_webpack_require__' is a proxy to Node 'require'
// The below code is to ensure that the server is run only when not requiring the bundle.
declare const __non_webpack_require__: NodeRequire;
const mainModule = __non_webpack_require__.main;
const moduleFilename = (mainModule && mainModule.filename) || '';
if (moduleFilename === __filename || moduleFilename.includes('iisnode')) {
  void run();
}

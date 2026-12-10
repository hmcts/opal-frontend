import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { test, type TestContext } from 'node:test';
import { FunctionalSpecTimings } from '../cypress/support/tasks/functionalSpecTimings';

const spec = 'cypress/e2e/functional/opal/example.feature';

function observe(t: TestContext) {
  const rows: Record<string, unknown>[] = [];
  t.mock.method(console, 'log', (line: string) => {
    assert.ok(line.startsWith('[functional-timing] '));
    rows.push(JSON.parse(line.slice('[functional-timing] '.length)));
  });
  let time = 1000;
  t.mock.method(Date, 'now', () => time);
  return {
    rows,
    timings: new FunctionalSpecTimings(process.cwd(), '3'),
    at(ms: number) {
      time = ms;
    },
  };
}

test('reports each boundary and the time on either side of the Cypress test window', async (t) => {
  const { rows, timings, at } = observe(t);
  timings.startSpec(spec);
  at(1002);
  timings.mark('before:spec:end');
  at(1010);
  timings.mark('before:browser:launch');
  at(1100);
  const output = await timings.preprocess(resolve(spec), async () => {
    at(1300);
    return 'bundle.js';
  });
  assert.equal(output, 'bundle.js');
  at(2000);
  const finish = timings.afterSpec(spec, {
    startedAt: new Date(1400).toISOString(),
    endedAt: new Date(1900).toISOString(),
    duration: 500,
  });
  at(2030);
  finish();
  assert.deepEqual(
    rows.map((r) => r['event']),
    [
      'before:spec',
      'before:spec:end',
      'before:browser:launch',
      'preprocess:start',
      'preprocess:end',
      'after:spec',
      'spec:end',
    ],
  );
  assert.ok(rows.every((r) => r['worker'] === '3' && r['spec'] === spec));
  assert.equal(rows[3]['file'], spec);
  assert.equal(rows[4]['durationMs'], 200);
  assert.equal(rows[5]['beforeTestsMs'], 400);
  assert.equal(rows[5]['testsMs'], 500);
  assert.equal(rows[5]['afterTestsMs'], 100);
  assert.equal(rows[6]['afterSpecHookMs'], 30);
  assert.equal(rows[6]['specElapsedMs'], 1030);
});

test('keeps overlapping preprocessing attributable and propagates a failed compilation', async (t) => {
  const { timings, rows, at } = observe(t);
  timings.startSpec(spec);
  let release!: () => void;
  const support = 'cypress/support/e2e.ts';
  const pending = timings.preprocess(
    resolve(support),
    () =>
      new Promise<void>((ok) => {
        release = ok;
      }),
  );
  const failure = new Error('compile failed');
  await assert.rejects(
    timings.preprocess(resolve(spec), () => {
      throw failure;
    }),
    (error) => error === failure,
  );
  at(1500);
  release();
  await pending;
  assert.deepEqual(
    rows.filter((r) => r['event'] === 'preprocess:end').map((r) => r['file']),
    [spec, support],
  );
});

test('records incomplete stats without assigning the previous feature to the next launch', (t) => {
  const { timings, rows } = observe(t);
  timings.startSpec(spec);
  timings.afterSpec(spec, undefined)();
  assert.equal(rows[1]['beforeTestsMs'], undefined);
  assert.equal(rows[1]['testsMs'], undefined);
  timings.mark('before:browser:launch');
  assert.equal(rows.at(-1)?.['spec'], undefined);
});

test('identifies a feature bundle requested before its first hook and keeps the first hook time on reload', async (t) => {
  const { timings, rows, at } = observe(t);
  await timings.preprocess(resolve(spec), async () => 'bundle.js');
  assert.equal(rows[0]['spec'], spec);
  assert.equal(rows[1]['spec'], spec);
  at(1200);
  assert.equal(timings.startSpec(spec), true);
  at(1800);
  assert.equal(timings.startSpec(spec), false);
  timings.afterSpec(spec)();
  assert.equal(rows.filter((r) => r['event'] === 'before:spec').length, 1);
  assert.equal(rows.at(-1)?.['specElapsedMs'], 600);
});

test('keeps custom support files and features outside the project anonymous', async (t) => {
  const { timings, rows } = observe(t);
  const external = '../other-workspace/custom.feature';
  await timings.preprocess(resolve(external), async () => 'bundle.js');
  timings.startSpec(external);
  await timings.preprocess(resolve('../other-workspace/support.ts'), async () => 'support.js');
  timings.afterSpec(external)();
  assert.ok(rows.every((row) => row['spec'] === '<external>'));
  assert.ok(rows.filter((row) => 'file' in row).every((row) => row['file'] === '<external>'));
});

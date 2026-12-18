import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import parse from '@cucumber/tag-expressions';

const scripts: Record<string, string> = JSON.parse(
  readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
).scripts;

function selection(command: string) {
  const tags = scripts[command].match(/TAGS='([^']+)'/);
  assert.ok(tags, `Missing tag expression for ${command}`);
  return parse(tags[1]);
}

for (const [environment, suffix] of [
  ['JCDE', 'jcde'],
  ['Preprod', 'preprod'],
]) {
  test(`combined R1B UAT selection includes all three drops for ${environment} only`, () => {
    const command = `test:functional:uat_legacy_r1b_drop1_and_r1b_drop2_and_r1b_drop3_${suffix}`;
    const selected = selection(command);
    for (const drop of [1, 2, 3]) {
      const tag = `@R1BDrop${drop}UatTech${environment}`;
      assert.equal(selected.evaluate([tag]), true);
      assert.equal(selected.evaluate([tag, '@skip']), false);
      const otherEnvironment = environment === 'JCDE' ? 'Preprod' : 'JCDE';
      assert.equal(selected.evaluate([`@R1BDrop${drop}UatTech${otherEnvironment}`]), false);
      assert.equal(selected.evaluate([`@R1BDrop${drop}`]), false);
    }
    assert.equal(selected.evaluate(['@UAT-Technical']), false);
    assert.match(scripts[command], /DEFAULT_APP_MODE=legacy LEGACY_ENABLED=true/);
    assert.equal(scripts[command].includes('JCDE_OVERRIDE=true'), environment === 'JCDE');

    const zephyr = scripts[`zephyr:test:uat_technical_r1b_drop1_and_r1b_drop2_and_r1b_drop3_${suffix}`];
    assert.ok(zephyr.includes(`yarn ${command} --reset`));
    assert.ok(zephyr.includes('yarn zephyr:cucumber:functional:jira-execute'));
    assert.ok(zephyr.endsWith('exit $CODE'));
  });
}

test('combined R1A/R1B UAT selection includes R1A and every R1B drop for pre-prod', () => {
  const selected = selection('test:functional:uat_legacy_r1a_and_r1b_preprod');
  assert.equal(selected.evaluate(['@UAT-Technical']), true);
  for (const drop of [1, 2, 3]) {
    const tag = `@R1BDrop${drop}UatTechPreprod`;
    assert.equal(selected.evaluate([tag]), true);
    assert.equal(selected.evaluate([tag, '@skip']), false);
    assert.equal(selected.evaluate([`@R1BDrop${drop}UatTechJCDE`]), false);
  }
  assert.ok(
    scripts['zephyr:test:uat_technical_r1a_and_r1b_preprod'].includes(
      'yarn test:functional:uat_legacy_r1a_and_r1b_preprod --reset',
    ),
  );
});

test('R1A/R1B legacy demo includes all R1B drops while excluding UAT, skipped, smoke and later releases', () => {
  const selected = selection('test:functional:r1ab');
  assert.equal(selected.evaluate(['@R1A']), true);
  for (const drop of [1, 2, 3]) {
    const tag = `@R1BDrop${drop}`;
    assert.equal(selected.evaluate([tag]), true);
    assert.equal(selected.evaluate([tag, '@skip']), false);
    assert.equal(selected.evaluate([tag, '@smoke']), false);
    for (const environment of ['JCDE', 'Preprod']) {
      assert.equal(selected.evaluate([`@R1BDrop${drop}UatTech${environment}`]), false);
    }
  }
  for (const tag of ['@UAT-Technical', '@R1BOff', '@R1C', '@R1CWriteOff']) {
    assert.equal(selected.evaluate([tag]), false);
  }
  assert.ok(scripts['zephyr:test:r1ab_legacy_demo'].includes('yarn test:functional:r1ab --reset'));
  assert.equal(scripts['test:functional:r1ab:parallel'], 'yarn test:functional:r1ab --legacy-demo-parallel');
  assert.ok(scripts['zephyr:test:r1ab_legacy_demo:parallel'].includes('yarn test:functional:r1ab:parallel'));
  assert.ok(scripts['zephyr:test:r1ab_legacy_demo:parallel'].includes('yarn zephyr:cucumber:functional:jira-execute'));
});

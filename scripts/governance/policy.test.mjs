import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { assertPolicy, assertEligibleReviewer, evaluateLiveRuleset, REQUIRED_CHECKS } from './policy.mjs';

const policy = JSON.parse(readFileSync(new URL('../../governance/main.ruleset.json', import.meta.url)));
const workflow = name => readFileSync(new URL('../../.github/workflows/' + name, import.meta.url), 'utf8');

test('main ruleset is strict, has no bypasses and requires independent PR approval', () => {
  assert.doesNotThrow(() => assertPolicy(policy));
  const modified = structuredClone(policy);
  modified.rules.find(r => r.type === 'pull_request').parameters.required_approving_review_count = 0;
  assert.throws(() => assertPolicy(modified));
  const bypass = structuredClone(policy);
  bypass.bypass_actors.push({ actor_id: 5, actor_type: 'RepositoryRole', bypass_mode: 'always' });
  assert.throws(() => assertPolicy(bypass));
});

test('all mandatory status checks are produced by always-on pull-request workflows', () => {
  assert.deepEqual(REQUIRED_CHECKS, ['validate', 'test', 'brand-quality / brand-pilot']);
  for (const path of ['site-quality.yml', 'reseller-tests.yml', 'brand-quality-pilot.yml']) {
    const text = workflow(path);
    assert.match(text, /^  pull_request:\s*$/m, path + ' must run on every PR');
    const block = text.split(/^  pull_request:\s*$/m)[1]?.split(/^\S|^  [A-Za-z_]+:/m)[0] || '';
    assert.doesNotMatch(block, /\b(paths|branches|paths-ignore|branches-ignore):/, path + ' cannot use filters');
  }
  assert.ok(policy.rules.find(r => r.type === 'required_status_checks').parameters.required_status_checks.every(c => c.integration_id === 15368));
  assert.ok(!REQUIRED_CHECKS.includes('browser'), 'Path-filtered browser workflow cannot be globally required');
  assert.match(workflow('licensing-browser.yml'), /paths:/, 'Browser tests remain conditional');
});

test('eligible reviewer must be independent and have write access', () => {
  assert.equal(assertEligibleReviewer('security-reviewer', 'write', 'burnt-exe'), true);
  assert.equal(assertEligibleReviewer('security-reviewer', 'maintain', 'burnt-exe'), true);
  assert.throws(() => assertEligibleReviewer('burnt-exe', 'admin', 'burnt-exe'));
  assert.throws(() => assertEligibleReviewer('reader', 'read', 'burnt-exe'));
  assert.throws(() => assertEligibleReviewer('', 'write', 'burnt-exe'));
});

test('live activation audit detects missing, disabled, or weakened rulesets', () => {
  const live = structuredClone(policy);
  live.id = 123;
  assert.equal(evaluateLiveRuleset(live, policy), true);
  assert.equal(evaluateLiveRuleset(null, policy), false);
  live.enforcement = 'evaluate';
  assert.equal(evaluateLiveRuleset(live, policy), false);
  live.enforcement = 'active';
  live.rules.find(r => r.type === 'required_status_checks').parameters.required_status_checks = [{context:'validate'}];
  assert.equal(evaluateLiveRuleset(live, policy), false);
  live.rules = structuredClone(policy.rules);
  live.rules = live.rules.filter(r => r.type !== 'deletion');
  assert.equal(evaluateLiveRuleset(live, policy), false);
});

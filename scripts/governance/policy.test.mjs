import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { assertPolicy, assertEligibleReviewer, evaluateLiveRuleset, REQUIRED_CHECKS, listAllRulesets } from './policy.mjs';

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
  assert.deepEqual(REQUIRED_CHECKS, ['validate', 'reseller-policy', 'brand-quality / brand-pilot']);
  for (const path of ['site-quality.yml', 'reseller-tests.yml', 'brand-quality-pilot.yml']) {
    const text = workflow(path);
    assert.match(text, /^  pull_request:\s*$/m, path + ' must run on every PR');
    const block = text.split(/^  pull_request:\s*$/m)[1]?.split(/^\S|^  [A-Za-z_]+:/m)[0] || '';
    assert.doesNotMatch(block, /\b(paths|branches|paths-ignore|branches-ignore):/, path + ' cannot use filters');
  }
  assert.ok(policy.rules.find(r => r.type === 'required_status_checks').parameters.required_status_checks.every(c => c.integration_id === 15368));
  assert.ok(!REQUIRED_CHECKS.includes('browser'), 'Path-filtered browser workflow cannot be globally required');
  assert.match(workflow('licensing-browser.yml'), /paths:/, 'Browser tests remain conditional');
  assert.match(workflow('reseller-tests.yml'), /^  reseller-policy:\s*$/m,
    'Required reseller context must be a dedicated, uniquely named job.');
  assert.doesNotMatch(workflow('reseller-tests.yml'), /^  test:\s*$/m,
    'Generic test context collides with technology assessment workflow.');
  assert.match(workflow('technology-assessment-tests.yml'), /^  test:\s*$/m,
    'Control test must continue detecting the other test job.');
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

test('redacted, absent, or nonempty live bypass actors always fail verification', () => {
  const live = structuredClone(policy);
  assert.equal(evaluateLiveRuleset(live, policy), true, 'Explicitly empty actor list is verifiable.');
  delete live.bypass_actors;
  assert.equal(evaluateLiveRuleset(live, policy), false, 'Missing property cannot be treated as zero actors.');
  live.bypass_actors = null;
  assert.equal(evaluateLiveRuleset(live, policy), false, 'Redacted null cannot verify a no-bypass policy.');
  live.bypass_actors = [{ actor_id: 123, actor_type: 'RepositoryRole', bypass_mode: 'always' }];
  assert.equal(evaluateLiveRuleset(live, policy), false, 'Actual bypass must not pass.');
});

test('ruleset pagination finds a later-page namesake and sends correct page size', async () => {
  const first = Array.from({length: 100}, (_, i) => ({id: i + 1, name: 'other-' + i}));
  const expected = {id: 101, name: policy.name};
  const calls = [];
  const found = await listAllRulesets(async (page, size) => {
    calls.push([page, size]);
    return page === 1 ? first : [expected];
  });
  assert.deepEqual(calls, [[1, 100], [2, 100]]);
  assert.equal(found.length, 101);
  assert.deepEqual(found.filter(r => r.name === policy.name), [expected]);
});

test('ruleset pagination refuses incomplete, duplicated or invalid listings', async () => {
  const full = Array.from({length: 100}, (_, i) => ({id: i + 1, name: 'rule-' + i}));
  await assert.rejects(() => listAllRulesets(async (page) =>
    Array.from({length: 100}, (_, i) => ({id: (page - 1) * 100 + i + 1, name: 'rule-' + page + '-' + i})),
    {maxPages: 2}), /pagination limit/);
  await assert.rejects(() => listAllRulesets(async (page) =>
    page === 1 ? full : [{id: 100, name: 'duplicated'}]), /Duplicate ruleset ID/);
  await assert.rejects(() => listAllRulesets(async () => ({message: 'error'})), /must be an array/);
  await assert.rejects(() => listAllRulesets(async () => [{id: 'not-an-integer', name: 'invalid'}]),
    /invalid entry/);
  await assert.rejects(() => listAllRulesets(async () => [], {pageSize: 101}), /Invalid ruleset page size/);
});

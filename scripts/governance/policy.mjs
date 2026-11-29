import assert from 'node:assert/strict';

export const REPOSITORY = 'skunkworks-africa/www';
export const REQUIRED_CHECKS = Object.freeze(['validate', 'test', 'brand-quality / brand-pilot']);
const RULE_TYPES = ['deletion', 'non_fast_forward', 'pull_request', 'required_status_checks'];
const permissions = new Set(['write', 'maintain', 'admin']);

export function assertEligibleReviewer(reviewer, permission, actor) {
  assert.ok(typeof reviewer === 'string' && /^[A-Za-z0-9-]{1,39}$/.test(reviewer), 'A GitHub reviewer login is required.');
  assert.ok(typeof actor === 'string' && actor.length > 0, 'Authenticated GitHub actor is required.');
  assert.notEqual(reviewer.toLowerCase(), actor.toLowerCase(), 'PR author/admin cannot approve their own PR.');
  assert.ok(permissions.has(permission), 'Reviewer must have independent write, maintain or admin permission.');
  return true;
}

export function assertPolicy(policy) {
  assert.equal(policy.name, 'main — quality and review gate');
  assert.equal(policy.target, 'branch');
  assert.equal(policy.enforcement, 'active');
  assert.deepEqual(policy.bypass_actors, [], 'Do not configure bypass accounts without explicit documented approval.');
  assert.deepEqual(policy.conditions?.ref_name, { include: ['refs/heads/main'], exclude: [] });
  assert.deepEqual((policy.rules || []).map(r => r.type).sort(), RULE_TYPES.slice().sort());
  const pr = policy.rules.find(r => r.type === 'pull_request').parameters;
  assert.equal(pr.required_approving_review_count, 1);
  assert.equal(pr.require_last_push_approval, true);
  assert.equal(pr.dismiss_stale_reviews_on_push, true);
  assert.equal(pr.required_review_thread_resolution, true);
  assert.ok(Array.isArray(pr.allowed_merge_methods) && pr.allowed_merge_methods.length > 0);
  const checks = policy.rules.find(r => r.type === 'required_status_checks').parameters;
  assert.equal(checks.strict_required_status_checks_policy, true);
  assert.deepEqual(checks.required_status_checks.map(c => c.context).sort(), REQUIRED_CHECKS.slice().sort());
  assert.ok(checks.required_status_checks.every(c => c.integration_id === 15368), 'Required checks must originate from GitHub Actions app 15368.');
  return true;
}

export function evaluateLiveRuleset(live, desired) {
  assertPolicy(desired);
  if (!live || live.enforcement !== 'active' || live.target !== desired.target) return false;
  if (JSON.stringify((live.conditions?.ref_name?.include || []).slice().sort()) !== JSON.stringify(['refs/heads/main']) ||
      (live.conditions?.ref_name?.exclude || []).length !== 0) return false;
  if ((live.bypass_actors || []).length !== 0) return false;
  if ((live.rules || []).length !== desired.rules.length) return false;
  const lookup = new Map(live.rules.map(rule => [rule.type, rule.parameters || {}]));
  for (const rule of desired.rules) {
    const params = lookup.get(rule.type);
    if (!params) return false;
    if (rule.type === 'pull_request') {
      for (const key of ['required_approving_review_count','require_last_push_approval','dismiss_stale_reviews_on_push','required_review_thread_resolution']) {
        if (params[key] !== rule.parameters[key]) return false;
      }
      if (!Array.isArray(params.allowed_merge_methods) ||
          !rule.parameters.allowed_merge_methods.every(m => params.allowed_merge_methods.includes(m))) return false;
    }
    if (rule.type === 'required_status_checks') {
      if (params.strict_required_status_checks_policy !== true) return false;
      if (!(params.required_status_checks || []).every(check => check.integration_id === 15368)) return false;
      if (JSON.stringify((params.required_status_checks || []).map(c => c.context).sort()) !==
          JSON.stringify(REQUIRED_CHECKS.slice().sort())) return false;
    }
  }
  return true;
}

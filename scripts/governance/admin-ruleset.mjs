#!/usr/bin/env node
/**
 * Admin-only bootstrap. No token is stored in this repository.
 * Usage:
 *   node scripts/governance/admin-ruleset.mjs audit
 *   GH_TOKEN=... node scripts/governance/admin-ruleset.mjs plan --reviewer OTHER_WRITER
 *   GH_TOKEN=... node scripts/governance/admin-ruleset.mjs apply --reviewer OTHER_WRITER \
 *     --confirm-repo skunkworks-africa/www --confirm-reviewer-engaged
 */
import { readFileSync } from 'node:fs';
import { REPOSITORY, REQUIRED_CHECKS, assertEligibleReviewer, assertPolicy, evaluateLiveRuleset, listAllRulesets } from './policy.mjs';

const policy = JSON.parse(readFileSync(new URL('../../governance/main.ruleset.json', import.meta.url), 'utf8'));
const command = process.argv[2] || 'audit';
const flag = name => {
  const index = process.argv.indexOf(name);
  return index < 0 ? undefined : process.argv[index + 1];
};
const token = process.env.GH_TOKEN || '';
const base = '/repos/' + REPOSITORY;
const output = value => process.stdout.write(JSON.stringify(value, null, 2) + '\n');

async function api(method, path, data) {
  const response = await fetch('https://api.github.com' + path, {
    method,
    headers: {
      'Accept': 'application/vnd.github+json',
      'Content-Type': 'application/json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'skunkworks-governance',
      ...(token ? { Authorization: 'Bearer ' + token } : {})
    },
    ...(data ? { body: JSON.stringify(data) } : {})
  });
  if (!response.ok) throw new Error(method + ' ' + path + ': HTTP ' + response.status + ' (check permissions and response in GitHub)');
  return response.json();
}

async function main() {
  assertPolicy(policy);
  if (!['audit','plan','apply'].includes(command)) throw new Error('Expected audit, plan, or apply.');
  const items = await listAllRulesets((page, perPage) =>
    api('GET', base + '/rulesets?includes_parents=true&per_page=' + perPage + '&page=' + page));
  const matches = items.filter(item => item.name === policy.name);
  if (matches.length > 1) throw new Error('Duplicate matching ruleset names; reconcile manually.');
  const existing = matches[0];
  if (existing && existing.source_type && existing.source_type !== 'Repository') {
    throw new Error('An inherited organisation ruleset has the same name; reconcile with the owner.');
  }
  const live = existing ? await api('GET', base + '/rulesets/' + existing.id) : null;
  const enforced = evaluateLiveRuleset(live, policy);
  if (command === 'audit') {
    output({ repository: REPOSITORY, enforced, ruleset_id: live?.id || null,
      ruleset_url: live?.id ? 'https://github.com/' + REPOSITORY + '/settings/rules/' + live.id : null,
      required_checks: REQUIRED_CHECKS, evaluation: enforced ? 'verified-active' : 'NOT VERIFIED ACTIVE',
      bypass_visibility: live ? (Array.isArray(live.bypass_actors) ? 'returned' : 'REDACTED_OR_MISSING') : 'no_ruleset',
      detail: live && !Array.isArray(live.bypass_actors) ? 'GitHub omitted bypass_actors; rerun with sufficient administrator permission.' : undefined });
    if (!enforced) process.exitCode = 2;
    return;
  }
  if (!token) throw new Error('GH_TOKEN with repository Administration:write is required; do not paste it into an issue or PR.');
  const reviewer = flag('--reviewer');
  if (!reviewer) throw new Error('Specify --reviewer GitHub-login for an independent eligible collaborator.');
  const actor = await api('GET', '/user');
  const collaborator = await api('GET', base + '/collaborators/' + encodeURIComponent(reviewer) + '/permission');
  assertEligibleReviewer(reviewer, collaborator.permission, actor.login);
  if (existing && !enforced) throw new Error('A namesake ruleset exists but differs from policy; manual reconciliation required.');
  if (command === 'plan') {
    output({ action: enforced ? 'no-change' : 'create', repository: REPOSITORY, actor: actor.login, eligible_reviewer: reviewer,
      reviewer_permission: collaborator.permission, enforcement: 'active', required_checks: REQUIRED_CHECKS, bypass_actors: [] });
    return;
  }
  if (flag('--confirm-repo') !== REPOSITORY || !process.argv.includes('--confirm-reviewer-engaged')) {
    throw new Error('Activation requires --confirm-repo ' + REPOSITORY + ' and --confirm-reviewer-engaged.');
  }
  const created = existing ? live : await api('POST', base + '/rulesets', policy);
  const verified = await api('GET', base + '/rulesets/' + created.id);
  if (!evaluateLiveRuleset(verified, policy)) throw new Error('Ruleset is not verified active after the API action.');
  const ruleUrl = 'https://github.com/' + REPOSITORY + '/settings/rules/' + created.id;
  output({ action: existing ? 'verified-existing' : 'created', ruleset_url: ruleUrl,
    ruleset_id: created.id, enforcement: verified.enforcement, reviewer: reviewer,
    reviewer_permission: collaborator.permission, required_checks: REQUIRED_CHECKS });
  // Issue commenting is best effort: a token with Administration:write may not include Issues:write.
  try {
    await api('POST', base + '/issues/128/comments', {
      body: 'Ruleset activation evidence: ' + ruleUrl + '\nEnforcement: active (confirmed by API re-read).\n'
        + 'Reviewer eligible for approvals: @' + reviewer + ' (' + collaborator.permission + ', confirmed by GitHub).\n'
        + 'Required checks: ' + REQUIRED_CHECKS.join(', ') + '.\nBypass actors: none.\n'
        + 'Negative/positive merge and push-protection acceptance tests remain outstanding until separately evidenced.'
    });
  } catch (_) {
    process.stderr.write('Ruleset is active; issue comment was not posted (Issues:write may be missing). Record evidence manually.\n');
  }
}

main().catch(error => {
  process.stderr.write('Governance administration stopped: ' + error.message + '\n');
  process.exitCode = 1;
});

# Main branch governance: Skunkworks Africa

## Scope and accountable owner

Repository: https://github.com/skunkworks-africa/www
Tracking issue: https://github.com/skunkworks-africa/www/issues/128
Desired policy: governance/main.ruleset.json
Admin utility: scripts/governance/admin-ruleset.mjs

Accountable role: **Skunkworks Africa GitHub organisation administrator**. Issue #128 must record a named administrator and an independent human reviewer before activation. A GitHub-connected assistant can commit the desired policy to a review branch, but cannot grant its own repository Administration:write access.

Committing a ruleset JSON file **does not create or activate** a GitHub ruleset. Actual enforcement must be verified against the GitHub rulesets API. The ruleset-list operation must paginate every page, including inherited rulesets; otherwise a matching policy can be missed. GitHub can omit `bypass_actors` for insufficiently privileged readers: an audit with a missing or redacted bypass list **must fail closed**, never claim no bypasses. CI passing by itself does not block direct pushes or merges.

## Activation preflight

1. Confirm a second human GitHub account with write, maintain, or admin permission on this repository, distinct from the actor opening the PR; confirm that person has accepted the reviewer responsibility and is available.
2. A repository administrator must have a securely stored, short-lived GH_TOKEN with repository Administration:write. Issue writing is optional for the evidence comment. Never paste credentials in an issue, pull request, chat or log.
3. Check existing branch rulesets and inherited organisation policy. Do not overwrite unknown or drifted rules.
4. Confirm each mandatory GitHub Actions check runs for every PR: validate, reseller-policy and brand-quality / brand-pilot, all pinned to GitHub Actions app ID 15368. Keep the required-check list in the JSON policy consistent with CI.
5. The required reseller job is named `reseller-policy` to avoid colliding with `Technology assessment tests / test`. Do not rename a required job context without updating the active ruleset during a controlled migration. Duplicate job names across workflows create ambiguous required-check results. Do not make the licensing browser job globally required while its workflow has path filters. Do not require Pages publication jobs (build, deploy or notify): those run after merging to main.
6. Confirm two named administrators can execute the emergency recovery process.

## Admin workstation commands

Run from repository root, with GH_TOKEN granting sufficient administration permission to see the full `bypass_actors` list and loaded using the administrator's credential manager (not placed literally in the terminal command or history):

    node --test scripts/governance/policy.test.mjs
    node scripts/governance/admin-ruleset.mjs audit
    node scripts/governance/admin-ruleset.mjs plan --reviewer INDEPENDENT_GITHUB_LOGIN
    node scripts/governance/admin-ruleset.mjs apply --reviewer INDEPENDENT_GITHUB_LOGIN --confirm-repo skunkworks-africa/www --confirm-reviewer-engaged
    node scripts/governance/admin-ruleset.mjs audit

Audit exits with code 2 while enforcement is not verified active; this is expected before deployment. Plan performs read-only GitHub checks. Apply requires explicit confirmation of target repository and engaged reviewer; it confirms authenticated actor identity and GitHub reviewer write permissions, then creates the ruleset only if no conflicting namesake ruleset exists. It re-reads the ruleset for verification. If the token has issue-writing permission it posts activation evidence to #128.

Desired enforcement: active on refs/heads/main; no bypass actors; require PRs with one independent approval of latest push, dismiss stale approvals and resolve all conversations; strict required checks validate, test, brand-quality / brand-pilot; forbid non-fast-forward force pushes and deletions. The pull_request rule blocks unreviewed direct pushes without an extra update rule that might block normal merges.

## Controlled acceptance tests — complete after activation only

Never delete or force-push main to test rules. Use only synthetic, disposable PR branches and non-application files.

| Acceptance criterion | Safe verification | Evidence to record in #128 |
| --- | --- | --- |
| Independent reviewer exists | Check reviewer permission and direct agreement to review | Reviewer GitHub handle, role, confirmation and timestamp |
| Active rule targets main | Read-back audit of named ruleset | Rule URL and active enforcement, exact checks and bypass configuration |
| Unapproved PR blocked | Open a harmless docs-only test PR, do not request approval yet, inspect merge box | PR URL and GitHub blocked status requiring review |
| Failing required check blocked | In a separate disposable PR branch introduce a deliberate CI failure, inspect checks and merge box without merging | Failing check run and merge-block evidence |
| Passing approved PR can merge | Independently approved docs-only PR with all required jobs green | PR and merge event URLs, no application files changed |
| Direct push blocked | Inspect active PR-required rule and rule-suite evidence showing a rejected direct update | Rule-suite evaluation (do not perform production push) |
| Force push blocked | Inspect active non_fast_forward rule and rule-suite evidence | Rule-suite evaluation and rule payload; no destructive test |
| Branch deletion blocked | Inspect active deletion rule and rule-suite evidence | Rule-suite evaluation and rule payload; no destructive test |
| Emergency access reviewed | Review incident runbook with owner and independent approver | Named approvers, approved process and audit location |

GitHub rule-suite API: GET /repos/skunkworks-africa/www/rulesets/rule-suites (requires Administration:read). Rule Insights may provide read-only evidence of passed, failed, or bypassed rule evaluation. Merely finding rules in policy JSON is not sufficient proof that destructive updates are blocked in production.

## Emergency / break-glass operations

There are **no standing bypass identities**. Two named organisation administrators must review any exceptional action. They document an incident ID, risk, scope, the reason a normal PR cannot work, time-bounded access, approvers and rollback procedure in an access-restricted internal system. Prefer a one-off PR-only bypass (if available and authorised) instead of turning off the whole ruleset. If temporary disabling is unavoidable, it must receive independent approval; record the exact time and actor, monitor the change, restore enforcement immediately, re-run an audit and document a post-incident review. Do not record keys, credentials or customer data in public repository issues.

## Release criteria

Do not mark issue #128 complete until the live ruleset is active and all acceptance tests have independent evidence. A validated policy PR is implementation preparation, **not** deployment of branch protection. Activating without a second eligible reviewer may lock the organisation out of routine merges.

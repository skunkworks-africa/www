# Read-only IBM intake deployment preflight

Reconstructed on current main after the earlier local-only checkout became unavailable. No runtime handler or public form changes. No provisioning, deployment, setting updates, live submissions or destructive cleanup.

## Run local synthetic acceptance

From `edge/ibm-form-intake`, on Node 22+:

```sh
npm ci --ignore-scripts
npm test
node preflight/acceptance.mjs reports/synthetic-acceptance.json
node preflight/preflight.mjs offline preflight/target.example.json preflight/evidence.example.json reports/readiness.json
```

Offline preflight deliberately returns exit 2 (BLOCKED); example selectors are synthetic. Acceptance returns 0 only if every test suite passes, otherwise 1. It emits suite names/statuses, not raw test output. The integration test uses the real signed gateway verifier, handler and Dataverse adapter with synthetic credentials and in-memory conditional-create storage. It verifies consent, a response lost after commit, concurrent same-key retries, conflict preservation and the disabled gate. Existing tests cover token claims/signatures, validation, form mapping, streams, compression and storage failures. None prove live Azure behaviour.

## Inspect an explicitly verified Azure target

Copy examples to `target.private.json` and `evidence.private.json` within this directory; these filenames are ignored by git. Resolve the conflicting subscription GUIDs in the operator CONFIGURATION.md and BOOTSTRAP.md with the account owner. Do not infer the target from repository defaults, M365 permissions or the current CLI default subscription.

```sh
node preflight/preflight.mjs inspect preflight/target.private.json preflight/evidence.private.json reports/readiness.json
```

An existing authorised Azure CLI login with read permissions is required. The script never logs in or switches accounts. It calls only account show, functionapp show, appservice plan show and apim show with an explicit subscription and fixed output projections. Account mismatch aborts before resource reads. Plan IDs must belong to that subscription. No app-setting listing, keys, tokens, credential acquisition or arbitrary REST are used. Raw responses remain in memory. Failed inspections replace an old report with sanitised BLOCKED output; filesystem write failures return 2 and must never be treated as success. Reports use atomic replacement and private file permissions.

Target assumptions: dedicated Function and APIM in the same resource group/subscription; system-assigned APIM identity, matching the supplied policy; runtime may have user-assigned identities. All attached runtime identities are checked against the gateway and the operator/reseller exclusion inventory. Reviewers must verify inventory completeness and actual runtime identity selection. A different architecture needs an explicit reviewed adaptation.

## Evidence that inspection cannot establish

The exported `reviews` list is the authoritative checklist of 30 required reviews. Every entry must have this structure, bound at the document level to the exact Function resource ID and tenant:

```json
{
  "targetResourceId": "/subscriptions/VERIFIED/resourceGroups/VERIFIED/providers/Microsoft.Web/sites/VERIFIED",
  "tenant": "VERIFIED-TENANT-GUID",
  "reviews": {
    "collectionDisabled": {
      "result": "pass",
      "observedAt": "2026-11-29T12:00:00Z",
      "reviewer": "Accountable reviewer",
      "evidenceReference": "Private register entry with independently verified evidence"
    }
  }
}
```

Missing, future or older-than-24-hour evidence blocks readiness. Reviewer assertions are not cryptographic attestations: inspect the referenced evidence independently. Even a complete report says EVIDENCE_COMPLETE_PENDING_RELEASE_REVIEW and collectionMayBeEnabled:false.

| Area | Required independent evidence |
| --- | --- |
| Target/identity | Resolved subscription conflict; Azure permissions; dedicated API audience/app; complete operator/reseller exclusions; policy administrator scope; actual selected runtime identity. |
| Hosting | Supported plan and Node; Functions 4.28+ startup/streaming; identity host storage; HTTPS/network isolation; body limit 131072; exact settings; IBM_INTAKE_ENABLED=false. |
| Gateway | Compiled and inherited policies; fixed HTTPS backend/audience; alternate ingress restriction; actual client IP; counter scope; rate-limit 429 and quota 403 before storage; costs separately approved. |
| Dataverse | Real entity set/unique columns; standard table, not virtual/elastic; caller GUIDs; reference >=40, digest >=64; multiline maximum canonical multibyte payload; UTC timestamp; runtime app user; conditional-create/read privileges without System Administrator; staff ownership/access; no anonymous exposure. |
| Privacy/operations | Approved online notice/version/origins; retention/test-record process; no body/bearer diagnostics; metrics/alerts; rollback; live disabled/no-write and staging authentication, validation, concurrency and lost-response evidence. |

The supplied rate-limit-by-key and quota-by-key policy excludes APIM Consumption. This inspector permits only the classic tiers documented for quota-by-key, failing closed on v2/unknown tiers. Developer compatibility is not a production recommendation. Rate limiting returns 429; quota exhaustion returns 403 with Retry-After, distinct from origin-denial 403. Correlate gateway policy evidence with the observed status.

References: [deployment procedure](../docs/DEPLOYMENT.md), [Microsoft rate-limit-by-key](https://learn.microsoft.com/en-us/azure/api-management/rate-limit-by-key-policy), [Microsoft quota-by-key](https://learn.microsoft.com/en-us/azure/api-management/quota-by-key-policy).

Live POST/load/failure-injection/enablement requires a separately authorised staging change. This harness has no such mode and no cleanup command. LinkedIn/Clay enrichment is outside deployment validation; no customer lookup or external message is needed. Dataverse access was unavailable during authoring, so schema and effective privileges remain unverified.

## Continuous integration

`IBM intake synthetic acceptance` runs Node 22 and 24 tests for intake/form changes on pull requests and this review branch, with read-only repository permissions and no Azure/OIDC credentials. It checks function syntax, runs the test suites, generates sanitised synthetic reports, and asserts that missing evidence exits 2 and keeps every independent review blocked. Artifacts contain only the two generated JSON reports and expire after 14 days. A passing CI run proves local synthetic behaviour, not deployment readiness. No deployment job is included.

Report destinations that resolve to either input file are rejected before writing, including relative-path and symbolic-link aliases. Keep private evidence outside CI and out of artifacts.

# IBM intake live discovery — 30 November 2026

Readiness: **BLOCKED**. This report records browser-observed Azure inventory, not a successful CLI preflight or live acceptance run. It intentionally excludes tenant/subscription GUIDs, account identifiers, resource identifiers, customer records and credentials.

## Verified implementation

PR #132 merged into main on 30 November 2026 at 06:04:14 UTC (08:04:14 SAST). Merge commit: f75263f1481c4a856c44b77e6fb6469cdf45eb06. Head tested by CI: e339883a845bd2f221234d491749b9ea225b0927.

GitHub Actions run 46363644886 completed successfully. Both IBM intake / Node 22 and IBM intake / Node 24 jobs passed dependency installation, function syntax, tests, synthetic acceptance, expected offline BLOCKED verification and sanitised artifact upload. Brand quality, reseller policy and website validation runs for this PR also completed successfully. Passing CI does not establish live hosting or data controls.

## Read-only Azure observations

An existing authenticated session allowed portal inspection without credential entry or permission changes.

| Check | Observation | Implication |
| --- | --- | --- |
| Directory | The same organisational directory contains both historical subscriptions. | Tenant presence is observed; no target selection is inferred. |
| Subscription inventory | Both subscriptions referenced by historical documentation are listed Active; 2 of 2 shown. The portal displays Account admin for the current session. | Neither reference is merely an obsolete/nonexistent subscription. Portal role text does not prove every required deployment/data permission. |
| Function inventory | All subscription, resource group and location filters; 4 of 4 Function Apps shown. Existing workloads are referrals, operator and two Academy portal apps, all in South Africa North. No dedicated IBM intake app was identified. | No concrete dedicated IBM hosting target is available from the visible inventory. Do not deploy over an unrelated workload. |
| Gateway inventory | API Management list with all subscription/resource group/location filters shows 0 of 0 services. | No existing APIM instance was available to validate tier, policy, gateway identity or counters. |

Scope is limited to resources visible to the authenticated session in the selected directory and portal inventory. Absence from this view is not a claim about inaccessible subscriptions, other directories or an alternative ingress service. No application settings, tokens, keys, customer payloads or diagnostic bodies were inspected.

## Outstanding controls

- Accountable owner must select the intended subscription and dedicated IBM resource group/app, rather than adopt historical defaults.
- A dedicated host and reviewed compatible ingress must be designed/approved before provisioning. Function Flex Consumption and APIM Consumption are different products: existing Function plan types do not prove APIM policy compatibility.
- Dedicated runtime/gateway identities, audience, complete operator/reseller exclusions and effective least privileges remain unverified.
- Dataverse environment/table metadata, application user, size limits, ownership, permissions and privacy/retention/diagnostic controls remain unverified.
- Live disabled/no-write, authentication, abuse-counter, idempotency, conflict, failure-recovery and maximum-payload acceptance has not run.

No resource was provisioned or modified, no production deployment occurred, no intake flag was enabled and no submission was sent. The original prohibition on provisioning remains in effect. This discovery report cannot be used to mark the harness's independent evidence reviews as passed.

## Next implementation boundary

Prepare a separately reviewed, disabled staging infrastructure specification with explicit subscription, hosting/ingress choice, identity boundaries, Dataverse mapping and cost review. Do not execute provisioning or activation under the current authorisation. The immediate user decision is which of the two active subscriptions should own the isolated IBM staging workload.

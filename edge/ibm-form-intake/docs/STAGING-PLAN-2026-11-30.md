# IBM assessment intake — disabled staging specification

Status: **PLANNED / NOT PROVISIONED / COLLECTION DISABLED**.

## Target decision

On 30 November 2026 the user selected **Microsoft Azure Sponsorship 53e9** for IBM staging. Its subscription ID, previously observed in the authenticated Azure inventory, is `840b337e-4a5d-49d9-9739-b7055e1153e9`.

This resolves the subscription choice for this workload only. It does not change the target of existing operator, Academy, reseller or ZERO services. Verify the tenant/subscription association again during any later authenticated inspection. Keep detailed resource/principal identifiers in private preflight files rather than reports.

The selection authorises planning, not provisioning, production deployment or intake activation. Original no-provisioning/no-production-change restrictions remain in force.

## Proposed resource boundary

Names below are proposals, not observed resources or availability guarantees.

| Component | Proposed specification | Outstanding gate |
| --- | --- | --- |
| Resource group | `rg-skunkworks-ibm-intake-staging` in the selected subscription | Region/cost and eventual provisioning approval |
| Region | South Africa North, consistent with the observed existing local hosting | Confirm service availability, residency and Dataverse alignment |
| Function App | `func-skunkworks-ibm-intake-staging`; dedicated package deployment | Global name availability and supported plan/runtime |
| Runtime | Node 22 on Functions v4; streaming-capable host >=4.28; HTTPS only; body limit 131072 | Revalidate support at implementation time and verify real host startup |
| Hosting plan | Dedicated IBM staging plan; evaluate Functions Flex Consumption | Cost, regional availability, network and identity-host-storage compatibility; no plan selected merely from existing workloads |
| Host storage | Dedicated private storage with identity-based host access | Verify selected plan's documented storage requirements and least-privilege roles; no guessed settings |
| Runtime identity | Dedicated user-assigned identity for deterministic Dataverse identity selection | Actual client/object IDs, host-storage scope and Dataverse application user |
| Gateway | Dedicated APIM resource, proposed name `apim-skunkworks-ibm-staging` | Tier decision, cost and provisioning approval |
| Gateway identity | Dedicated APIM system-assigned identity, as used by supplied template | Actual tenant/client/object IDs and dedicated backend API audience |
| Monitoring | Status/error/rate metrics, operational alerts | Explicit zero request/response body and bearer capture; retention review |

Do not deploy over, attach broad permissions from, or reuse the operator, referral, reseller, ZERO or Academy portal applications. Inventory all excluded identity principals before completing the private target file.

## Gateway decision

Keep the supplied policy as the baseline: exact allowed origins, fixed backend origin/audience, gateway-managed identity, per-IP and service rate limits, daily quota, no redirects and no response caching. The documented preflight rejects APIM Consumption and permits only the classic tiers supported by the current quota policy. Revalidate policy support before procurement.

For staging, price a compatible classic Developer tier as an evaluation option; it is not an approved SKU or a production recommendation. Compare with a separately reviewed Microsoft ingress design if ongoing gateway cost is disproportionate. An alternative must demonstrate equivalent authentication, abuse controls, counter scope and bypass prevention before replacing the policy. Do not silently remove quota/rate controls to fit a cheaper tier. Functions Flex Consumption is a separate product from APIM Consumption.

Cost review must itemise APIM, Function compute, storage/transactions, monitoring ingestion/retention, network egress/private networking, and Dataverse capacity/licensing. No amount, sponsorship coverage or free entitlement is assumed. Record a monthly estimate, approval owner and budget ceiling before any provisioning action.

## Configuration contract

Use the existing `app-settings.template.json`; do not change it to enable collection. Preserve `IBM_INTAKE_ENABLED=false`, `FUNCTIONS_WORKER_RUNTIME=node`, `FUNCTIONS_EXTENSION_VERSION=~4` and `FUNCTIONS_REQUEST_BODY_SIZE_LIMIT=131072`.

Fill gateway tenant/client/object IDs, dedicated API audience, runtime managed-identity client ID, exact approved staging origins, privacy version and Dataverse logical mappings only from verified evidence. No wildcard origins, operator credentials, publish profiles or client secrets. An isolated deployment principal/OIDC environment is a later reviewed change, scoped to this app; the synthetic CI workflow needs no cloud credentials.

## Dataverse and privacy prerequisites

The IBM Dataverse target remains **UNSELECTED**. A Dynamics environment selected for Jobs or other projects is not implicit authorisation to use that environment for IBM staging.

Require a dedicated standard table supporting caller-supplied UUID primary IDs and conditional create. Discover actual entity-set/column names; reference text >=40 characters, digest >=64 ASCII characters, multiline canonical payload capacity validated with maximum multibyte input, and server UTC timestamp semantics. Confirm the runtime application user, conditional-create/retry-read privileges, staff/team ownership, absence of anonymous access and no broad System Administrator role.

Approve the online notice/version, exact origins, data minimisation, retention/deletion and synthetic-record handling. Local-preview acknowledgement cannot stand in for online consent. Leave customer intake disconnected until those controls and live acceptance are independently verified.

## Sequenced implementation gates

1. **Completed:** User selected Sponsorship 53e9; preflight/synthetic CI merged in PR #132; Node 22/24 CI passed.
2. **Planning:** Confirm region, choose a staging Dataverse environment, price compatible hosting/ingress, and specify dedicated identities/network controls.
3. **Reviewable implementation:** Prepare target-specific IaC and configuration with collection disabled; compile and test offline; review the cost and resource diff. Do not run deployment or resource-creation commands under current authorisation.
4. **Separate approval:** Provision only the approved staging resources after the user authorises that concrete change and cost.
5. **Read-only inspection:** Populate private selectors with real identifiers; run preflight and preserve missing reviews as BLOCKED.
6. **Separately authorised live acceptance:** Synthetic-only staging tests, including disabled no-write, exact gateway claims, input rejection, rate 429/quota 403, duplicate/conflict/lost-response behaviour, max payload and diagnostic privacy. No destructive automatic cleanup.
7. **Separate release review:** Production design and public-form activation are outside this staging plan. Passing local or staging tests never authorises production collection automatically.

## Validation of this change

Documentation-only change, checked against the existing settings template and observed subscription selection. Proposed resource names/regions/SKUs are explicitly distinguished from deployed resources. No infrastructure compiled or provisioned, no Dataverse writes, no live submissions, no collection enablement and no production modifications.

# Skunkworks Forms MCP

This is a Streamable HTTP MCP server for the existing Skunkworks Forms intake service. It accepts `submit_form_enquiry` only from an allowlisted user with a valid Microsoft Entra access token and the delegated `Forms.Submit` scope. It forwards consented submissions to the existing Forms intake using the caller's idempotency key. The upstream URL is fixed in code. No customer payloads or secrets are logged.

## Status

The server was deployed in South Africa North on 12 December 2026 to subscription `9f19b7fc-4a54-4c11-8cea-239dcf3392a4` and resource group `rg-skunkworks-forms-mcp-prod`. Live checks passed for health, rejection of unauthenticated requests, delegated Entra sign-in, MCP initialisation and tool discovery. An authorised `submit_form_enquiry` call saved synthetic record `SWF-261212-41613555`; an identical retry returned the same reference with `duplicate: true`, and changed details with the same key were rejected. See [live verification](docs/live-verification-2026-12-12.md). The current tool supports submission, not reading or managing existing submissions. Forms data stays in the existing Forms database. A disabled-by-default public relay verifies the fixed website origins, contact consent, an explicit form-type allowlist and a server-side Turnstile challenge. Per-replica request limits are defence in depth. Shared edge rate limiting and per-form visitor confirmation are still needed before enabling public intake. Existing email-draft flows are not connected to this service yet.

## Configuration

The service requires `ENTRA_TENANT_ID`, `ENTRA_AUDIENCE`, `ENTRA_ALLOWED_USER_IDS`, `MCP_RESOURCE_URL`, `FORMS_INTAKE_KEY`, and `SITES_ACCESS_TOKEN`. The latter two are secrets and must be supplied by a secure runtime configuration. `ENTRA_ALLOWED_USER_IDS` is a comma-separated allowlist of authorised user object IDs in the configured tenant. Never place secrets in browser code, logs or version control. An app registration must expose and grant `Forms.Submit`, and its actual audience and token issuer must be tested against the selected tenant. `MCP_RESOURCE_URL` must be the canonical HTTPS URL ending in `/mcp`. The owner approved preauthorisation of the Microsoft Azure CLI client for this scope, and that client was verified live. OAuth registration and discovery interoperability with other MCP clients remain unverified.

Run `npm ci --ignore-scripts` and `npm test`. `/health/live` is process liveness and `/health/ready` returns 503 while required configuration is absent. Tests use synthetic data and a simulated upstream. They do not establish live Forms access or Azure authorization.

## Deployment and integration work remaining

- Verify the intended production MCP client; Azure CLI delegated access and a synthetic record with idempotent retry are verified. Verify image vulnerability scanning and operational alerting.
- Add enforced edge rate limiting to the public relay, map each public form's existing fields and explicit consent, preserve its fallback and test successful persistence and failure handling. Recruitment and reseller records require their own reviewed data and access controls.
- Add approved read/update operations with scoped authorization if operators need to manage the work queue from MCP. The existing workspace APIs currently require an authorised Sites user and are not automatically accessible to this server.

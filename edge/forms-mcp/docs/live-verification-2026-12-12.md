# Live Forms MCP verification

Verified on 12 December 2026 against the deployed service in subscription `9f19b7fc-4a54-4c11-8cea-239dcf3392a4`, resource group `rg-skunkworks-forms-mcp-prod`, South Africa North.

- Revision: `skunkworks-forms-mcp--0000002`.
- Image digest: `sha256:e03685f59ffa33fadf603ed8c15b4982e827968c860cb67ef799a57ec810d3d8`.
- Endpoint: `https://skunkworks-forms-mcp.salmonocean-d923eb83.southafricanorth.azurecontainerapps.io/mcp`.
- Entra application: `22e4d548-c39c-4bb8-8cb0-cd440bb87db4`, Digital tenant `338a8916-80d9-467c-a94a-7f61d04ef7d5`, delegated scope `Forms.Submit`.

The owner explicitly approved preauthorising Microsoft Azure CLI client `04b07795-8ddb-461a-bbee-02f9e1bf7b46` for the existing `Forms.Submit` scope. The application was read before and after the change; its scope was preserved. This is a persistent app-specific client grant. The server continues to require its configured user allowlist. No other MCP client has been verified.

| Check | Observed result |
| --- | --- |
| `/health/live`, `/health/ready` | HTTP 200 |
| Unauthenticated `POST /mcp` | HTTP 401 |
| Entra delegated token | Expected tenant, application audience, `Forms.Submit`, allowlisted user |
| MCP `initialize` | HTTP 200, negotiated protocol `2025-06-18` |
| MCP `tools/list` | HTTP 200, `submit_form_enquiry` advertised |
| First synthetic `tools/call` | HTTP 200, reference `SWF-261212-41613555`, `duplicate: false` |
| Identical retry with same key | Same reference, `duplicate: true` |
| Changed subject with same key | MCP error: key already used for different details |
| Forms vault assignments | Only service identity's `Key Vault Secrets User`; temporary operator role removed |

One labelled synthetic record remains in the Forms workspace. It uses `mcp-verification@example.invalid` and says not to contact anyone. The verification exercised the real Azure relay and Forms intake. No external email or CRM action is implemented by this path. Successful idempotent retry confirms that the Forms intake can look up the saved record.

The public relay remains disabled. Production Turnstile registration and its secret, shared edge rate limiting, individual form mapping, visitor confirmation and public-page deployment still require completion. These tests do not establish public-form connectivity, ISO certification, distributed abuse protection, backup recovery or production alerting.

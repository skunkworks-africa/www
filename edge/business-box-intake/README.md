# Business in a Box enquiries — Exchange Online

Status: the online intake service is **disabled and not deployed**. `sales@skunkworks.africa` was observed as an existing shared mailbox in the Skunkworks Africa Exchange Admin Centre. A separate resource group and dedicated user-assigned managed identity have been provisioned in the selected Digital subscription; the identity has no Azure role assignments in that subscription. The scoped Exchange role, Azure host, table, Turnstile site and live delivery remain outstanding.

The page route is `https://www.skunkworks.africa/business-in-a-box/`. It is already present in `sitemap.xml` and site navigation. The form currently opens the visitor's email application for a **manual** send when online intake is disabled. It does not transmit an enquiry automatically. Keep the page `noindex,nofollow` until commercial terms, privacy, hosting and live acceptance are complete.

## Intended flow

1. The browser collects the requested contact details and choices, then sends a request to a separately hosted API. GitHub Pages cannot run the API.
2. The API checks the request, exact website origin, required consent and a server-verified Turnstile token. An origin check is not authentication. A gateway must also impose rate and request-size limits.
3. A user-assigned managed identity in Skunkworks Digital writes a minimal claim to an Azure Storage Table. The same identity federates to a multitenant application registered in Digital; its Africa tenant service principal acquires a Microsoft Graph token and calls `users/sales@skunkworks.africa/sendMail`. The fixed recipient is the sales mailbox and the supplied visitor address becomes Reply-To. Exchange Online Application RBAC must scope the application to that mailbox, with no conflicting organisation-wide Entra mail grants.
4. A Graph `202 Accepted` means acceptance by Exchange, not confirmed inbox delivery. A separate authorised test and monitoring are required. Never log tokens or request bodies.

## Duplicate and failure behaviour

Graph `sendMail` does not provide the Resend idempotency feature previously used in this draft. The Table journal uses an atomic create keyed by the client request ID. It stores a digest of the input, state and reference, not the message. An already accepted identical request returns the existing reference; a changed payload conflicts; an in-flight or uncertain request is **not sent again** automatically. If Graph or the journal returns an ambiguous result, operators must investigate the reference before resubmission. This prevents routine duplicate dispatch; it is not an exactly-once delivery guarantee, a durable message queue, automatic retry, or inbox delivery proof. A digest can still be personal data: apply access, retention and deletion rules to the journal and mailbox.

## Production activation — not completed

1. Confirm the three Launch/Grow/Professional inclusions, prices, taxes, monthly fee, licensing and platform charges. The newer graphics say licences are extra and monthly care starts at launch; the older flyer describes a different introductory licence offer. Do not combine them without approval.
2. Publish an approved privacy notice describing collection and email, responsible party, retention, access and deletion request handling, any service providers and data location. The preview consent wording is not a complete privacy notice. Agree an owner, a journal retention/deletion schedule, and a procedure for ambiguous Graph outcomes.
3. The selected **Skunkworks Digital** sponsorship subscription, access, benefit coverage and a dedicated South Africa North resource group have been verified. Before provisioning billable resources, confirm applicable service charges and exclusions; sponsorship credits do not make all services free. Deploy a separate Node Azure Functions app without replacing another production function. Configure HTTPS, safe logs and `FUNCTIONS_REQUEST_BODY_SIZE_LIMIT=16384`. The website and Exchange mailbox remain in Skunkworks Africa.
4. In Digital, provision a private Azure Storage Table and use the dedicated **user-assigned** managed identity already created in the selected environment. Grant only the necessary table data role. Register a multitenant application in the same Digital tenant and configure its federated credential to trust that identity. Provision the application service principal in the Africa tenant using the required administrator consent. Set `BIB_TABLE_URL` (an exact Azure public-cloud Table endpoint without a path), `BIB_TABLE_NAME`, required `BIB_MANAGED_IDENTITY_CLIENT_ID`, `BIB_MAIL_APP_CLIENT_ID`, `BIB_MAIL_TENANT_ID` (Africa mailbox tenant ID), and `TURNSTILE_SECRET_KEY` in secure settings or Key Vault. Set `BIB_INTAKE_ENABLED=false` until all checks pass. No client secret is required.
5. Register the **Africa-tenant application's service principal**, not the Digital managed identity, with Exchange Online Application RBAC and grant `Application Mail.Send` using a verified resource scope that includes **only** the sales mailbox. Verify the scope with `Get-Recipient`/Exchange authorization tests for the sales mailbox and a different mailbox. Do not add an unscoped Entra `Mail.Send` grant: Entra and Exchange permissions are additive and an unscoped grant defeats the intended boundary. This is a security-sensitive permission change; review the exact identity and scope before applying it. Exchange configuration cannot create the Entra service principal itself.
6. Configure the public Turnstile site key, a matching backend secret, exact-origin CORS, gateway rate limits, request-size limits, monitoring and restricted logs. Check the third-party processing and retention implications.
7. Test disabled state, validation, challenge rejection, duplicate, ambiguity, Graph denial, correct sender and Reply-To using synthetic data in an authorised staging environment. Then confirm actual delivery to `sales@skunkworks.africa`, test the out-of-scope mailbox denial, check monitoring and follow the failure procedure. Do not claim email is working based on the Graph response alone.
8. After the checks pass, set `BIB_INTAKE_ENABLED=true` and update `business-in-a-box/config.js` with the verified HTTPS endpoint and site key. Retest the deployed page and mailbox, remove the noindex directive, and verify sitemap and navigation.

## Local tests

`node --test edge/business-box-intake/test/*.test.mjs` uses synthetic data and mocked Graph, Turnstile, identity and storage calls. Passing tests do **not** verify a deployed Azure function, live Azure Table permissions, a real Exchange RBAC boundary, actual email delivery or a legally approved privacy notice.

## References

- https://learn.microsoft.com/en-us/graph/api/user-sendmail?view=graph-rest-1.0
- https://learn.microsoft.com/en-us/exchange/permissions-exo/application-rbac
- https://learn.microsoft.com/en-us/entra/workload-id/workload-identity-federation-config-app-trust-managed-identity
- https://learn.microsoft.com/en-us/javascript/api/overview/azure/data-tables-readme?view=azure-node-latest
- https://developers.cloudflare.com/turnstile/get-started/server-side-validation/

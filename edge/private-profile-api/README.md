# Private professional profile API

Separate Azure Functions v4 Node.js API for the future login-only professional profile. GitHub Pages must never contain Carina's full profile data. The API returns a curated professional profile only after validating a Microsoft Entra access token for the configured tenant, exact SPA client, delegated scope and Carina's exact user object ID.

## Security boundary

- GET /api/private-profile requires an Entra access token; OpenID sign-in alone is insufficient.
- Verify signature and lifetime using Microsoft tenant JWKS, exact v2 issuer and configured API audience.
- Authorise only the configured tenant ID, SPA client ID (azp), delegated Profile.Read scope and exact CARINA_ENTRA_OBJECT_ID.
- Read one JSON secret from Azure Key Vault using the Function managed identity. Grant that identity read access to only this profile secret.
- Filter responses to professional fields and set Cache-Control: no-store. Ignore identifier, contact, health, family and other unapproved fields.
- Configure Function App CORS to allow only https://skunkworks.africa. Add www origin only if it becomes the canonical profile origin. Origin checks are defence in depth; token and object-ID validation are the access boundary.
- Never log bearer tokens or profile payloads. Never commit profile data, object IDs, secrets or credentials.

## Required tenant and hosting setup

1. Create a separate API app registration in tenant 338a8916-80d9-467c-a94a-7f61d04ef7d5; expose delegated scope Profile.Read and set its exact audience as PRIVATE_PROFILE_API_AUDIENCE.
2. Authorise the existing website SPA client d5cff578-a135-4fc9-b884-45677ec05b1c for that scope and grant required admin consent. Do not broaden Azure Operator permissions.
3. Verify Carina's Entra user object ID directly in the tenant directory. Set CARINA_ENTRA_OBJECT_ID; do not derive it from a name or email.
4. Deploy this folder to a dedicated HTTPS-only Node.js 22 Function App using GitHub OIDC. Attach a managed identity and grant it read access only to the named Key Vault secret.
5. Store the approved, curated professional profile JSON in Key Vault secret Carina-Professional-Profile. Do not store raw CV or personal contact, identity, health or family information. Suggested fields: displayName, title, professionalSummary, workHistory, education, skills, languages and developmentPlan.
6. Set variables from local.settings.sample.json.example. Configure exact-origin CORS, log redaction, monitoring, retention and POPIA controls.
7. The static profile page is at /private-profile/. Add its exact redirect URI https://skunkworks.africa/private-profile/ to the SPA registration; set apiUrl and apiScope in private-profile/config.js only after the API exists and consent is granted. It requests an access token and renders only the filtered API response using textContent. The page is disabled while those values are blank. Do not treat the existing /auth/ display-name page as authorisation to this API.
8. Test with two accounts: Carina should receive the profile; another tenant user, a different tenant, missing scope, wrong client and anonymous request must receive no profile. Test sign-out, expiry, mobile layout and no-cache behaviour before linking the page publicly.

No private profile data is committed. Deployment stays disabled until tenant app registration, verified OID allowlisting, Key Vault setup and acceptance checks are complete.

# Business in a Box enquiries — release checklist

Status: source only, disabled. No mail service, spam protection, Azure host or route is assumed to exist. GitHub Pages is static and cannot send mail. In the default browser configuration the customer reviews an enquiry and can open their own email app; that is manual and does not send an email automatically. The public form must not be represented as automated until end-to-end delivery is verified.

The page route is `https://www.skunkworks.africa/business-in-a-box/`. It is already present in `sitemap.xml` and site navigation. This change adds it to the forms directory and the machine-readable route contract. Keep `noindex,nofollow` until the package scope, pricing, privacy text and the live journey are verified; on release remove that meta tag and validate the sitemap and navigation.

## Production activation

1. Confirm the three Launch/Grow/Professional inclusions, commercial rates, taxes, the monthly fee, licence and platform charges and any promotion. The newer graphics say licences are extra and monthly care starts at launch; the older Black Friday flyer describes a different introductory licence offer. Do not combine them into one promise.
2. Approve the customer-facing privacy notice covering purpose, responsible party, retention, access/deletion requests and recipients. The preview consent copy is not a complete privacy notice.
3. Select an authorised Azure subscription, resource group, region, billing plan and destination. Deploy this as a **separate** Azure Functions Node app; do not replace the existing operator gateway or another production app. Review costs and enable HTTPS. Set `FUNCTIONS_REQUEST_BODY_SIZE_LIMIT` to `16384` on the host and ensure the gateway also enforces a body limit.
4. Configure a verified sending domain/account with Resend, and set secret `RESEND_API_KEY`, `BIB_MAIL_FROM` and `TURNSTILE_SECRET_KEY` using app settings or Key Vault references. Configure a Turnstile site key for the exact website hostname. Do not commit credentials.
5. Configure exact-origin CORS for `https://www.skunkworks.africa` (and the apex only if necessary), anti-abuse/rate limiting at the gateway, safe logging with no personal data or tokens, alerting and retention controls. Origin is not authentication. Verify server-side Turnstile challenge and hostname checks.
6. Test the disabled service, invalid/oversized data, challenge rejection, retries, mail rejection and successful submission in an authorised staging environment with synthetic data. Confirm actual arrival at `sales@skunkworks.africa`, check the reply-to, monitoring and failure recovery. A provider acceptance response is not proof of inbox delivery. Resend's idempotency-key protection lasts 24 hours and does not replace a durable queue.
7. Only after those checks, set `BIB_INTAKE_ENABLED=true` on the host and update `business-in-a-box/config.js` with the verified HTTPS endpoint and real Turnstile site key. Validate the deployed page, both themes, desktop/mobile, keyboard, screen reader, loading failures and a final authorised test. Remove the noindex directive and verify sitemap and navigation.

## Local tests

`node --test edge/business-box-intake/test/intake.test.mjs` uses synthetic input and a stub mail provider. It does not validate live email delivery, production hosting, security controls or mailbox permissions.

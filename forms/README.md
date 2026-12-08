# Public enquiry forms

- `/forms/` groups the corporate enquiry and assessment routes.
- `/forms/dynamics-training-licensing/` gathers Dynamics ERP training, Microsoft/Google licensing, optional implementation needs and discovery-call preferences.
- The homepage contact section links directly to the dedicated form and the hub.

## Delivery contract

The discovery form uses a visitor-reviewed email handoff to the existing `sales@skunkworks.africa` address. It does not make a network submission, store answers in browser storage, create a CRM record, book a meeting or claim delivery. The visitor reviews the full summary and explicitly sends it through their own email application. Copy and plain-text download remain available for webmail and long enquiries. Email links exceeding the conservative URI budget open a subject-only draft; the UI instructs the visitor to paste or attach the full summary. Never truncate answers.

The static site currently has no working enquiry API. A direct-submission service requires a dedicated, deployed Azure endpoint with its own validated field contract, abuse protection, restricted origins and configured delivery/storage. Do not point this form at the existing technology-assessment route: that route is not deployed on Pages and its server field whitelist is for a different assessment.

## Behaviour

Only contact information, a service selection and permission to respond are required. Conditional service fieldsets are disabled while hidden, and the summary model independently excludes deselected service fields. Uncertain product details and approximate quantities are accepted. No specific customer is named or preselected on the public page.

The review button is initially disabled and is enabled only after the JavaScript handlers are installed. A no-JavaScript visitor can use the displayed sales email; there is no native form POST that could disclose their answers to the static host.

## Verification

```sh
node --check forms/dynamics-training-licensing/form.mjs
node --test forms/dynamics-training-licensing/model.test.mjs
node scripts/validate-site.mjs
node scripts/validate-theme.mjs
```

Browser checks: required fields and error-summary links; each conditional branch; deselected data omitted from review; changed answers require a fresh review; copy/download include the complete summary; mobile width from 320 px; both themes; Resources/mobile/search links. Do not send a live enquiry or email during automated tests.

## Sales agent recruitment and assessment

- Route: `/forms/sales/`. Source: supplied Sales Agent Recruitment & Assessment Form (63 numbered items, 14 sections).
- Preserves question numbering and the original assessment topics. Q56 is an optional external link; Q36 is nine Yes/No resource checks. Q34 duplicate removed; no-experience options added. WhatsApp, nationality, LinkedIn, video and recommendation feedback are optional; Q49 and Q51–52 are conditional. Q59 limits required permission to recruitment and adds independent optional future development permission. CV can be attached to the same applicant-sent email.
- No form POST, network submission, local/session storage, analytics payload, automated selection, account provisioning or Dataverse write. Values exist in the page; export requires explicit review and consent. Summary is plain text, not HTML, with a subject-only mailto to the source's info@skunkworks.africa address. Applicants must attach/paste it and send themselves. The external skills link does not receive application answers.
- Before release: recruitment owner validates mailbox access, recruitment-specific privacy notice (including retention, recipients and applicable rights), external form/link accessibility and consent copy; run responsive/theme/keyboard/screen-reader and no-network tests with synthetic data. Direct submission requires separate approved backend with server validation, access control, abuse prevention, idempotency, secure storage and retention. Do not use other assessment APIs.
- Run `node --check forms/sales/form.mjs` and `node --test forms/sales/model.test.mjs`. Existing website quality workflow invokes these checks. Verify all 14 steps, back navigation, invalid fields, consent refusal, inactive answers, review edits, copy/download, subject-only email draft, 320px and 200% zoom, both themes, no JavaScript fallback, no application-data network requests, and no live test emails.
- Brand: existing pinned semantic tokens, forms styles, global header/footer; https://brand.skunkworks.africa/lead-capture/ and https://brand.skunkworks.africa/forms/. No new palette or remote stylesheet.

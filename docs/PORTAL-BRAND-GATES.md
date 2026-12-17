# Account and reseller design gates

The account page, reseller page, reseller privacy draft and cookie notice consume the same reviewed corporate navigation tokens, component stylesheet, navigation runtime and shared footer. `assets/portal-foundations.css` supplies semantic typography and layout instead of legacy page-shell styling. Local account/reseller styles cannot redefine the global header or introduce raw colour values.

`node scripts/sync-portal-header.mjs` checks exact normalised header/dialog markup against `index.html`. Use `--write` deliberately after reviewing a canonical header change. `node scripts/validate-portal-brand.mjs` enforces that header, a single shared footer mount/runtime, asset order, early theme setup, semantic local styles and identity-provider credential entry.

`node scripts/portal-brand-browser.test.mjs` checks the four pages in both themes at 320, 390 and 1440 pixels, including overflow, global search, the heading scale, account destination links and the closed reseller intake. Set `PLAYWRIGHT_MODULE` when using an installed external Playwright package. The reusable `portal-brand-gates.yml` runs on pull requests and main; the Pages build depends on it, so these checks must pass before a Pages artifact is published. This is deployment-workflow enforcement; no GitHub repository ruleset was changed.

This change does not activate reseller submission, public signup, customer records, a partner workspace or analytics. The reseller backend configuration and approved privacy/retention controls remain activation dependencies. No analytics property ID is invented. Existing contact-by-email links open an editable draft and do not send automatically.

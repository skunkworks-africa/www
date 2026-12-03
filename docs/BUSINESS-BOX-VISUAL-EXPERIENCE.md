# Business in a Box visual experience

Updated 3 December 2026. Target: `/business-in-a-box/` on the existing Skunkworks Africa website.

The original page presented its packages and services almost entirely as text. This update makes the offer easier to explore with product imagery, recognisable vendor artwork, published people portraits and service choices connected to the existing enquiry.

## Changes

- A photographic hero, productivity-app dock, team preview and in-page navigation.
- Four illustrated package cards for Launch, Grow, Professional and Build your own. The existing indicative prices are retained; the service labels are discussion ideas, not additional contracted inclusions.
- Five vendor identities: Microsoft, Google Workspace, Shopify, Sage and Adobe. Microsoft 365, Google Workspace and Shopify have official product/interface previews. Sage and Dynamics use explicitly schematic service visuals, and Adobe uses its official Creative Cloud mark.
- Six detailed platform cards and four compact service cards, browsable with category filters. Filtering never clears the enquiry's selections.
- Service-specific toggle buttons use the exact existing form values. Security/backup, internet/voice and training/support each have independent choices. Selecting a service picks a custom package only when no package has already been selected.
- Published Raydo and Isabel portraits and a Carina monogram. Role descriptions match the existing corporate directory. No new private profile fields or personal contact details are exposed.
- Icons on all 17 enquiry service options; native form values, consent, manual email review and disabled automatic delivery are preserved.
- Store wording in this page's navigation matches the storefront name.

## Assets and brand

All 20 unique visual assets are served from this repository. Their combined size is 565,895 bytes before transfer compression. `business-in-a-box/assets/manifest.json` records original sources, dimensions, preparation and SHA-256 checksums.

Only the 400px Isabel portrait and Shopify builder image have been converted to WebP for efficient delivery. Their content has not been retouched, composited or generated. Raydo's source is 96px and is displayed as a compact portrait. Existing graphic GitHub avatars and product-box artwork with plan-specific claims were excluded.

Vendor marks retain their original colour and aspect ratio, with white backing where needed in dark mode. The page uses the shared Skunkworks group and semantic tokens, header, inverse logo handling and footer. Source references:

- [Skunkworks logo guidance](https://brand.skunkworks.africa/logos/)
- [Skunkworks colour and theme guidance](https://brand.skunkworks.africa/colour/)
- [Asset source manifest](../business-in-a-box/assets/manifest.json)

The hero's people are clearly captioned as Microsoft product imagery. The separate people section identifies actual published Skunkworks profiles. A vendor image does not imply that all illustrated applications are included in a package.

## Verification

Baseline source commit: `2c0210ba9e9f683e8b067d5efa81b64f67b0c42c`.

The existing `scripts/test-business-box-browser.mjs` was extended rather than replaced. Local execution used Playwright 1.62.1 with Chromium headless shell 141.0.7390.37. CI continues to install pinned Playwright 1.56.1 and its supported Chromium build.

| Check | Local result |
| --- | --- |
| Light and dark themes at 320, 390, 768 and 1440px | Passed: all 8 combinations |
| Actual image decoding, dimensions and alt text | Passed |
| Vendor logo `object-fit: contain` and no CSS inversion | Passed |
| Category membership, all-options restoration and selection preservation | Passed |
| Keyboard service selection, checkbox synchronisation and native form reset | Passed |
| Separate security/backup, connectivity/voice and training/support choices | Passed |
| Existing package selection is preserved | Passed |
| JavaScript-disabled page and privacy/cookie routes | Passed |
| Existing manual enquiry validation and email-review flow | Passed |
| Mocked 202, 400, 403 and 500 responses and uncertain-delivery retries | Passed; synthetic dependencies, not real email delivery |
| Existing site, theme, team and interactive static validators | Passed |
| JavaScript syntax and whitespace validation | Passed |

The browser suite includes screenshots and rejects page runtime errors. Product and profile links have 44px minimum touch height. Review additionally checked actual DOM parentage and visible element bounds at the same four widths.

## Local reproduction

From the repository root, install the CI-pinned browser package and run the existing script against a local static server:

```sh
npm install --no-save --no-package-lock --ignore-scripts --no-audit --no-fund playwright@1.56.1
npx playwright install chromium
python3 -m http.server 4173 --bind 127.0.0.1
```

In a second terminal:

```sh
BUSINESS_BOX_SCREENSHOT_DIR=/tmp/business-box-visuals node scripts/test-business-box-browser.mjs
node scripts/validate-site.mjs
node scripts/validate-theme.mjs
node scripts/validate-team.mjs
node scripts/validate-interactive.mjs
node --check business-in-a-box/visual-experience.js
```

For environments with an existing Chromium executable, the test accepts `CHROMIUM_PATH`. If the sandbox isolates command sessions, start the server and test process in the same shell invocation.

## Previews

- [Desktop preview](assets/business-box-preview-desktop.jpg)
- [Mobile preview](assets/business-box-preview-mobile.jpg)

These are actual local browser captures, not design mock-ups. The images do not verify production publication or live email delivery; use GitHub Actions deployment evidence and the live route for those checks.

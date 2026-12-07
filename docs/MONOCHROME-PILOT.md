# Corporate monochrome-first pilot — review candidate

Canonical Group source: [merged brand PR #31](https://github.com/skunkworks-africa/brand/pull/31), [source commit d38846f13d5759efa0a51406208cb8aabc1aa842](https://github.com/skunkworks-africa/brand/blob/d38846f13d5759efa0a51406208cb8aabc1aa842/tokens.css). Consumer baseline: 0ce22a1cc803c640919d7886f5164ce4bb15a2ad.

## Scope

- Shared navigation token adapter is now derived from the immutable copy at `vendor/skunkworks/tokens-d38846f13d57.css`; Git blob SHA `30d32113d811cc7ac52312518290a800fcb239cc`. Only the system-mode selector differs because corporate theme-init explicitly sets `data-theme="system"`. Static validation verifies byte identity and the one permitted transformation. This is an immutable commit-pinned snapshot, not a new official semantic-version release.
- Licensing: three existing routes, Carbon hero and inverse White primary action, neutral hover, neutral section accent, functional focus retained.
- Business in a Box: Carbon hero, neutral package art (labels and symbols remain), neutral decorative details. Keep vendor logos, original images, service selections, prices, privacy and submission logic.
- Interactive: Carbon hero and CTA, neutral accent dividers and inverse action. Preserve product illustrations, preview controls, cross-domain routes and sales links.
- No HTML, image, application, price, route, navigation destination, workflow permission, live theme, or data collection change. Shared header/footer were already neutral; their token source is upgraded without changing the existing semantic values.

## Tests and acceptance

The existing website and brand pilot jobs run `scripts/validate-theme.mjs`. Licensing browser tests now assert computed Carbon hero and paired action colours, inverse keyboard focus, hover, explicit theme override, plus Interactive hero/CTA/action and overflow at 320, 375, 768, 1024 and 1440px in both OS themes. Existing Business in a Box tests check both themes at four widths and now verify neutral package art and hero actions; preserve all existing checks for vendor artwork, enquiry, privacy and keyboard behaviour.

Use the existing screenshot artefacts from the two browser workflows for manual visual review. Full production and assistive-technology acceptance remain separate. The legacy immutable pilot snapshot and reusable workflow SHA remain unchanged; formal release/version and cross-repository pin governance are separate decisions. Roll back by reverting the eventual consumer release commit; never edit the pinned source file in place.

## Remaining migration

Audit all other corporate routes, inline CSS/SVG, canvas/WebGL and partner/commerce surfaces; migrate Academy Portal, Learn, Academy www and other consumers independently. No merge, release or production deployment authorised by this pilot.

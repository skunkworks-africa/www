# Global presence map

- Geographic dataset: Natural Earth, 1:110m Admin 0 Countries.
- Source: https://github.com/nvkelso/natural-earth-vector/blob/ca96624a56bd078437bca8184e78163e5039ad19/geojson/ne_110m_admin_0_countries.geojson
- Public domain terms: https://www.naturalearthdata.com/about/terms-of-use/
- The locally stored JSON retains the source polygon rings, Natural Earth country codes and label positions; coordinates are rounded to 0.001 degrees for compact delivery. Natural Earth boundaries are cartographic, not authoritative legal or territorial assertions.
- The geographic world map and WebGL globe share one local texture. Market markers use the same forward projection as the globe renderer; markers are indicative market locations, not verified premises.
- No API key, external tiles, analytics or map CDN is required. Browsers without WebGL use the interactive 2D geographic map. A searchable static directory remains available if geographic data cannot load or JavaScript is disabled.

## Tests

Run `node --test global-presence/map.test.mjs` for geography, projection, filtering and clustering checks. The dedicated browser workflow installs pinned Playwright and Chromium to verify responsive rendering and the non-WebGL fallback.

Touch devices can opt into map gestures and release them to resume page scrolling. The map reports visible matching markets separately from directory totals, preserves the selected country when switching projection, and attempts recovery after WebGL context restoration. The directory remains usable if the geographic file fails to load.

The map announces WebGL loss, restoration and permanent fallback through a persistent status region. Keyboard focus moves to the world-map button if the focused globe button becomes disabled. Recovery respects a user's explicit choice of the world map. Browser tests cover successful and failed reconstruction, selected-market preservation, keyboard zoom, loss in flat mode and a deliberate flat-mode choice during recovery.

### Quality gates

Run `node --test global-presence/map.test.mjs global-presence/load.test.mjs` from the repository root. The unit suite also checks canonical URL uniqueness, homepage discovery, indexability, matching social metadata and WebPage JSON-LD. The delivery smoke test uses eight concurrent workers and two sweeps of eight local assets (128 GET requests), a five-second request timeout, byte-for-byte response validation, and raw asset budgets of 32 KiB HTML, 12 KiB CSS, 32 KiB main module, 16 KiB panels, 12 KiB translations, 8 KiB map math, 12 KiB markets and 256 KiB geography. The test logs latency percentiles, throughput and gzip-size estimates. These are loopback observations, not production CDN measurements or browser Core Web Vitals. CI runs these checks before Chromium; no production traffic is generated.

### Shareable market links

A URL such as `/global-presence/?market=NAM&view=flat` opens a registered market and its preferred projection. Market codes are case-normalised and allowlisted; unsupported or repeated map parameters are removed on initial navigation. Explicit selection and projection changes create browser history entries; search/filter-driven selection changes replace the current entry rather than recording individual keystrokes. Back/forward restores selection and preference, clearing transient directory filters. Shared links contain only market and projection state, not unrelated tracking parameters, filters or personal data. Copy uses the clipboard where available and otherwise leaves a normal link available for browser-native copying. WebGL fallback does not overwrite the requested projection; directory selection remains available if geographic data fails. Canonical and sitemap URLs remain parameter-free.

### Market-specific enquiries

Each of the 31 static directory rows includes an accessible email link, including when JavaScript is disabled. Selecting a market also updates the primary enquiry action; clearing selection restores the generic contact link. All links target the central sales mailbox published on the homepage and prefill only a market name, code, region and an editable requirements prompt. The user reviews and sends the email using their own mail application. The website does not transmit messages, capture personal data, promise local availability, assign a regional representative or create a CRM record. Unknown codes cannot generate an email route. Browser and unit tests check recipient consistency, encoding, selected-market changes, back/forward, reset and data-load/no-JavaScript fallbacks.

### Market comparison

Visitors can compare up to three registered markets using the comparison selector or the selected-market action. The in-memory shortlist preserves insertion order, rejects duplicates and remains independent of search filters and projection changes. Each card displays only the existing public region, relationship status and market code, with a map/directory action and the existing central-sales email route. Removing or clearing a selection returns keyboard focus to the selector. Comparison works if geography cannot load; the original 31-row directory remains available without JavaScript. The shortlist resets on reload and is not persisted, transmitted or added to canonical/share URLs. It does not rank markets, assert local service availability or add new market data.

### Regional service discovery

The service panel links to seven published company capabilities: Academy training, licensing, cloud assessment, AI and automation, cybersecurity, business solutions and technology consulting. These are discovery routes, not a country-level availability catalogue. A visitor can select a market and service interest to generate an editable email to central sales. Only allowlisted market and service values are used; no message is sent automatically, no service selection is persisted, no new data collection or external API is introduced and no availability, price or regional authorisation is asserted. Static capability links work without JavaScript. The contextual enquiry works without the geographic dataset. Unit tests verify all 31 × 7 enquiry combinations, static links against the homepage and invalid input rejection; browser tests cover selection changes, reset, mobile layout and fallback.

### Modular and multilingual discovery panels

The main map module delegates service discovery and comparison to `panels.mjs`. `panel-i18n.mjs` supplies English (en-ZA), French (fr) and European Portuguese (pt-PT) translations for these two panels, including controls, accessibility labels, service names and region/status display. The language selector stores only the supported locale in session storage, with an English fallback when unavailable; changing language retains current comparison and service selections. The map, directory, country names, shared navigation, email drafts and canonical SEO document remain English. No translated SEO routes or hreflang are published. Translations are implementation drafts pending native-language review. The no-JavaScript English directory remains intact. New modules are covered by the existing loopback delivery test (eight assets, 128 requests), with individual 16 KiB panel and 12 KiB translation budgets plus a 56 KiB aggregate JavaScript budget.

### Regional reseller preview handoff

The two in-content reseller actions carry only the currently selected allowlisted market to `/resellers/?market=NAM`. The public navigation and no-JavaScript actions retain the generic `/resellers/` route. Reset, no-results filtering and browser history update the handoff alongside market selection; geography failure does not prevent it. The receiving preview maps the validated market to an editable ISO alpha-2 country code, updates the verification checklist and offers a market-only draft to central Sales. Country edits and clearing the form remove stale context. No applicant details are encoded into links, stored or transmitted. Online intake remains disabled under the existing reseller activation gates, and review controls remain disabled until the local form handler is installed. The map browser workflow also builds the reseller frontend and covers the complete handoff, local review, narrow layouts and unavailable-JavaScript cases.

### Country websites

The Namibia market record links to [Skunkworks Namibia](https://www.skunkworksna.com/). Its public website is available from the selected market, comparison card, static contact directory and [regional website list](../global/). The market relationship remains recorded as Development. Central sales continues to receive market enquiries.

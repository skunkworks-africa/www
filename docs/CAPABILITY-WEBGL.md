# Capability map WebGL renderer

The homepage capability map renders bevelled 3D cards, a core, a floor grid and orbit lines with depth testing, perspective and shader lighting. It uses WebGL 1 for broad compatibility and requires no additional graphics framework or external assets. The old decorative detail-panel shader is no longer loaded.

The three native buttons remain the accessible interaction surface. A perspective projection maps each complete button onto its corresponding GPU card. Clicking a card updates the connected detail panel and its destination link. Arrow keys move from the focused card, and Escape or Overview restores the overview. Mouse and pen dragging rotate the actual scene; touch remains available for vertical page scrolling. The existing store, solutions/contact and Academy routes are preserved.

Rendering uses static vertex buffers, at most five draw calls per frame, a capped device pixel ratio of 2 and a maximum canvas budget of 1.6 million pixels. RequestAnimationFrame runs while an interaction settles and stops when idle, offscreen or in a hidden tab. Reduced motion renders state changes without easing. Shader setup failure, unavailable WebGL or context loss restores the native list; a restored context rebuilds GPU resources. No-JavaScript destination links remain in the document.

Run `node scripts/validate-site.mjs` and `node scripts/capability-browser.test.mjs`. The browser check requires Playwright and Chromium; set PLAYWRIGHT_MODULE to an absolute installed package directory if it is outside the checkout. CAPABILITY_SCREENSHOT selects the screenshot output path. CI uses a pinned Playwright dependency and exercises software WebGL. A successful software-rendered browser check establishes behaviour and layout, not a hardware frame-rate or cinematic-quality guarantee on every device.

The renderer uses the consuming site's existing semantic colours, typography and theme selection, following the published monochrome-first Skunkworks design system. It does not recolour or rotate a logo asset.

References: [Skunkworks design system](https://brand.skunkworks.africa/), [MDN WebGL best practices](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices). Modern Web Guidance's efficient-background-processing guide informed offscreen and visibility lifecycle handling. No experimental canvas-HTML APIs are used.

# Capability map: Innovation City

The homepage uses a locally bundled Three.js WebGL 2 renderer with three interchangeable environments. Innovation City is the default: a central SK Core tower connects a digital commerce quarter, enterprise delivery district and knowledge campus. Orbital Network replaces the architecture with capability worlds; Command Platform places the districts above a floating hexagonal deck. Each view shares the same capability selection, detail panel and established destination links.

The scene provides raycast selection, mouse and pen camera dragging, animated data paths, hover illumination and eased capability focus. Native buttons remain visible below the scene for keyboard, touch and assistive technology. Arrow keys move between capabilities; Escape or Overview restores the camera and overview. Touch preserves vertical scrolling and supports tapping a district. Labels and copy stay in HTML. No logo asset is recoloured or used as 3D geometry.

## Build and delivery

Run `npm ci --prefix scripts/capability-ui --ignore-scripts` and `npm run build --prefix scripts/capability-ui`. Three.js and esbuild are pinned in the lockfile. The generated module and its licence notice are committed under `assets/`; both browser CI and Pages rebuild and compare them with the reviewed bytes. The small loader imports the bundle only as the map approaches the viewport or receives focus. All textures are generated locally; the scene makes no CDN or analytics requests. The reviewed module is approximately 154 KB gzipped.

The build scopes a cryptographic random-number provider to the graphics bundle for library object identifiers and rendering samples. This replaces bundled `Math.random` calls using Web Crypto without changing the browser's global Math object.

The environment uses the published Skunkworks navy, blue, white and steel palette; surrounding controls retain semantic theme tokens. Desktop rendering combines fog, tone mapping and modest bloom when the required floating-point render-target extension exists. Small viewports use direct rendering with lower resolution. Geometry is shared and repeated buildings and data particles use instancing. This is procedural interactive architecture, rather than a pre-rendered video or a photorealistic asset pack.

## Motion and resilience

Automatic motion targets at most 30 frames per second. Pause motion stops the animation loop after the current camera transition settles. Reduced motion and Save-Data preferences disable automatic movement. Rendering stops outside the viewport, when the tab is hidden and during page suspension; observers resume it when appropriate. The canvas budget is capped at 1.4 million pixels, with device pixel ratio capped at 1.75 on desktop and 1.25 on mobile. Bloom uses a separate 1.25 ratio cap.

Unavailable WebGL 2, failed bundle loading or context loss leaves the native capability list and working detail routes available. Motion and view controls hide during context loss; a recovered context restores the scene. Visitors without JavaScript retain three direct destination links.

`capability` in the query string preserves the selected route. Optional `capabilityView=orbit` or `capabilityView=platform` opens an alternate environment. Selecting Innovation City removes that optional parameter. Other query parameters and the current fragment remain intact.

## Verification

Run `node scripts/validate-site.mjs` and `node scripts/capability-browser.test.mjs`. The browser check requires Playwright and Chromium; set `PLAYWRIGHT_MODULE` to an absolute installed package directory when it is outside this checkout. `CAPABILITY_SCREENSHOT` selects the screenshot output path. CI builds the pinned source and exercises software WebGL, route selection, keyboard controls, camera dragging, pause, offscreen suspension, context recovery, reduced motion, narrow layouts and non-WebGL/JavaScript fallbacks. Screenshot artifacts show the three directions and mobile layout.

Software-rendered browser checks establish behaviour and layout. They do not establish a hardware frame-rate guarantee, device thermal behaviour or screen-reader conformance. Test the final build on representative phones and laptops before claiming a device performance target.

References: [Skunkworks design system](https://brand.skunkworks.africa/), [Three.js documentation](https://threejs.org/docs/), [MDN WebGL best practices](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices). Modern Web Guidance's efficient-background-processing guide informed visibility handling. No experimental canvas-HTML APIs are used.

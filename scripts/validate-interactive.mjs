import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = p => fs.readFileSync(new URL('../'+p, import.meta.url), 'utf8');
const html=read('interactive/index.html'), css=read('interactive/interactive.css'), home=read('index.html');
assert.match(html,/rel="canonical" href="https:\/\/www\.skunkworks\.africa\/interactive\//);
assert.equal([...html.matchAll(/class="ix-card"/g)].length,8);
assert.equal([...html.matchAll(/<h1\b/g)].length,1);
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length);
for(const m of html.matchAll(/<img\b[^>]*src="(\/interactive\/images\/[^"]+)"[^>]*alt="([^"]+)"[^>]*>/g)){const svg=read(m[1].slice(1));assert.match(svg,/^<svg\b/);assert.doesNotMatch(svg,/<script|<foreignObject/i);}
assert.equal([...html.matchAll(/src="\/interactive\/images\//g)].length,9);
for(const label of ['Mobile navigation','Search results']){const nav=home.split('<nav aria-label="'+label+'">')[1]?.split('</nav>')[0];assert.ok(nav?.includes('href="/interactive/"'),label);}
assert.match(home,/<nav class="sk-top-links"[\s\S]*?href="\/interactive\/"[\s\S]*?<\/nav>/);
assert.match(read('sitemap.xml'),/https:\/\/www\.skunkworks\.africa\/interactive\//);
assert.ok(JSON.parse(read('site-map.json')).assistedSalesRoutes.some(r=>r.url==='/interactive/'));
assert.match(css,/prefers-reduced-motion:reduce/);assert.match(css,/:focus-visible/);
assert.doesNotMatch(html,/<form\b/);assert.match(html,/mailto:sales@skunkworks\.africa/);
console.log('Interactive static checks passed: page, illustrations, navigation, SEO, contact and accessibility hooks.');

const previews=[...html.matchAll(/data-ix-preview data-preview-result=/g)];assert.equal(previews.length,8);
for(const name of ['estate','commerce','showroom','logistics','health','training','network','marketing']){const svg=read('interactive/images/'+name+'.svg');assert.match(svg,/@keyframes/);assert.match(svg,/prefers-reduced-motion/);}
assert.equal([...html.matchAll(/class="ix-link ix-demo-link" href="https:\/\/interactive\.skunkworks\.africa\//g)].length,8);
assert.equal([...html.matchAll(/class="ix-link ix-personalise" href="https:\/\/interactive\.skunkworks\.africa\/builder\/\?template=/g)].length,8);
for(const marker of ['rel="apple-touch-icon"','rel="manifest"','og:image','twitter:image','application/ld+json'])assert.ok(html.includes(marker));
assert.ok(html.includes('/interactive/previews.js'));console.log('Release 2 gateway: eight animated assets, preview controls and canonical cross-domain links.');

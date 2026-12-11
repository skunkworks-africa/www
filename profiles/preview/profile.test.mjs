import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
const read=(p)=>readFileSync(new URL(p,import.meta.url),'utf8');
const page=read('./index.html'), css=read('./profile.css'), home=read('../../index.html');
const nav=s=>s.match(/<header class="sk-global-header"[\s\S]*?<\/header>/)?.[0];
test('canonical global navigation reused',()=>{assert.equal(nav(page),nav(home));for(const id of ['sk-navigation','sk-search'])assert.ok(page.includes('id="'+id+'"'))});
test('review template is not indexed and exposes no candidate assets',()=>{assert.match(page,/content="noindex,nofollow"/);assert.match(page,/Template only/);assert.doesNotMatch(page,/data:image|\.pdf["']|<img[^>]*src="\/profiles\//i);assert.match(page,/data-skunkworks-footer-mount/)});
test('contact links, landmarks and section targets',()=>{assert.match(page,/href="mailto:hr@skunkworks.africa"/);assert.match(page,/href="tel:\+27686493591"/);assert.match(page,/<main id="main"/);for(const id of ['experience','contact'])assert.match(page,new RegExp('id="'+id+'"'));assert.match(css,/prefers-reduced-motion/);assert.match(css,/--sk-focus/)});

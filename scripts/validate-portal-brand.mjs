import fs from 'node:fs';
import assert from 'node:assert/strict';
import {portalPages,canonicalHeader,headerRegion} from './sync-portal-header.mjs';
const assets=['/assets/brand-navigation-tokens.css','/vendor/skunkworks/components-1.0.0.css','/assets/brand-navigation.css','/assets/skunkworks-global-footer.css','/assets/portal-foundations.css'];
for(const path of portalPages){
 const html=fs.readFileSync(path,'utf8');assert.equal(headerRegion(html).html,canonicalHeader(),`${path}: canonical global header drift`);
 assert.equal((html.match(/<header\b/g)||[]).length,1,`${path}: exactly one header`);
 assert.equal((html.match(/data-skunkworks-footer-mount/g)||[]).length,1,`${path}: shared footer mount`);
 for(const asset of ['/assets/brand-navigation.js','/assets/skunkworks-global-footer.js'])assert.equal((html.split('src="'+asset+'"').length-1),1,`${path}: ${asset}`);
 let previous=-1;for(const asset of assets){const index=html.indexOf('href="'+asset+'"');assert.ok(index>previous,`${path}: shared asset order for ${asset}`);previous=index;}
 assert.ok(html.indexOf('/theme-init.js')<html.indexOf('rel="stylesheet"'),`${path}: initialise theme before CSS`);
 assert.ok(!/href="\/(?:styles\.css|adaptive-shell\.css|account\/portal\.css)"/.test(html),`${path}: legacy shell CSS is not allowed`);
 assert.ok(!/type="password"/.test(html),`${path}: identity-provider credentials only`);
}
for(const path of ['account/access.css','assets/portal-foundations.css','resellers/resellers.css']){
 const css=fs.readFileSync(path,'utf8');assert.ok(!/#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/i.test(css),`${path}: semantic colour tokens required`);
 assert.ok(!/\.sk-global-header|\.sk-global-brand|\.sk-top-links/.test(css),`${path}: no local global-header overrides`);
}
const accountHtml=fs.readFileSync('account/index.html','utf8');
const employeeAction=accountHtml.match(/<a\b[^>]*data-account-action[^>]*href="([^"]+)"/);
assert.equal(employeeAction?.[1],'https://myapps.microsoft.com/','Employee access must use the exact Microsoft identity destination');
console.log('Portal brand gate passed: canonical header/footer, reviewed asset order, semantic colours and external identity-provider access.');

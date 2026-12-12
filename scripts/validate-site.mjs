import fs from 'node:fs';
import { Script } from 'node:vm';

const files = [
  'index.html',
  'styles.css',
  'site.js',
  'assets/brand-navigation.css',
  'assets/brand-navigation-tokens.css',
  'assets/brand-navigation.js',
  'site-map.json',
  'sitemap.xml',
  'robots.txt',
  'automation/index.html',
  'automation/automation.css',
  'automation/config.js',
  'automation/app.js',
  'capability-explorer.css',
  'capability-explorer.js',
  'capability-scene.js',
  'scripts/capability-ui/src/scene.mjs',
  'assets/capability-city.bundle.js',
  'account/index.html',
  'account/access.css',
  'account/access.js'
];
const failures = [];
for (const file of files) if (!fs.existsSync(file)) failures.push(`Missing required file: ${file}`);

const html = fs.existsSync('index.html') ? fs.readFileSync('index.html','utf8') : '';
const css = fs.existsSync('styles.css') ? fs.readFileSync('styles.css','utf8') : '';
const js = fs.existsSync('site.js') ? fs.readFileSync('site.js','utf8') : '';
const capabilityCss = fs.existsSync('capability-explorer.css') ? fs.readFileSync('capability-explorer.css','utf8') : '';
const capabilityJs = fs.existsSync('capability-explorer.js') ? fs.readFileSync('capability-explorer.js','utf8') : '';
const capabilityScene = fs.existsSync('capability-scene.js') ? fs.readFileSync('capability-scene.js','utf8') : '';
const capabilityRenderer = fs.existsSync('scripts/capability-ui/src/scene.mjs') ? fs.readFileSync('scripts/capability-ui/src/scene.mjs','utf8') : '';
const accountHtml = fs.existsSync('account/index.html') ? fs.readFileSync('account/index.html','utf8') : '';
const accountCss = fs.existsSync('account/access.css') ? fs.readFileSync('account/access.css','utf8') : '';
const accountJs = fs.existsSync('account/access.js') ? fs.readFileSync('account/access.js','utf8') : '';
const automationHtml = fs.existsSync('automation/index.html') ? fs.readFileSync('automation/index.html','utf8') : '';
const automationCss = fs.existsSync('automation/automation.css') ? fs.readFileSync('automation/automation.css','utf8') : '';
const automationJs = fs.existsSync('automation/app.js') ? fs.readFileSync('automation/app.js','utf8') : '';
const automationConfig = fs.existsSync('automation/config.js') ? fs.readFileSync('automation/config.js','utf8') : '';
const siteMap = fs.existsSync('site-map.json') ? JSON.parse(fs.readFileSync('site-map.json','utf8')) : {};

const requireText=(source,text,msg)=>{if(!source.includes(text)) failures.push(msg)};
requireText(html,'rel="canonical" href="https://www.skunkworks.africa/"','Missing canonical URL.');
requireText(html,'data-sk-open="sk-navigation"','Missing burger menu control.');
requireText(html,'id="sk-navigation"','Missing mobile navigation dialog.');
requireText(html,'data-sk-open="sk-search"','Missing global search.');
requireText(html,'data-sk-theme','Missing theme control.');
requireText(html,'https://store.skunkworks.africa/','Missing canonical Shopify store link.');
requireText(html,'https://www.skunkworksacademy.com/','Missing Academy ecosystem link.');
requireText(html,'/capability-explorer.css','Missing interactive capability map stylesheet.');
requireText(html,'/capability-explorer.js','Missing interactive capability map script.');
requireText(html,'data-capability-explorer','Missing interactive capability map.');
requireText(html,'data-capability-node="products"','Missing products capability node.');
requireText(html,'data-capability-node="solutions"','Missing solutions capability node.');
requireText(html,'data-capability-node="academy"','Missing Academy capability node.');
requireText(html,'<noscript>','Interactive capability map needs a no-JavaScript fallback.');
requireText(html,'/capability-scene.js','Capability map must load its WebGL scene.');
requireText(capabilityScene,"import('/assets/capability-city.bundle.js')",'Capability map must load its self-hosted GPU bundle.');
requireText(capabilityRenderer,'new T.WebGLRenderer','Capability map must render real WebGL geometry.');
for (const view of ['city','orbit','platform']) requireText(html,`data-capability-view="${view}"`,`Missing ${view} capability view.`);
requireText(html,'data-capability-motion','Capability map must provide a motion control.');
requireText(capabilityCss,'touch-action:pan-y','Capability map must preserve touch scrolling.');
requireText(capabilityCss,'@media(prefers-reduced-motion:reduce)','Capability map needs a reduced-motion fallback.');
requireText(capabilityRenderer,'pointerdown','Capability map must support pointer interaction.');
requireText(capabilityRenderer,'webglcontextrestored','Capability map must recover from GPU context loss.');
requireText(capabilityJs,'aria-pressed','Capability map must expose selected state.');
try { new Script(capabilityJs); } catch (error) { failures.push('Capability map JavaScript syntax failed: ' + error.message); }
try { new Script(capabilityScene); } catch (error) { failures.push('Capability scene JavaScript syntax failed: ' + error.message); }
requireText(accountHtml,'data-account-access','Missing My Skunkworks account landing.');
requireText(accountHtml,'data-account-choice="employee"','Missing employee account route.');
requireText(accountHtml,'data-account-choice="customer"','Missing customer account route.');
requireText(accountHtml,'data-account-choice="partner"','Missing partner account route.');
requireText(accountHtml,'data-account-choice="academy"','Missing Academy account route.');
requireText(accountHtml,'noindex,follow','My Skunkworks account landing must not be indexed.');
requireText(accountCss,'@media(max-width:720px)','My Skunkworks account landing needs a mobile layout.');
requireText(accountJs,'window.history.replaceState','Account selection should preserve the selected route in the URL.');
try { new Script(accountJs); } catch (error) { failures.push('Account landing JavaScript syntax failed: ' + error.message); }
requireText(css,'@media(prefers-color-scheme:dark)','Missing browser dark-mode inversion.');
requireText(css,'@media(prefers-reduced-motion:reduce)','Missing reduced-motion handling.');
requireText(css,':focus-visible','Missing visible keyboard focus style.');
const navJs = fs.readFileSync('assets/brand-navigation.js','utf8');
requireText(navJs,'showModal()','Navigation must use a native modal dialog.');
requireText(navJs,'trigger?.focus()','Navigation must restore focus.');
if (/class=["'][^"']*sidebar/i.test(html) || /\.sidebar\b/.test(css)) failures.push('Persistent left sidebar navigation is forbidden.');

requireText(automationHtml,'rel="canonical" href="https://www.skunkworks.africa/automation/"','Automation page is missing its canonical URL.');
requireText(automationHtml,'content="noindex,nofollow"','Automation page must remain noindex until authenticated production hosting exists.');
requireText(automationHtml,'https://store.skunkworks.africa/','Automation page must preserve the canonical store authority.');
requireText(automationHtml,'https://www.skunkworksacademy.com/','Automation page must preserve the Academy ecosystem route.');
requireText(automationHtml,'data-sk-open="sk-navigation"','Automation page is missing the shared responsive header.');
requireText(automationHtml,'/automation/app.js','Automation page is missing its workflow application script.');
requireText(automationHtml,'/automation/config.js','Automation page is missing its workflow configuration.');
requireText(automationJs,"localStorage",'Automation workflow must persist browser-local state.');
requireText(automationJs,"store.skunkworks.africa",'Automation workflow must enforce canonical Shopify URLs.');
requireText(automationConfig,'Google Merchant Center','Automation channel model is missing Google Merchant.');
requireText(automationConfig,'WhatsApp Business','Automation channel model is missing WhatsApp Business.');
requireText(automationConfig,'Amazon.co.za','Automation channel model is missing Amazon.co.za.');
requireText(automationConfig,'Direct Sales / RFQ','Automation channel model is missing direct assisted sales.');
requireText(automationCss,'@media(prefers-reduced-motion:reduce)','Automation UI is missing reduced-motion handling.');
requireText(automationCss,':focus-visible','Automation UI is missing visible keyboard focus.');

const explicitHex=[...css.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map(m=>m[0].toLowerCase());
const automationHex=[...automationCss.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map(m=>m[0].toLowerCase());
const allowed=new Set(['#000','#000000','#fff','#ffffff']);
const invalid=[...new Set([...explicitHex,...automationHex].filter(v=>!allowed.has(v)))];
if(invalid.length) failures.push(`Non-monochrome explicit colors found: ${invalid.join(', ')}`);

const requiredHosts=['https://www.skunkworks.africa','https://store.skunkworks.africa','https://www.skunkworksacademy.com'];
for(const host of requiredHosts){if(!Object.values(siteMap.canonicalHosts||{}).includes(host)) failures.push(`Missing canonical host rule: ${host}`)}
const labels=(siteMap.primaryNavigation||[]).map(i=>i.label).join('|');
if(labels!=='Solutions|Services|Academy|Skunkworks') failures.push('Primary navigation order does not match canonical rule.');
const desktopNav = html.match(/<nav class="sk-top-links"[^>]*>([\s\S]*?)<\/nav>/)?.[1] || '';
const mobileNav = html.match(/<nav aria-label="Mobile navigation">([\s\S]*?)<\/nav>/)?.[1] || '';
const navLabels = markup => [...markup.matchAll(/<a\s+href="[^"]+"[^>]*>([^<]+)<\/a>/g)].map(m => m[1]);
for (const [name, markup] of [['desktop', desktopNav], ['mobile', mobileNav]]) {
  const allLabels = navLabels(markup);
  const actual = allLabels.slice(0, siteMap.primaryNavigation.length).join('|');
  if (actual !== labels) failures.push(`${name} navigation does not match site map: ${actual}`);
  if (allLabels.some(label => ['Store','Software','Company'].includes(label))) failures.push(`${name} navigation contains retired labels.`);
}
if (!html.includes('<a href="/#company">Skunkworks</a>')) failures.push('Missing Skunkworks About link.');


// My Skunkworks: every account choice first lands on the shared access page.
const accountLinks = "<a href=\"/account/?destination=employee\">Employee</a><a href=\"/account/?destination=customer\">Customer</a><a href=\"/account/?destination=partner\">Partner</a><a href=\"/account/?destination=academy\">Academy</a>";
const accountHeaderPages=['index.html','privacy.html','cookie-policy.html','forms/ibm/index.html','forms/index.html','forms/sales/index.html','licensing/index.html','licensing/microsoft-365/index.html','licensing/google-workspace/index.html','global-presence/index.html','business-in-a-box/index.html','forms/ibm/storage-protect/index.html','forms/dynamics-training-licensing/index.html','automation/index.html'];
for (const file of accountHeaderPages) {
  const page=fs.readFileSync(file,'utf8');
  requireText(page,'aria-label="My Skunkworks accounts"','Account label missing: '+file);
  const account=page.match(/<details class="sk-dropdown sk-account">[\s\S]*?<div class="sk-dropdown-panel">([\s\S]*?)<\/div>/)?.[1];
  if(account!==accountLinks)failures.push('Account links differ: '+file);
  for(const label of ['Mobile navigation','Search results']){
    const nav=page.match(new RegExp('<nav aria-label="'+label+'">([\\s\\S]*?)<\\/nav>'))?.[1]||'';
    requireText(nav,accountLinks,'Account destinations missing from '+label+': '+file);
  }
}
for(const kind of ['customer','partner']){
  const page=fs.readFileSync('account/'+kind+'/index.html','utf8');
  requireText(page,'data-portal="'+kind+'"','Missing portal identifier: '+kind);
  requireText(page,'data-launch hidden','Portal must fail closed without JavaScript: '+kind);
  requireText(page,'noindex,follow','Portal gateway must not be indexed: '+kind);
  requireText(page,'/account/launch.mjs','Missing portal launch script: '+kind);
}
const {verifiedDestination}=await import('../account/portal-config.mjs');
for(const kind of ['customer','partner']){
  const expected='https://'+kind+'.skunkworks.africa/';
  if(verifiedDestination(kind,expected)!==expected)failures.push('Valid portal destination rejected: '+kind);
  for(const bad of ['http://'+kind+'.skunkworks.africa/','https://evil.example/','https://'+kind+'.skunkworks.africa.evil.example/','https://attacker@'+kind+'.skunkworks.africa/','https://'+kind+'.skunkworks.africa/?next=evil','https://'+kind+'.skunkworks.africa/#evil','https://'+kind+'.skunkworks.africa/other'])if(verifiedDestination(kind,bad)!==null)failures.push('Invalid portal destination accepted');
}
if(verifiedDestination('unknown','https://customer.skunkworks.africa/')!==null)failures.push('Unknown portal accepted');

if(failures.length){console.error('Site validation failed:');for(const f of failures) console.error(`- ${f}`);process.exit(1)}
console.log('Site validation passed.');
console.log(`Validated ${files.length} required files, canonical routing, responsive navigation, sales automation controls and monochrome design rules.`);

// Brand resources must be reachable from desktop, mobile and search navigation.
for (const selector of ['sk-top-links', 'sk-navigation', 'sk-search']) {
  const start = selector === 'sk-top-links' ? html.indexOf('<nav class="sk-top-links"') : html.indexOf('id="' + selector + '"');
  const end = html.indexOf(selector === 'sk-top-links' ? '</nav>' : '</dialog>', start);
  const section = html.slice(start, end);
  if (!section.includes('href="https://brand.skunkworks.africa/prompt-builder/"')) throw new Error('Missing brand prompt builder in ' + selector);
  if (!section.includes('href="https://brand.skunkworks.africa/"')) throw new Error('Missing brand system in ' + selector);
}

import { readFileSync } from 'node:fs';

const host = readFileSync('CNAME', 'utf8').trim().toLowerCase();
const origin = process.env.SEO_ORIGIN || 'https://' + host;
const fail = message => { throw new Error(message); };
const request = async url => await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(30000) });
const robots = await request(origin + '/robots.txt');
if (robots.status !== 200) fail('robots.txt returned ' + robots.status);
const robotsText = await robots.text();
if (!robotsText.includes('Sitemap: ' + origin + '/sitemap.xml')) fail('robots.txt does not nominate the canonical sitemap.');
const sitemapResponse = await request(origin + '/sitemap.xml');
if (sitemapResponse.status !== 200) fail('sitemap.xml returned ' + sitemapResponse.status);
const urls = [...(await sitemapResponse.text()).matchAll(/<loc>([^<]+)<\\/loc>/g)].map(([, value]) => value);
if (!urls.length) fail('Live sitemap is empty.');
for (const value of urls) {
  const url = new URL(value);
  if (url.origin !== origin) fail('Sitemap host differs from CNAME host: ' + value);
  const response = await request(value);
  if (response.status !== 200) fail('Sitemap URL must return 200 without redirect: ' + value + ' (' + response.status + ')');
  const html = await response.text();
  const canonical = html.match(/<link\\b[^>]*\\brel=["']canonical["'][^>]*\\bhref=["']([^"']+)["'][^>]*>/i)?.[1]
    ?? html.match(/<link\\b[^>]*\\bhref=["']([^"']+)["'][^>]*\\brel=["']canonical["'][^>]*>/i)?.[1];
  if (canonical !== value) fail('Live canonical mismatch: ' + value + ' -> ' + (canonical ?? 'missing'));
  if (/<meta\\b[^>]*(?:name=["'](?:robots|googlebot)["'][^>]*content=["'][^"']*\\b(?:noindex|none)\\b|content=["'][^"']*\\b(?:noindex|none)\\b[^>]*name=["'](?:robots|googlebot)["'])/i.test(html)) {
    fail('Live sitemap page is noindex: ' + value);
  }
}
if (host.startsWith('www.')) {
  const apex = 'https://' + host.slice(4);
  const redirect = await request(apex + '/');
  if (![301, 308].includes(redirect.status) || redirect.headers.get('location') !== origin + '/') {
    fail('Apex host must permanently redirect to the canonical www host.');
  }
}
console.log('Live SEO routing validated for ' + urls.length + ' sitemap URLs.');

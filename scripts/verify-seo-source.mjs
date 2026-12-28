import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const fail = message => { throw new Error(message); };
const root = process.cwd();
const host = readFileSync(resolve(root, 'CNAME'), 'utf8').trim().toLowerCase();
if (!/^[a-z0-9.-]+$/.test(host) || host.startsWith('.')) fail('CNAME must contain one DNS hostname.');
const origin = 'https://' + host;
const siteMap = JSON.parse(readFileSync(resolve(root, 'site-map.json'), 'utf8'));
if (siteMap.canonicalHosts?.corporate !== origin) fail('site-map.json corporate host must match CNAME.');
const robots = readFileSync(resolve(root, 'robots.txt'), 'utf8');
const escapedOrigin = origin.replace(/[.*+?^$()|[\]\\]/g, '\\$&');
if (!new RegExp('^Sitemap: ' + escapedOrigin + '/sitemap\\.xml$', 'm').test(robots)) {
  fail('robots.txt sitemap URL must use the CNAME host.');
}
const xml = readFileSync(resolve(root, 'sitemap.xml'), 'utf8');
const urls = [...xml.matchAll(/<loc>([^<]+)<\\/loc>/g)].map(([, value]) => value);
if (!urls.length || new Set(urls).size !== urls.length) fail('Sitemap must contain unique URLs.');
for (const value of urls) {
  const url = new URL(value);
  if (url.origin !== origin || url.hash || url.search) fail('Non-canonical sitemap URL: ' + value);
  const file = url.pathname === '/' ? 'index.html' : url.pathname.endsWith('/')
    ? url.pathname.slice(1) + 'index.html'
    : url.pathname.slice(1);
  if (!existsSync(resolve(root, file))) fail('Sitemap entry has no HTML entry point: ' + value);
  const html = readFileSync(resolve(root, file), 'utf8');
  const head = html.match(/<head\\b[^>]*>([\\s\\S]*?)<\\/head\\s*>/i)?.[1] ?? '';
  if (/<meta\\b[^>]*(?:name=["'](?:robots|googlebot)["'][^>]*content=["'][^"']*\\b(?:noindex|none)\\b|content=["'][^"']*\\b(?:noindex|none)\\b[^>]*name=["'](?:robots|googlebot)["'])/i.test(head)) {
    fail('Noindex page must not appear in sitemap: ' + value);
  }
  const canonicals = [...head.matchAll(/<link\\b[^>]*\\brel=["'][^"']*\\bcanonical\\b[^"']*["'][^>]*>/gi)]
    .map(([tag]) => tag.match(/\\bhref=["']([^"']+)["']/i)?.[1]).filter(Boolean);
  if (canonicals.length !== 1 || canonicals[0] !== value) fail('Sitemap entry is not self-canonical: ' + value);
}
console.log('SEO source routing validated for ' + urls.length + ' sitemap URLs.');

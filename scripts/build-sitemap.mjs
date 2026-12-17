import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const origin = 'https://www.skunkworks.africa';
const read = path => readFileSync(join(root, path), 'utf8');
const attrs = tag => Object.fromEntries([...tag.matchAll(/([^\s=<>]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)]
  .map(([, name, double, single, bare]) => [name.toLowerCase(), double ?? single ?? bare]));

const files = execFileSync('git', ['ls-files', '-z', '--', '*.html'], { cwd: root, encoding: 'utf8' })
  .split('\0').filter(Boolean);
const urls = [];
for (const file of files) {
  if (/(^|\/)(?:\.[^/]+|node_modules)(\/|$)/.test(file) || /^(?:scripts|docs|edge|vendor|assets)\//.test(file)) continue;
  const head = read(file).match(/<head\b[^>]*>([\s\S]*?)<\/head\s*>/i)?.[1]?.replace(/<!--[\s\S]*?-->/g, '');
  if (!head) continue; // HTML fragments are not pages.
  const meta = [...head.matchAll(/<meta\b[^>]*>/gi)].map(([tag]) => attrs(tag));
  if (meta.some(a =>
    (/^(robots|googlebot)$/i.test(a.name ?? '') && /(?:^|[\s,])(?:noindex|none)(?:$|[\s,])/i.test(a.content ?? '')) ||
    /^refresh$/i.test(a['http-equiv'] ?? ''))) continue;
  const canonicals = [...head.matchAll(/<link\b[^>]*>/gi)].map(([tag]) => attrs(tag))
    .filter(a => (a.rel ?? '').toLowerCase().split(/\s+/).includes('canonical'));
  if (canonicals.length !== 1 || !canonicals[0].href) throw new Error('Expected exactly one canonical URL: ' + file);
  const canonical = new URL(canonicals[0].href);
  if (canonical.origin !== origin) continue; // Another ecosystem property owns this route.
  const route = '/' + file.split('/').map(encodeURIComponent).join('/').replace(/(^|\/)index\.html$/, '$1');
  if (canonical.href !== origin + route) continue; // Alias or duplicate, not a self-canonical page.
  urls.push(canonical.href);
}
if (urls.length === 0 || new Set(urls).size !== urls.length) throw new Error('Empty sitemap or duplicate URLs');
urls.sort();
const escape = value => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.map(url => '  <url><loc>' + escape(url) + '</loc></url>').join('\n') + '\n</urlset>\n';
const path = new URL('../sitemap.xml', import.meta.url);
if (process.argv.includes('--check')) {
  if (readFileSync(path, 'utf8') !== xml) throw new Error('Sitemap is stale; run node scripts/build-sitemap.mjs and commit sitemap.xml');
} else {
  writeFileSync(path, xml);
}
console.log('Sitemap: ' + urls.length + ' indexable, self-canonical corporate URLs.');

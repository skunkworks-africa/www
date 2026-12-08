import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';

const read = path => fs.readFileSync(path, 'utf8');
const main = read('styles.css');
const shell = read('adaptive-shell.css');
const reseller = read('resellers/resellers.css');
const cloud = read('cloud-assessment/assessment.css');
const automation = read('automation/automation.css');

const headerMarks = {
  light: '/assets/logo-black-header.png',
  dark: '/assets/logo-white-header.png'
};
for (const file of fs.globSync('**/*.html', { exclude: ['**/node_modules/**', '**/.git/**'] })) {
  for (const [header] of read(file).matchAll(/<header\b[^>]*>[\s\S]*?<\/header>/gi)) {
    for (const [image] of header.matchAll(/<img\b[^>]*>/gi)) {
      const classes = (image.match(/\sclass=["']([^"']*)["']/i)?.[1] || '').split(/\s+/);
      const src = image.match(/\ssrc=["']([^"']*)["']/i)?.[1];
      if (classes.includes('sk-light-logo') || classes.includes('brand-mark--on-light')) {
        assert.equal(src, headerMarks.light, file + ' must use the approved light-surface header mark');
      } else if (classes.includes('sk-dark-logo') || classes.includes('brand-mark--on-dark')) {
        assert.equal(src, headerMarks.dark, file + ' must use the approved dark-surface header mark');
      } else if (classes.includes('brand-mark')) {
        assert.ok(Object.values(headerMarks).includes(src), file + ' must use an approved header mark');
      }
      assert.doesNotMatch(src || '', /(?:^|\/)logo-(?:black|white)\.(?:svg|png)(?:[?#]|$)/i,
        file + ' uses a downloadable master in its header');
    }
  }
}
for (const colour of ['black', 'white']) {
  assert.doesNotMatch(read('assets/logo-' + colour + '.svg'), /<(?:mask|feColorMatrix)\b/i,
    colour + ' logo download reintroduces the raster mask filters');
}

assert.match(main, /:root\{color-scheme:light;/, 'Light mode must use light native controls');
assert.match(main, /:root\[data-theme='dark'\]\{color-scheme:dark;/, 'Manual dark must affect native form controls');
assert.match(main, /:root:not\(\[data-theme='light'\]\)/, 'Manual light must override device dark preference');
assert.match(main, /select option,select optgroup\{background:var\(--bg\);color:var\(--fg\)/, 'Dropdown options must use theme foreground and background');
assert.match(shell, /:root\[data-theme='dark'\]\{--shell-bg:#ffffff;/, 'Shared shell must respond to manual dark selection');
assert.match(reseller, /background:var\(--bg\);color:var\(--fg\)/, 'Reseller fields must use shared colours');
assert.match(cloud, /background:var\(--bg\);color:var\(--fg\)/, 'Cloud fields must use shared colours');
assert.doesNotMatch(automation, /:root\{color-scheme:dark\}/, 'Automation cannot override manual light with OS dark');
for (const page of ['index.html', 'resellers/index.html', 'technology-assessment/index.html', 'cloud-assessment/index.html', 'automation/index.html']) {
  const html = read(page);
  const init = html.indexOf('<script src="/theme-init.js"></script>');
  assert.ok(init > 0 && init < html.indexOf('rel="stylesheet"'), page + ' must load theme preference before CSS');
}
const luminosity = hex => {
  const linear = [1,3,5].map(i => parseInt(hex.slice(i, i+2), 16)/255).map(v => v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4);
  return linear[0]*.2126 + linear[1]*.7152 + linear[2]*.0722;
};
for (const [name, foreground, background] of [['light','#000000','#ffffff'],['dark','#ffffff','#000000']]) {
  const a=luminosity(foreground), b=luminosity(background);
  const ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
  assert.ok(ratio >= 7, name + ' text needs at least 7:1 contrast');
}
console.log('Theme static checks passed: manual/system modes, form dropdowns, early initialization, and base contrast.');

/* Monochrome-first pilot: immutable upstream bytes and the documented corporate
 * system-theme adaptation. Do not repurpose the legacy 1.0.0 pilot snapshot. */
const sourceSnapshot = read('vendor/skunkworks/tokens-d38846f13d57.css');
const gitBlobSha = createHash('sha1').update('blob '+Buffer.byteLength(sourceSnapshot)+'\0').update(sourceSnapshot).digest('hex');
assert.equal(gitBlobSha, '30d32113d811cc7ac52312518290a800fcb239cc', 'Pinned canonical brand token bytes changed');
assert.equal(read('assets/brand-navigation-tokens.css'),
  "/* Corporate navigation adapter: canonical brand commit d38846f13d5759efa0a51406208cb8aabc1aa842; only the system-theme selector differs. */\n" + sourceSnapshot.replace(":root:not([data-theme])", ":root:not([data-theme='light'])"),
  'Corporate token adapter may differ only in the explicit system theme selector');
for (const file of ['licensing/licensing.css','interactive/interactive.css','business-in-a-box/business-in-a-box.css']) {
  const css = read(file);
  assert.doesNotMatch(css, /--sk-group-(?:ink-navy|skunk-blue|signal-orange)\b|#(?:03033a|1e6bd0|f24208)\b/i,
    file+' reintroduces legacy decorative or structural colours');
}
for (const [file, selector] of [['licensing/licensing.css','.lic-hero'],['interactive/interactive.css','.ix-hero'],['business-in-a-box/business-in-a-box.css','.bib-hero']]) {
  const css=read(file);
  const hero=[...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].find(([,name])=>name.trim().endsWith(selector));
  assert.ok(hero,file+' hero declaration missing');
  assert.match(hero[2], /background:\s*var\(--sk-group-carbon\)/, file+' hero must use canonical Carbon');
}
console.log('Monochrome pilot static checks passed: immutable source, system-theme adaptation and migrated structural roles.');

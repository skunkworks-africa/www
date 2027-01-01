import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { members } from '../team-members.mjs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const script = readFileSync(new URL('../team.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../team.css', import.meta.url), 'utf8');
assert.ok(members.length >= 3, 'Show several team members');
assert.match(html, /id="team"/, 'Team directory must have a shareable section anchor');
assert.match(html, /id="contact"/, 'Existing contact anchor must remain');
assert.ok(html.indexOf('id="team"') < html.indexOf('id="contact"'), 'Place directory before contact');
assert.match(html, /data-team-grid/, 'Directory mount must exist');
assert.match(html, /data-member-profile/, 'Profile view must exist');
assert.match(html, /type="module" src="\/team\.js(?:\?[^"]+)?"/, 'Module must load');
assert.match(script, /addEventListener\('hashchange', route\)/, 'Deep links must handle hash changes');
assert.match(script, /company\//, 'Deep links must use company/<slug> route');
assert.match(script, /section.hidden = isProfile/, 'Homepage must yield to a profile view');
assert.match(css, /section\[hidden\]/, 'Author styles must honour hidden homepage sections');

const slugs = new Set();
for (const member of members) {
  assert.match(member.slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Safe canonical profile slug');
  assert.ok(!slugs.has(member.slug), 'Duplicate team slug');
  slugs.add(member.slug);
  for (const field of ['name','initials','title','group','summary','biography']) {
    assert.ok(typeof member[field] === 'string' && member[field].trim(), member.slug + ' lacks ' + field);
  }
  assert.ok(Array.isArray(member.skills), member.slug + ' requires a skills array');
  assert.ok(Array.isArray(member.responsibilities), member.slug + ' requires a responsibilities array');
  if (member.kind === 'professional-contact') {
    assert.equal(member.group, 'Professional network');
  } else {
    assert.ok(member.skills.length >= 3, member.slug + ' requires skillsets');
    assert.ok(member.responsibilities.length >= 2, member.slug + ' requires profile detail');
  }
  for (const entry of member.responsibilities) {
    assert.ok(entry.heading && entry.detail, member.slug + ' has incomplete role detail');
  }
  if (member.publicLink) {
    assert.match(member.publicLink.url, /^https:\/\//, 'External professional links must use HTTPS');
  }
}
assert.ok(slugs.has('raydo-matthee'), 'Required Raydo route is missing');
for (const removedSlug of ['bradley-nel', 'dan-opiyo', 'jolandi-van-heerden']) {
  assert.ok(!slugs.has(removedSlug), 'Removed member must not be publicly listed: ' + removedSlug);
}
console.log('Team directory checks passed: ' + members.length + ' profiles, routes and profile detail.');

const contact = html.match(/<section\b[^>]*\bid="contact"[\s\S]*?<\/section>/)?.[0] || '';
assert.match(contact, /id="contact-professionals-title"/, 'Professional introductions must be inside the contact section');
for (const name of ['Johannes Van Heerden', 'Johanna Bennetto', 'Colani Siguca Gembe']) {
  assert.equal(contact.split('<h4>' + name + '</h4>').length, 2, 'Exactly one contact card for ' + name);
  assert.ok(contact.includes('mailto:sales@skunkworks.africa?subject=' + encodeURIComponent('Professional enquiry: ' + name)), 'Sales route missing for ' + name);
}
assert.match(contact, /href="tel:\+27686493591"/, 'Shared Sales telephone must be clickable');
assert.match(contact, /href="mailto:sales@skunkworks.africa"/, 'Sales email must remain');
assert.match(contact, /href="https:\/\/wa\.me\/27686493591">Chat with Sales on WhatsApp<\/a>/, 'Sales WhatsApp button must use the shared number');
assert.doesNotMatch(contact, /hr@skunkworks\.africa|Enquire via HR/i);
for (const path of ['/forms/dynamics-training-licensing/', '/forms/', '/technology-assessment/', '/cloud-assessment/']) {
  assert.ok(contact.includes('href="' + path + '"'), 'Existing contact route missing: ' + path);
}
const contactCss = readFileSync(new URL('../forms/contact.css', import.meta.url), 'utf8');
assert.ok(contactCss.includes('@media(max-width:620px){.contact-professional-grid{grid-template-columns:minmax(0,1fr)}}'), 'Contacts must stack on narrow screens');
console.log('Professional contact section checks passed.');

// Professional network listings use the same directory and profile router, with central Sales contact routing.
for (const [slug, name] of [['johannes-van-heerden', 'Johannes Van Heerden'], ['johanna-bennetto', 'Johanna Bennetto']]) {
  const entry = members.find(member => member.slug === slug);
  assert.ok(entry, 'Missing Our People directory entry: ' + slug);
  assert.equal(entry.name, name);
  assert.equal(entry.kind, 'professional-contact');
  assert.ok(contact.includes('href="#company/' + slug + '"'), 'Missing contact-to-profile route: ' + slug);
}
for (const member of members) {
  const page = readFileSync(new URL('../profiles/' + member.slug + '/index.html', import.meta.url), 'utf8');
  assert.ok(page.includes('<h1 id="profile-name">' + member.name + '</h1>'));
  assert.ok(page.includes('href="mailto:sales@skunkworks.africa?subject='));
  assert.equal(page.includes('id="skills"'), member.skills.length > 0);
  assert.equal(page.includes('id="work"'), member.responsibilities.length > 0);
}

assert.ok(!members.find(member => member.slug === 'johannes-van-heerden').skills.length, 'Do not invent skillsets for an unverified profile');
console.log('Professional network directory checks passed.');

const colani = members.find(member => member.slug === 'colani-gembe');
assert.ok(colani, 'Colani must appear in Our People');
assert.equal(colani.kind, 'professional-contact');
assert.equal(colani.profilePath, '/profiles/colani-gembe/');
assert.ok(contact.includes('href="' + colani.profilePath + '"'));
assert.match(script, /member\.profilePath \|\|/);
const colaniPage = readFileSync(new URL('../profiles/colani-gembe/index.html', import.meta.url), 'utf8');
assert.match(colaniPage, /<h1 id="profile-name">Colani Siguca Gembe<\/h1>/);
assert.match(colaniPage, /FNB Connect/);
assert.match(colaniPage, /MTN Eswatini/);
assert.match(colaniPage, /Vaal University of Technology/);
assert.match(colaniPage, /href="\/assets\/favicon-black\.png"/);
assert.match(colaniPage, /data-skunkworks-footer-mount/);
assert.match(colaniPage, /content="noindex,nofollow"/);
assert.doesNotMatch(colaniPage, /@gmail\.com|\+268\s*\d|\.pdf["']/i);
assert.match(colaniPage, /href="mailto:sales@skunkworks.africa\?subject=/);
assert.equal(colaniPage.match(/<header class="sk-global-header"[\s\S]*?<\/header>/)?.[0], html.match(/<header class="sk-global-header"[\s\S]*?<\/header>/)?.[0]);
console.log('Colani profile and directory routing checks passed.');

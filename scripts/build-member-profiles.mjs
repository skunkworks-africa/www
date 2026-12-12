import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { members } from '../team-members.mjs';

const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
const home = read('index.html');
const header = home.slice(home.indexOf('<header class="sk-global-header"'), home.indexOf('  <main id="main">')).trim();
const escape = value => value.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const link = (url, label) => `<a href="${escape(url)}">${escape(label)}</a>`;
const check = process.argv.includes('--check');

for (const member of members) {
  const { slug, name, title, group, summary, biography, skills, responsibilities } = member;
  const professional = member.kind === 'professional-contact';
  const mailbox = professional ? 'hr@skunkworks.africa' : 'sales@skunkworks.africa';
  const contact = professional ? 'Enquire via HR' : 'Contact Skunkworks';
  const email = 'mailto:' + mailbox + '?subject=' + encodeURIComponent((professional ? 'Professional enquiry: ' : 'Skunkworks enquiry: ') + name);
  const links = [link('#about', 'Background')];
  if (responsibilities.length) links.push(link('#work', 'Areas of work'));
  if (skills.length) links.push(link('#skills', 'Specialist skills'));
  if (member.publicLink) links.push(link(member.publicLink.url, member.publicLink.label));
  if (slug === 'raydo-matthee') links.push(link('https://www.credly.com/users/raydo-matthee/', 'Credly'), link('https://www.kickresume.com/cv/Raydo-M/', 'Professional CV'));
  if (slug === 'colani-gembe') links.push(link('#experience', 'Experience'), link('#education', 'Education'));
  const page = `<!doctype html>
<html lang="en-ZA">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark">
${professional ? '<meta name="robots" content="noindex,nofollow">' : ''}
<meta name="referrer" content="no-referrer">
<title>${escape(name)} | ${escape(title)} | Skunkworks Africa</title>
<meta name="description" content="${escape(summary)}">
<link rel="canonical" href="https://www.skunkworks.africa/profiles/${slug}/">
<link rel="icon" href="/assets/favicon-black.png">
<script src="/theme-init.js"></script>
${['/styles.css','/adaptive-shell.css','/assets/brand-navigation-tokens.css','/assets/brand-navigation.css','/assets/skunkworks-global-footer.css','/profiles/preview/profile.css','/profiles/member.css'].map(href => `<link rel="stylesheet" href="${href}">`).join('\n')}
</head>
<body id="top">
<a class="skip-link" href="#main">Skip to main content</a>
${header}
<main id="main" class="member-page">
<section class="member-hero" aria-labelledby="profile-name">
<div class="member-wrap">
<a href="/#team">← Our People</a>
<div class="member-identity"><div>
<p class="member-label">${escape(group)}</p>
<h1 id="profile-name">${escape(name)}</h1>
<p class="member-role">${escape(title)}</p><p class="member-lead">${escape(summary)}</p>
<a class="member-action" href="${escape(email)}">${contact}</a></div>
<aside><p class="member-label">Enquiries</p><p>${professional ? 'Skunkworks HR handles professional introductions.' : 'For a business enquiry or an introduction, contact the Skunkworks sales team.'}</p></aside>
</div></div></section>
<div class="member-wrap cp">
<nav class="member-links" aria-label="Profile links">${links.join('\n')}</nav>
<section class="cp-section" id="about"><h2>About ${escape(name.split(' ')[0])}</h2><p>${escape(biography)}</p></section>
${responsibilities.length ? `<section class="cp-section" id="work"><h2>Areas of work</h2><div class="cp-grid">${responsibilities.map(r => `<article class="cp-card"><h3>${escape(r.heading)}</h3><p>${escape(r.detail)}</p></article>`).join('\n')}</div></section>` : ''}
${skills.length ? `<section class="cp-section" id="skills"><h2>Specialist skills</h2><ul class="member-skills">${skills.map(skill => `<li>${escape(skill)}</li>`).join('')}</ul></section>` : ''}
${slug === 'colani-gembe' ? read('profiles/colani-gembe/background.inc.html') : ''}
<section class="cp-contact" id="contact"><h2>${professional ? 'Professional introductions' : 'Business enquiries'}</h2>
<p>${professional ? 'This listing does not establish employment by Skunkworks.' : 'Contact the central sales team to discuss an engagement.'}</p>
${slug === 'colani-gembe' ? '<p>Qualifications and experience are based on the supplied résumé and have not been independently verified.</p>' : ''}
<div class="cp-actions">${link(email, contact)}${professional ? link('tel:+27686493591', 'Call HR on +27 68 649 3591') : ''}</div></section>
</div></main>
<div data-skunkworks-footer-mount></div>
<script src="/assets/brand-navigation.js" defer></script>
<script src="/assets/skunkworks-global-footer.js" defer></script>
</body></html>
`;
  const path = 'profiles/' + slug + '/index.html';
  if (check) {
    if (read(path) !== page) throw new Error('Regenerate ' + path + ' with node scripts/build-member-profiles.mjs');
  } else {
    mkdirSync(new URL('profiles/' + slug + '/', root), { recursive: true });
    writeFileSync(new URL(path, root), page);
  }
}

import { members } from './team-members.mjs?v=20261211-colani';

(() => {
  const directory = document.querySelector('[data-team-grid]');
  const profile = document.querySelector('[data-member-profile]');
  const main = document.querySelector('main#main');
  if (!directory || !profile || !main) return;

  const title = document.title;
  const sections = [...main.children].filter(node => node.tagName === 'SECTION' && node !== profile);
  const escape = value => String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[char]));
  const tagList = skills => '<ul class="team-skills" aria-label="Skillsets">' +
    skills.map(skill => '<li>' + escape(skill) + '</li>').join('') + '</ul>';
  const memberLink = member => member.profilePath || '/profiles/' + encodeURIComponent(member.slug) + '/';

  directory.innerHTML = members.map(member => `
    <article class="team-card">
      <div class="team-card__identity">
        <div class="team-monogram" aria-hidden="true">${escape(member.initials)}</div>
        <div>
          <p class="team-card__group">${escape(member.group)}</p>
          <h3><a href="${memberLink(member)}">${escape(member.name)}</a></h3>
          <p class="team-card__title"><a href="${memberLink(member)}">${escape(member.title)}</a></p>
        </div>
      </div>
      <p class="team-card__summary">${escape(member.summary)}</p>
      ${member.skills.length ? tagList(member.skills.slice(0, 4)) : ''}
      <a class="team-card__more" href="${memberLink(member)}" aria-label="View ${escape(member.name)}'s full profile">View profile <span aria-hidden="true">→</span></a>
    </article>`).join('');

  const route = () => {
    let hash;
    try { hash = decodeURIComponent(location.hash.slice(1)); }
    catch { hash = 'company/invalid'; }
    const isProfile = hash.startsWith('company/');
    const member = isProfile ? members.find(item => hash === 'company/' + item.slug) : null;
    if (member) {
      location.replace(memberLink(member));
      return;
    }
    sections.forEach(section => { section.hidden = isProfile; });
    profile.hidden = !isProfile;
    if (isProfile) {
      profile.innerHTML = '<a class="team-back" href="#team">← Back to our people</a><h1 tabindex="-1">Profile not found</h1><p>Browse the current directory to find a profile.</p>';
      document.title = 'Profile not found | Skunkworks Africa';
      window.scrollTo(0, 0);
      profile.querySelector('h1')?.focus({ preventScroll: true });
    } else {
      document.title = title;
      if (hash && !hash.includes('/')) {
        requestAnimationFrame(() => document.getElementById(hash)?.scrollIntoView());
      }
    }
  };

  window.addEventListener('hashchange', route);
  route();
})();

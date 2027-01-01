(() => {
  const form=document.getElementById('cloud-assessment-form');
  if(!form) return;
  const output=document.getElementById('assessment-output');
  const summaryEl=document.getElementById('assessment-summary');
  const warning=document.getElementById('persona-warning');
  const messages=window.CLOUD_ASSESSMENT_MESSAGES;
  const localLabel=(value)=>messages?.labels[value] ?? value;
  const number=(name)=>Number(form.elements[name]?.value||0);
  const values=(name)=>[...form.querySelectorAll('[name="'+name+'"]:checked')].map(i=>i.value);
  function checkPersonas(){
    const total=number('totalUsers'), assigned=number('fullAppsUsers')+number('emailOnlyUsers')+number('frontlineUsers');
    if(!total){warning.textContent='';return;}
    if(messages){
      const message=messages.personas[assigned===total ? 0 : assigned<total ? 1 : 2];
      warning.textContent=message.replace('{count}',assigned===total ? total : Math.abs(total-assigned));
      return;
    }
    warning.textContent=assigned===total?'Licence personas account for all '+total+' users.':assigned<total?(total-assigned)+' user(s) are not yet assigned to a licence persona.':'Licence persona counts exceed total users by '+(assigned-total)+'.';
  }
  ['totalUsers','fullAppsUsers','emailOnlyUsers','frontlineUsers'].forEach(n=>form.elements[n]?.addEventListener('input',checkPersonas));
  function summary({ local=false, online=false }={}){
    const label=(value)=>local ? localLabel(value) : value;
    const field=(name)=>local && form.elements[name] instanceof HTMLSelectElement
      ? (form.elements[name].selectedOptions[0]?.value ? form.elements[name].selectedOptions[0].textContent : '')
      : (d.get(name)||'');
    const choices=(name)=>local
      ? [...form.querySelectorAll('[name="'+name+'"]:checked')].map(input=>input.closest('label').textContent.trim())
      : values(name);
    const d=new FormData(form);
    const total=number('totalUsers'), full=number('fullAppsUsers'), email=number('emailOnlyUsers'), frontline=number('frontlineUsers'), sec=number('securityUsers');
    const personaTotal=full+email+frontline;
    return [
      label('SKUNKWORKS AFRICA — CLOUD PRODUCTIVITY ASSESSMENT'),
      online ? 'Assessment language: '+document.documentElement.lang
        : label('Generated: ')+new Date().toLocaleString(local ? document.documentElement.lang : undefined),
      '',
      label('ORGANISATION'),
      label('Company: ')+field('company'),
      label('Country: ')+field('country'),
      label('Contact: ')+field('contactName'),
      label('Email: ')+field('email'),
      label('Phone / WhatsApp: ')+field('phone'),
      label('Preferred contact: ')+field('contactMethod'),
      '',
      label('PLATFORM & OBJECTIVE'),
      label('Evaluating: ')+field('targetPlatform'),
      label('Current environment: ')+field('currentPlatform'),
      label('Primary requirement: ')+field('primaryRequirement'),
      label('Timeline: ')+field('timeline'),
      '',
      label('USERS & LICENCE PERSONAS'),
      label('Total users: ')+total,
      label('Full desktop apps: ')+full,
      label('Email + web/mobile only: ')+email,
      label('Frontline/shared/kiosk: ')+frontline,
      label('Advanced security/device management: ')+sec,
      label('Shared mailboxes: ')+number('sharedMailboxes'),
      label('Persona reconciliation: ')+(local && messages ? personaTotal+' / '+total : personaTotal+' of '+total+' users'),
      '',
      label('SERVICES REQUIRED'),
      (choices('services').join(', ')||label('None selected')),
      '',
      label('DOMAINS & MIGRATION'),
      label('Primary domain: ')+field('domain'),
      label('Domain count: ')+field('domainCount'),
      label('Email data: ')+field('mailData'),
      label('Files/shared-drive data: ')+field('fileData'),
      label('Source system: ')+field('sourceSystem'),
      label('Existing admin access: ')+field('adminAccess'),
      '',
      label('SECURITY & COMPLIANCE'),
      label('Managed devices: ')+field('managedDevices'),
      label('Device platforms: ')+field('devicePlatforms'),
      label('Compliance: ')+field('compliance'),
      label('MFA status: ')+field('mfa'),
      '',
      label('IMPLEMENTATION & SUPPORT'),
      (choices('support').join(', ')||label('None selected')),
      '',
      label('NOTES'),
      (d.get('notes')||label('None')),
      '',
      label('Sizing note: Final licences, quantities, pricing, tax and implementation scope require Skunkworks review and vendor price validation.')
    ].join('\n');
  }
  function showSummary(){
    if(!form.reportValidity()) return false;
    summaryEl.textContent=summary({ local: true }); summaryEl.dataset.intakeSummary=summary({ online: true }); output.hidden=false; output.scrollIntoView({behavior:'smooth',block:'start'}); return true;
  }
  document.getElementById('preview-assessment')?.addEventListener('click',showSummary);
  document.getElementById('copy-summary')?.addEventListener('click',async()=>{await navigator.clipboard.writeText(summary({ local: true }));});
  document.getElementById('download-summary')?.addEventListener('click',()=>{
    const blob=new Blob([summary({ local: true })],{type:'text/plain;charset=utf-8'}), a=document.createElement('a');
    a.href=URL.createObjectURL(blob); a.download='skunkworks-cloud-assessment.txt'; a.click(); URL.revokeObjectURL(a.href);
  });
  form.addEventListener('submit',(event)=>{
    event.preventDefault();
    if(!showSummary()) return;
    const subject='Cloud productivity assessment — '+(form.elements.company.value||'New enquiry');
    const language=document.documentElement.lang;
    const body=summary()+(messages ? '\n\nAssessment language: '+language : '');
    window.location.href='mailto:sales@skunkworks.africa?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
  });
  checkPersonas();
})();

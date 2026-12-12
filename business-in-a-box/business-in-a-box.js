(() => {
  'use strict';
  const form=document.querySelector('#enquiry-form');
  if(!form) return;
  const config=window.BUSINESS_BOX_CONFIG || {};
  const packageSelect=document.querySelector('#package');
  const status=document.querySelector('#form-status');
  const notice=document.querySelector('#service-notice');
  const submit=document.querySelector('#submit-enquiry');
  const review=document.querySelector('#review');
  const details=document.querySelector('#review-details');
  const phoneInput=form.querySelector('[name="phone"]');
  let captchaToken='', widget, priorPayload='', key='', uncertainPayload='';
  phoneInput.addEventListener('input',()=>phoneInput.setCustomValidity(''));
  function prepareReview(rows, message) {
    details.replaceChildren();
    for(const [label,value] of rows){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=label;dd.textContent=value;details.append(dt,dd)}
    const body=rows.map(row=>row.join(': ')).join('\n');
    document.querySelector('#prepare-email').href='mailto:sales@skunkworks.africa?subject='+encodeURIComponent('Business in a Box enquiry')+'&body='+encodeURIComponent(body);
    document.querySelector('#review-note').textContent=message;review.hidden=false;
  }
  const enabled=config.enabled===true && typeof config.apiUrl==='string' && /^https:\/\//.test(config.apiUrl) && !!config.turnstileSiteKey;
  for(const button of document.querySelectorAll('[data-package]')) button.addEventListener('click',()=>{packageSelect.value=button.dataset.package;document.querySelector('#enquiry').scrollIntoView({behavior:'auto'});packageSelect.focus({preventScroll:true});});
  if(enabled){
    notice.textContent='Send your enquiry securely to the Skunkworks sales team.';
    submit.textContent='Send enquiry →';
    document.querySelector('#turnstile-container').hidden=false;
    window.businessBoxTurnstileReady=()=>{widget=window.turnstile.render('#turnstile-container',{sitekey:config.turnstileSiteKey,callback:token=>{captchaToken=token},'expired-callback':()=>{captchaToken=''},'error-callback':()=>{captchaToken=''}})};
    const script=document.createElement('script');script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?onload=businessBoxTurnstileReady&render=explicit';script.async=true;script.defer=true;script.onerror=()=>{status.className='bib-note bib-error';status.textContent='Verification is unavailable. Please email sales@skunkworks.africa.'};document.head.append(script);
  }
  form.addEventListener('submit',async event=>{
    event.preventDefault();status.className='bib-note';status.textContent='';
    if(enabled){
      const phone=phoneInput.value.trim();
      phoneInput.setCustomValidity(phone && !/^[+\d][\d\s().-]{6,30}$/.test(phone)?'Enter a valid phone number without an extension.':'');
    }
    if(!form.reportValidity())return;
    const data=new FormData(form), services=data.getAll('services');
    if(data.get('package')==='custom' && services.length===0){status.className='bib-note bib-error';status.textContent='Choose at least one service for your custom box.';document.querySelector('#services-section').scrollIntoView({block:'center'});document.querySelector('input[name="services"]').focus({preventScroll:true});return;}
    const fields={firstName:data.get('firstName').trim(),surname:data.get('surname').trim(),phone:data.get('phone').trim(),email:data.get('email').trim(),businessName:data.get('businessName').trim(),package:data.get('package'),stage:data.get('stage'),users:data.get('users'),contactMethod:data.get('contactMethod'),services,notes:data.get('notes').trim(),privacyConsent:true};
    const rows=[['First name',fields.firstName],['Surname',fields.surname],['Mobile',fields.phone],['Email',fields.email],['Business',fields.businessName||'Not provided'],['Package',fields.package],['Business stage',fields.stage],['People requiring access',fields.users],['Preferred contact',fields.contactMethod],['Services',services.join(', ')||'None selected'],['Notes',fields.notes||'None']];
    if(!enabled){
      prepareReview(rows,'Nothing has been sent. The button below opens your email app with your details; you must send the email yourself.');
      review.focus();return;
    }
    const stable=JSON.stringify(fields);
    if(uncertainPayload && stable!==uncertainPayload){status.className='bib-note bib-error';status.textContent='We cannot confirm your previous enquiry. Please contact sales before submitting changed details to avoid a duplicate.';review.focus();return;}
    if(!captchaToken){status.className='bib-note bib-error';status.textContent=uncertainPayload?'We still cannot confirm your previous enquiry. Please contact sales before submitting again.':'Please complete the verification first.';return;}
    if(stable!==priorPayload){key=crypto.randomUUID();priorPayload=stable;}
    submit.disabled=true;status.textContent='Sending your enquiry…';
    try{const result=await fetch(config.apiUrl,{method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':key},body:JSON.stringify({...fields,turnstileToken:captchaToken}),credentials:'omit',cache:'no-store'});let reply={};try{reply=await result.json()}catch{}
      if((result.status===400 && reply.error==='Please check the required fields')||(result.status===403 && reply.error==='Please complete verification again')){
        status.className='bib-note bib-error';
        if(uncertainPayload){status.textContent='We still cannot confirm your previous enquiry. Please contact sales before submitting again to avoid a duplicate.';}
        else{status.textContent=result.status===400?'Please check the required fields and try again. Your enquiry was not sent.':'Please complete verification again. Your enquiry was not sent.';review.hidden=true;}
        return;
      }
      if(!result.ok||reply.ok!==true)throw new Error('Not accepted');status.textContent='Your enquiry was accepted by our email service. Reference: '+reply.reference+'. Our sales team will follow up.';form.reset();key='';priorPayload='';uncertainPayload='';review.hidden=true;}
    catch{uncertainPayload=stable;status.className='bib-note bib-error';status.textContent='We could not confirm your enquiry. Your details are still here. Please contact sales before submitting again to avoid a duplicate.';prepareReview(rows,'We cannot confirm whether your request was sent. Contact sales before sending another copy. The button below opens your email app and requires you to send it yourself.');}
    finally{submit.disabled=false;captchaToken='';if(window.turnstile && widget!==undefined)window.turnstile.reset(widget)}
  });
  submit.disabled=false;
})();


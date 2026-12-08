import {sections, active, errorsFor, buildSummary, exclusive, mailto} from './model.mjs';
const $=id=>document.getElementById(id);
const el=(tag,attrs={},content='')=>{const n=document.createElement(tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);n.textContent=content;return n;};
const answers=Object.create(null);
let step=0,visited=0,reviewed='';
const wizard=$('sales-wizard'),fields=$('sales-fields'),review=$('sales-review'),errors=$('sales-errors'),jump=$('section-select');
const questionId=q=>'q-'+q.id;
function updateConditions(){
  for(const q of sections[step].questions){
    const wrapper=$(questionId(q));
    if(!wrapper)continue;
    wrapper.hidden=!active(q,answers);
    for(const control of wrapper.querySelectorAll('input,select,textarea'))control.disabled=wrapper.hidden;
    if(wrapper.hidden){delete answers[q.id];delete answers[q.id+'-other'];for(const control of wrapper.querySelectorAll('input,select,textarea')){if(control.type==='checkbox'||control.type==='radio')control.checked=false;else control.value='';}}
    const other=wrapper.querySelector('.sales-other');
    if(other){const v=answers[q.id];other.hidden=wrapper.hidden||!(Array.isArray(v)?v.includes('Other'):v==='Other');other.querySelector('input').disabled=other.hidden;if(other.hidden){delete answers[q.id+'-other'];other.querySelector('input').value='';}}
  }
}
function changed(q,v){answers[q.id]=v;reviewed='';review.hidden=true;updateConditions();}
function labelledField(label,id,control){const wrap=el('div',{class:'form-field'});wrap.append(el('label',{for:id},label),control);return wrap;}
function selectControl(id,opts,value){const select=el('select',{id});select.append(el('option',{value:''},'Choose an option'));for(const opt of opts)select.append(el('option',{value:opt},opt));select.value=value||'';return select;}
function renderQuestion(q){
  const id=questionId(q), controlId=id+'-input', label=q.id+'. '+q.label+(q.type==='link'?'':q.required?' (required)':' (optional)');
  const wrap=el('fieldset',{id,class:'field-group sales-question'});
  wrap.append(el('legend',{},label));
  if(q.help)wrap.append(el('p',{class:'field-help',id:id+'-help'},q.help));
  if(q.type==='link'){
    wrap.append(el('a',{href:q.href,target:'_blank',rel:'noopener noreferrer'},'Open Skills Development Assessment (new tab)'));return wrap;
  }
  const describe=n=>{if(q.help)n.setAttribute('aria-describedby',id+'-help');return n;};
  if(q.type==='multi'){
    const choices=el('div',{class:'discovery-choices compact-choices'});
    for(let i=0;i<q.options.length;i++){
      const option=q.options[i],cid=controlId+'-'+i, input=describe(el('input',{id:cid,type:'checkbox',value:option}));
      input.checked=(answers[q.id]||[]).includes(option);
      const lbl=el('label',{for:cid});lbl.append(input,el('span',{},option));choices.append(lbl);
      input.addEventListener('change',()=>{
        if(input.checked && option===exclusive)for(const peer of choices.querySelectorAll('input'))if(peer!==input)peer.checked=false;
        if(input.checked && option!==exclusive)for(const peer of choices.querySelectorAll('input'))if(peer.value===exclusive)peer.checked=false;
        changed(q,[...choices.querySelectorAll('input:checked')].map(n=>n.value));
      });
    }
    wrap.append(choices);
  }else if(q.type==='matrix'){
    const matrix=el('div',{class:'sales-matrix'});
    q.options.forEach((option,i)=>{const cid=controlId+'-'+i,control=describe(selectControl(cid,['Yes','No'],answers[q.id]?.[option]));matrix.append(labelledField(option+' (required)',cid,control));control.addEventListener('change',()=>changed(q,{...(answers[q.id]||{}),[option]:control.value}));});
    wrap.append(matrix);
  }else{
    const control=q.type==='single'?selectControl(controlId,q.options,answers[q.id]):q.type==='long'?el('textarea',{id:controlId,rows:'4',maxlength:'3000'}):el('input',{id:controlId,type:q.type,maxlength:q.type==='url'?'2048':'250',autocomplete:({'1':'name','2':'tel','3':'tel','4':'email','7':'url'})[q.id]||'off'});
    control.value=answers[q.id]||'';
    control.setAttribute('aria-label',label);
    if(q.required)control.setAttribute('aria-required','true');
    describe(control);
    const block=el('div',{class:'form-field'});block.append(control);wrap.append(block);
    control.addEventListener(q.type==='single'||q.type==='date'?'change':'input',()=>changed(q,control.value));
  }
  if(q.options.includes('Other')){
    const cid=id+'-other',control=el('input',{id:cid,type:'text',maxlength:'250'});control.value=answers[q.id+'-other']||'';
    const other=labelledField('Please specify Other (required when selected)',cid,control);other.classList.add('sales-other');wrap.append(other);
    control.addEventListener('input',()=>{answers[q.id+'-other']=control.value;reviewed='';});
  }
  return wrap;
}
function clearErrors(){errors.hidden=true;errors.querySelector('ul').replaceChildren();fields.querySelectorAll('[aria-invalid]').forEach(n=>{n.removeAttribute('aria-invalid');const desc=n.getAttribute('aria-describedby')||'';const kept=desc.split(' ').filter(x=>!x.endsWith('-error'));if(kept.filter(Boolean).length)n.setAttribute('aria-describedby',kept.join(' '));else n.removeAttribute('aria-describedby');});fields.querySelectorAll('.sales-error').forEach(n=>n.remove());}
function displayErrors(list){
  clearErrors();const ul=errors.querySelector('ul');
  for(const {id,message} of list){
    const q=sections[step].questions.find(x=>x.id===id),wrapper=$(questionId(q));if(!wrapper)continue;
    const errId=wrapper.id+'-error';wrapper.append(el('p',{id:errId,class:'sales-error'},message));
    const control=wrapper.querySelector('input:not(:disabled),select:not(:disabled),textarea:not(:disabled)');
    if(control){control.setAttribute('aria-invalid','true');control.setAttribute('aria-describedby',[control.getAttribute('aria-describedby'),errId].filter(Boolean).join(' '));}
    const a=el('a',{href:'#'+wrapper.id},q.id+'. '+q.label+': '+message);a.addEventListener('click',e=>{e.preventDefault();control?.focus();});const li=el('li');li.append(a);ul.append(li);
  }
  errors.hidden=false;errors.focus();
}
function render(focus=true){
  review.hidden=true;reviewed='';wizard.hidden=false;clearErrors();
  const s=sections[step];$('step-title').textContent=s.title;
  $('progress-label').textContent='Section '+(step+1)+' of '+sections.length+' — '+s.title;
  $('sales-progress').value=step+1;
  jump.replaceChildren(...sections.slice(0,visited+1).map((s,i)=>el('option',{value:String(i)},(i+1)+'. '+s.title)));jump.value=String(step);
  fields.replaceChildren(...s.questions.map(renderQuestion));updateConditions();
  $('previous-step').disabled=step===0;$('next-step').textContent=step===sections.length-1?'Review application':'Next section';
  if(focus)$('step-title').focus();
}
$('previous-step').addEventListener('click',()=>{if(step>0){step--;render();}});
jump.addEventListener('change',()=>{step=Number(jump.value);render();});
$('next-step').addEventListener('click',()=>{
  const current=errorsFor(sections[step].questions,answers);if(current.length){displayErrors(current);return;}
  if(step<sections.length-1){step++;visited=Math.max(step,visited);render();return;}
  const first=sections.findIndex(s=>errorsFor(s.questions,answers).length);
  if(first!==-1){step=first;render(false);displayErrors(errorsFor(sections[step].questions,answers));return;}
  reviewed=buildSummary(answers);$('sales-summary').value=reviewed;wizard.hidden=true;review.hidden=false;$('handoff-status').textContent='';review.focus();
});
$('edit-answers').addEventListener('click',()=>{reviewed='';$('sales-summary').value='';render();});
$('download-summary').addEventListener('click',()=>{if(!reviewed)return;const url=URL.createObjectURL(new Blob([reviewed],{type:'text/plain;charset=utf-8'}));const a=el('a',{href:url,download:'skunkworks-sales-application.txt'});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);$('handoff-status').textContent='Download requested. Attach the summary and CV to your email.';});
$('copy-summary').addEventListener('click',async()=>{if(!reviewed)return;try{await navigator.clipboard.writeText(reviewed);$('handoff-status').textContent='Summary copied. Paste it into your email.';}catch{$('sales-summary').focus();$('sales-summary').select();$('handoff-status').textContent='Clipboard unavailable. The text is selected; copy it manually or download it.';}});
$('open-email').addEventListener('click',()=>{if(!reviewed)return;$('handoff-status').textContent='Opening an email draft. Attach the summary and CV, add your full name to the subject and send it yourself.';window.location.href=mailto;});
render(false);

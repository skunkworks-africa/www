(() => {
  'use strict';
  const form = document.querySelector('#technology-assessment-form');
  if (!form) return;
  const sections = [...form.querySelectorAll(':scope > .form-section')];
  if (sections.length !== 7) return;
  const [company, assets, spend, payments, support, goals, review] = sections;
  const content = section => section.lastElementChild;
  const create = (tag, attrs = {}, value = '') => {
    const node = document.createElement(tag);
    for (const [key, val] of Object.entries(attrs)) node.setAttribute(key, val);
    node.textContent = value;
    return node;
  };
  const headings = ['Your priorities', 'What you use', 'Add useful details', 'Your business', 'Review & send'];
  const heading = (section, title) => { section.querySelector('h2').textContent = title; };
  const disclosure = (title, nodes, open = false) => {
    const details = create('details', {class:'wizard-disclosure'});
    if (open) details.open = true;
    details.append(create('summary', {}, title), ...nodes);
    return details;
  };
  const field = name => form.elements.namedItem(name)?.closest('label');
  const moveFields = (target, names) => {
    const grid = create('div', {class:'field-grid'});
    for (const name of names) { const label = field(name); if (label) grid.append(label); }
    target.append(grid);
  };
  const datalist = (name, values) => {
    const input = form.elements.namedItem(name);
    if (!input) return;
    const list = create('datalist', {id:'suggest-' + name});
    for (const value of values) list.append(create('option', {value}));
    input.setAttribute('list', list.id);
    form.append(list);
  };
  datalist('industry', ['Technology','Retail & e-commerce','Education','Financial services','Healthcare','Manufacturing','Logistics','Professional services','Government','Non-profit','Other']);
  datalist('jobTitle', ['Owner / CEO','IT Manager / CIO','Finance / Procurement','Operations','HR / Learning','Other']);
  datalist('hardwareVendors', ['Dell','Lenovo','HP','Apple','Cisco','HPE','Microsoft','Other']);
  datalist('mobileCarriers', ['Vodacom','MTN','Telkom','Cell C','Rain','Other']);
  // Keep exact field names, values, numeric quantities and original submission contract.
  const extras = create('div');
  moveFields(extras, ['phone','companyRegistration','vatNumber','jobTitle','location','website','industry','employees','locations','classification','contactMethod']);
  content(company).append(disclosure('Add business profile & contact preferences', [extras]));
  const training = goals.querySelector('.field-grid');
  const notes = field('notes');
  const trainingDetails = disclosure('Training preferences', [training]);
  content(goals).append(trainingDetails, disclosure('Add another comment', [notes]));
  heading(goals, headings[0]);
  content(goals).querySelector('h2').after(create('p',{class:'helper'},'Choose anything you want to improve. You can select more than one, or continue if you are not sure.'));
  const groups = [...spend.querySelectorAll('fieldset.category')];
  heading(spend, headings[1]);
  for (const group of groups) {
    const title = group.querySelector('legend').textContent;
    const wrapper = disclosure(title, [group]);
    content(spend).append(wrapper);
    group.querySelector('legend').classList.add('wizard-visually-hidden');
  }
  const detailStep = create('section', {class:'form-section wizard-details'});
  const detailBody = create('div');
  detailBody.append(create('h2',{},headings[2]),create('p',{class:'helper'},'Open only the areas you know about. Estimates are welcome, and every area here is optional.'));
  const mobile = assets.querySelector('fieldset.category');
  const mobileDetails = disclosure('Mobile devices & SIM contracts', [mobile]);
  content(assets).append(mobileDetails);
  const assetDetails = disclosure('Devices & infrastructure', [assets]);
  const paymentDetails = disclosure('Supplier payments & monthly costs', [payments]);
  const supportDetails = disclosure('IT support, contracts & renewals', [support]);
  detailBody.append(assetDetails,paymentDetails,supportDetails);
  detailStep.append(detailBody);
  form.append(goals,spend,detailStep,company,review);
  heading(company,headings[3]);
  heading(review,headings[4]);
  const steps = [goals,spend,detailStep,company,review];
  const top = create('div',{class:'wizard-progress'});
  const progressText = create('p',{class:'wizard-progress-label','aria-live':'polite'});
  const bar = create('progress',{max:'5',value:'1','aria-label':'Assessment progress'});
  const tabs = create('ol',{class:'wizard-track','aria-label':'Assessment sections'});
  let index = 0, furthest = 0;
  const buttons = headings.map((name,i)=>{
    const li = create('li');
    const button = create('button',{type:'button'},name);
    button.addEventListener('click',()=>{ if(i<=furthest && (i<=index || validCurrent())) show(i); });
    li.append(button);tabs.append(li);return button;
  });
  top.append(progressText,bar,tabs);
  form.prepend(top);
  const summary = create('div',{class:'wizard-summary','aria-live':'polite'});
  content(review).querySelector('h2').after(summary);
  const nav = create('div',{class:'wizard-nav'});
  const back = create('button',{type:'button',class:'button button-secondary'},'Back');
  const next = create('button',{type:'button',class:'button button-primary'},'Continue');
  nav.append(back,next);
  form.append(nav);
  const checked = name => [...form.querySelectorAll('input[name="'+name+'"]:checked')].map(e=>e.value);
  function refresh() {
    const interests = checked('interests'), categories = checked('spendCategories');
    trainingDetails.hidden = !interests.some(v=>/training|certification/i.test(v)) && ![...training.querySelectorAll('input,select')].some(field=>field.value);
    for (const group of groups) {
      const count = group.querySelectorAll(':checked').length;
      const label = group.parentElement.querySelector('summary');
      label.textContent = group.querySelector('legend').textContent + (count ? ' · '+count+' selected' : '');
    }
    const rows = [...form.querySelectorAll('.payment')].filter(row=>[...row.querySelectorAll('[data-key="supplier"],[data-key="service"],[data-key="amount"]')].some(e=>e.value.trim()));
    const items = [['Priorities',interests.join(', ') || 'Not specified'],['Technology categories',categories.length ? categories.join(', ') : 'Not specified'],['Supplier payments',String(rows.length)],['Business',form.elements.company.value || 'Not specified']];
    summary.replaceChildren(...items.map(([label,value])=>{const div=create('div');div.append(create('strong',{},label),create('p',{},value));return div;}));
  }
  function reveal(element) {
    for(let parent=element.parentElement;parent && parent!==form;parent=parent.parentElement)
      if(parent.tagName==='DETAILS') parent.open=true;
  }
  function validCurrent() {
    const invalid = steps[index].querySelector(':invalid');
    if(!invalid) return true;
    reveal(invalid);invalid.reportValidity();invalid.focus();return false;
  }
  function show(i, focus=true) {
    index=i;furthest=Math.max(furthest,i);
    steps.forEach((section,n)=>{section.hidden=n!==i;});
    buttons.forEach((button,n)=>{
      button.disabled=n>furthest;
      if(n===i) button.setAttribute('aria-current','step'); else button.removeAttribute('aria-current');
      button.classList.toggle('completed',n<i);
    });
    progressText.textContent='Step '+(i+1)+' of '+steps.length+' · '+headings[i];
    bar.value=i+1;
    back.hidden=i===0;next.hidden=i===steps.length-1;
    next.textContent=i===2?'Continue to business details':'Continue';
    if(i===2){
      const categories=checked('spendCategories'), interests=checked('interests');
      if(categories.some(v=>/laptops|servers|printers|networking|leasing|mobile/i.test(v)) || interests.some(v=>/hardware/i.test(v))) assetDetails.open=true;
      if(categories.some(v=>/mobile|SIM/i.test(v))) mobileDetails.open=true;
      if(interests.some(v=>/supplier|cost reduction/i.test(v))) paymentDetails.open=true;
      if(interests.some(v=>/managed IT|cybersecurity/i.test(v))) supportDetails.open=true;
    }
    refresh();
    if(focus){const h=steps[i].querySelector('h2');h.setAttribute('tabindex','-1');h.focus({preventScroll:true});top.scrollIntoView({block:'start'});}
  }
  back.addEventListener('click',()=>show(index-1));
  next.addEventListener('click',()=>{if(validCurrent())show(index+1);});
  form.addEventListener('input',refresh);
  form.addEventListener('change',refresh);
  form.addEventListener('submit',event=>{
    if(index!==steps.length-1){event.preventDefault();event.stopImmediatePropagation();if(validCurrent())show(index+1);return;}
    const invalid=form.querySelector(':invalid');
    if(invalid){
      event.preventDefault();event.stopImmediatePropagation();
      const destination=steps.findIndex(step=>step.contains(invalid));
      if(destination>=0)show(destination);
      reveal(invalid);invalid.reportValidity();invalid.focus();return;
    }
    const partial=[...form.querySelectorAll('.payment')].find(row=>{const field=key=>row.querySelector('[data-key='+key+']').value.trim();return ['supplier','service','category','amount','quantity','renewal','contract'].some(key=>field(key)) && (!field('supplier')||!field('service'));});
    if(partial){event.preventDefault();event.stopImmediatePropagation();show(2);paymentDetails.open=true;const missing=partial.querySelector('[data-key=supplier]').value.trim()?partial.querySelector('[data-key=service]'):partial.querySelector('[data-key=supplier]');const message=create('p',{class:'helper','role':'alert'},'Complete the supplier and service, or remove this unfinished payment.');partial.querySelector('[role=alert]')?.remove();partial.prepend(message);missing.focus();}
  },true);
  form.addEventListener('reset',()=>setTimeout(refresh,0));
  // Suggestions for newly added payment rows, without restricting custom suppliers.
  const supplierList=create('datalist',{id:'wizard-suppliers'});
  for(const value of ['Microsoft','Vodacom','MTN','Telkom','Google','Amazon Web Services','Adobe','Sage','Xero','Shopify','Afrihost','Dell','Lenovo','HP'])supplierList.append(create('option',{value}));
  form.append(supplierList);
  const updateSuppliers=()=>{for(const input of form.querySelectorAll('[data-key="supplier"]'))input.setAttribute('list',supplierList.id);refresh();};
  new MutationObserver(updateSuppliers).observe(form.querySelector('#payments'),{childList:true});
  updateSuppliers();
  form.classList.add('wizard-enabled');
  show(0,false);
})();

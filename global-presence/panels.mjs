import {markets,marketEnquiryHref,comparisonMarkets,MAX_COMPARISON_MARKETS,serviceTopics,serviceEnquiryHref} from './markets.mjs';
import {panelLocale,panelText} from './panel-i18n.mjs';

// Each page owns one panel controller; the map supplies selection and navigation.
export function createPanels({getSelected,onShowMarket}){
const $=id=>document.getElementById(id);
const marketCodes=new Set(markets.map(m=>m.code));
let locale='en-ZA';
const t=(key,values)=>panelText(locale,key,values);
const servicePick=$('gp-service-topic'),serviceContext=$('gp-service-context'),serviceEnquiry=$('gp-service-enquiry');
function refreshServiceEnquiry(){
  const selected=getSelected();
  const market=markets.find(m=>m.code===selected);
  const topic=serviceTopics.find(t=>t.id===servicePick.value);
  const href=serviceEnquiryHref(selected,servicePick.value);
  const message=href?t('serviceContext',{topic:t('topic.'+topic.id),country:market.country}):t('serviceEmpty');
  if(serviceContext.textContent!==message)serviceContext.textContent=message;
  serviceEnquiry.hidden=!href;
  if(href)serviceEnquiry.setAttribute('href',href);
  else serviceEnquiry.removeAttribute('href');
}
function initServices(){
  for(const topic of serviceTopics){
    const option=document.createElement('option');
    option.value=topic.id;option.textContent=topic.label;servicePick.append(option);
  }
  servicePick.addEventListener('change',refreshServiceEnquiry);
  refreshServiceEnquiry();
  $('gp-service-controls').hidden=false;
}
const compareSection=$('gp-compare'),comparePick=$('gp-compare-pick'),compareAdd=$('gp-compare-add');
const compareClear=$('gp-compare-clear'),compareSelected=$('gp-compare-selected');
const compareResults=$('gp-compare-results'),compareStatus=$('gp-compare-status');
let comparedCodes=[];
function refreshComparisonControls(){
  const selected=getSelected();
  const full=comparedCodes.length>=MAX_COMPARISON_MARKETS;
  for(const option of comparePick.options)option.disabled=comparedCodes.includes(option.value);
  if(comparedCodes.includes(comparePick.value))comparePick.value='';
  compareAdd.disabled=full||!marketCodes.has(comparePick.value);
  compareSelected.disabled=full||!selected||comparedCodes.includes(selected);
  compareClear.disabled=comparedCodes.length===0;
}
function addComparison(code){
  const next=comparisonMarkets([...comparedCodes,code]).map(m=>m.code);
  if(next.length===comparedCodes.length)return;
  comparedCodes=next;
  comparePick.value='';
  renderComparison();
  comparePick.focus();
}
function renderComparison(){
  const compared=comparisonMarkets(comparedCodes);
  compareResults.replaceChildren();
  for(const market of compared){
    const card=document.createElement('article');card.className='gp-compare-card';
    card.dataset.market=market.code;
    const heading=document.createElement('h4');heading.textContent=market.country;heading.lang='en-ZA';
    const fields=document.createElement('dl');
    for(const [label,value] of [[t('region'),t('region.'+market.region)],[t('relationship'),t('status.'+market.status)],[t('code'),market.code]]){
      const dt=document.createElement('dt'),dd=document.createElement('dd');
      dt.textContent=label;dd.textContent=value;fields.append(dt,dd);
    }
    const actions=document.createElement('div');actions.className='gp-share';
    const show=document.createElement('button');show.type='button';show.textContent=t('show');
    show.setAttribute('aria-label',t('showLabel',{country:market.country}));
    show.addEventListener('click',()=>onShowMarket(market));
    const enquiry=document.createElement('a');enquiry.href=marketEnquiryHref(market.code);enquiry.textContent=t('email');
    enquiry.setAttribute('aria-label',t('emailLabel',{country:market.country}));
    const remove=document.createElement('button');remove.type='button';remove.textContent=t('remove');
    remove.setAttribute('aria-label',t('removeLabel',{country:market.country}));
    remove.addEventListener('click',()=>{
      comparedCodes=comparedCodes.filter(code=>code!==market.code);
      renderComparison();
      comparePick.focus();
    });
    actions.append(show,enquiry);
    if (market.website) {
      const website = document.createElement('a');
      website.href = market.website;
      website.textContent = t('countryWebsite', {country: market.country});
      actions.append(website);
    }
    actions.append(remove);card.append(heading,fields,actions);compareResults.append(card);
  }
  const message=t('count',{count:compared.length,max:MAX_COMPARISON_MARKETS})+
    (compared.length===MAX_COMPARISON_MARKETS?t('full'):'');
  if(compareStatus.textContent!==message)compareStatus.textContent=message;
  refreshComparisonControls();
}
function initComparison(){
  for(const market of [...markets].sort((a,b)=>a.country.localeCompare(b.country,'en'))){
    const option=document.createElement('option');option.value=market.code;option.textContent=market.country;comparePick.append(option);
  }
  comparePick.addEventListener('change',refreshComparisonControls);
  compareAdd.addEventListener('click',()=>addComparison(comparePick.value));
  compareSelected.addEventListener('click',()=>addComparison(getSelected()));
  compareClear.addEventListener('click',()=>{comparedCodes=[];comparePick.value='';renderComparison();comparePick.focus();});
  renderComparison();compareSection.hidden=false;
}

const languageBox=document.createElement('div');languageBox.className='gp-compare-controls';
const languageLabel=document.createElement('label');languageLabel.htmlFor='gp-panel-language';
const languagePick=document.createElement('select');languagePick.id='gp-panel-language';
for(const [value,label] of [['en-ZA','English'],['fr','Français'],['pt-PT','Português (Portugal)']]){
  const option=document.createElement('option');option.value=value;option.textContent=label;option.lang=value;languagePick.append(option);
}
const languageNote=document.createElement('p');languageNote.id='gp-panel-language-note';languagePick.setAttribute('aria-describedby',languageNote.id);
languageBox.append(languageLabel,languagePick,languageNote);
$('gp-services-title').before(languageBox);
function applyLocale(value){
  locale=panelLocale(value);
  languagePick.value=locale;
  $('gp-services').lang=locale;compareSection.lang=locale;compareSelected.lang=locale;
  languageLabel.textContent=t('language');languageNote.textContent=t('note');
  const texts=[
    [$('gp-services-title'),'serviceTitle'],[$('gp-services-title').nextElementSibling,'serviceHelp'],
    [document.querySelector('label[for="gp-service-topic"]'),'serviceInterest'],
    [servicePick.options[0],'chooseService'],[serviceEnquiry,'prepare'],
    [$('gp-compare-title'),'comparisonTitle'],[$('gp-compare-help'),'comparisonHelp'],
    [document.querySelector('label[for="gp-compare-pick"]'),'chooseMarket'],
    [comparePick.options[0],'selectCountry'],[compareAdd,'addMarket'],[compareClear,'clearComparison'],
    [compareSelected,'addSelected']
  ];
  for(const [node,key] of texts)node.textContent=t(key);
  compareResults.setAttribute('aria-label',t('comparedMarkets'));
  for(const topic of serviceTopics){
    const link=document.querySelector('#gp-services a[data-service="'+topic.id+'"]');
    if(link)link.textContent=t('topic.'+topic.id);
    const option=[...servicePick.options].find(o=>o.value===topic.id);
    if(option)option.textContent=t('topic.'+topic.id);
  }
  refreshServiceEnquiry();renderComparison();
}
languagePick.addEventListener('change',()=>{
  applyLocale(languagePick.value);
  try{sessionStorage.setItem('gp-panel-language',locale);}catch{}
});
initComparison();initServices();
try{locale=panelLocale(sessionStorage.getItem('gp-panel-language'));}catch{}
applyLocale(locale);
return {refresh(){refreshServiceEnquiry();refreshComparisonControls();}};

}

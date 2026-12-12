const routes=Object.freeze({
  employee:{
    kicker:'Employee access',
    title:'Continue to Microsoft 365',
    copy:'Use your Skunkworks work account to continue to Microsoft 365 and approved employee applications.',
    action:'Continue to Microsoft 365',
    href:'https://myapps.microsoft.com/',
    note:'You will continue to Microsoft’s secure sign-in experience. Skunkworks never asks for your password on this page.'
  },
  customer:{
    kicker:'Customer access',
    title:'Your customer workspace is being prepared.',
    copy:'Secure access to quotes, services and support will be available here once the customer workspace passes its release gate.',
    action:'Contact customer support',
    href:'/#contact',
    note:'No customer sign-in is requested on this page while the secure workspace is not yet available.'
  },
  partner:{
    kicker:'Partner access',
    title:'Your partner workspace is being prepared.',
    copy:'Secure partner access will be available here once the partner workspace passes its release gate.',
    action:'Partner onboarding',
    href:'/resellers/',
    note:'No partner sign-in is requested on this page while the secure workspace is not yet available.'
  },
  academy:{
    kicker:'Academy access',
    title:'Continue to Skunkworks Academy',
    copy:'Sign in to access your learning, labs, certification pathways and Academy services.',
    action:'Continue to Academy',
    href:'https://portal.skunkworksacademy.com/',
    note:'You will continue to the Academy’s secure sign-in experience.'
  }
});
const root=document.querySelector('[data-account-access]');
if(root){
  const choices=[...root.querySelectorAll('[data-account-choice]')];
  const kicker=root.querySelector('[data-account-kicker]');
  const title=root.querySelector('[data-account-title]');
  const copy=root.querySelector('[data-account-copy]');
  const action=root.querySelector('[data-account-action]');
  const note=root.querySelector('[data-account-note]');
  const keyFromUrl=()=>new URL(window.location.href).searchParams.get('destination');
  const valid=(key)=>Object.hasOwn(routes,key)?key:'employee';
  const select=(rawKey,{persist=true}={})=>{
    const key=valid(rawKey);
    const route=routes[key];
    choices.forEach(choice=>{if(choice.dataset.accountChoice===key)choice.setAttribute('aria-current','page');else choice.removeAttribute('aria-current');});
    kicker.textContent=route.kicker;
    title.textContent=route.title;
    copy.textContent=route.copy;
    action.textContent=route.action;
    action.href=route.href;
    note.textContent=route.note;
    if(persist){
      const url=new URL(window.location.href);
      url.searchParams.set('destination',key);
      window.history.replaceState({},'',url);
    }
  };
  choices.forEach(choice=>choice.addEventListener('click',(event)=>{event.preventDefault();select(choice.dataset.accountChoice);}));
  select(keyFromUrl(),{persist:false});
}

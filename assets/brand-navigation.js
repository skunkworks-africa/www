(() => {
 const header=document.querySelector('.sk-global-header'); if(!header)return;
 const mobileNav=document.querySelector('#sk-navigation nav');
 if(mobileNav){
  const groups=[['Explore',[]],['Tools and resources',[]],['Accounts',[]]];
  [...mobileNav.querySelectorAll('a')].forEach(link=>{
   const href=link.getAttribute('href')||'';
   const group=href.startsWith('/account/')?groups[2]:
     (href.startsWith('/#')||href==='https://www.skunkworksacademy.com/'||href==='https://store.skunkworks.africa/')?groups[0]:groups[1];
   group[1].push(link);
  });
  mobileNav.replaceChildren(...groups.filter(([,links])=>links.length).map(([label,links])=>{
   const details=document.createElement('details');
   const summary=document.createElement('summary');
   summary.textContent=label;
   details.append(summary,...links);
   return details;
  }));
 }
 const dropdowns=[...header.querySelectorAll('details')];
 const closeDropdowns=(except)=>dropdowns.forEach(d=>{if(d!==except)d.open=false;});
 dropdowns.forEach(d=>d.addEventListener('toggle',()=>{if(d.open)closeDropdowns(d);}));
 document.addEventListener('click',e=>{dropdowns.forEach(d=>{if(!d.contains(e.target))d.open=false;});});
 const drawer=document.getElementById('sk-navigation');
 if(drawer){
  drawer.addEventListener('click',event=>{
   if(event.target!==drawer)return;
   const box=drawer.getBoundingClientRect();
   if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)drawer.close();
  });
  let start=null;
  drawer.addEventListener('touchstart',event=>{
   if(event.touches.length!==1){start=null;return;}
   const touch=event.touches[0],box=drawer.getBoundingClientRect();
   start=touch.clientX>=box.left&&touch.clientX<=box.right?{x:touch.clientX,y:touch.clientY}:null;
  },{passive:true});
  drawer.addEventListener('touchend',event=>{
   if(!start||event.changedTouches.length!==1){start=null;return;}
   const touch=event.changedTouches[0],dx=touch.clientX-start.x,dy=touch.clientY-start.y;
   start=null;
   if(dx<=-75&&Math.abs(dx)>Math.abs(dy)*1.5)drawer.close();
  },{passive:true});
  drawer.addEventListener('touchcancel',()=>{start=null},{passive:true});
 }
 const openDialog=(id,trigger)=>{const d=document.getElementById(id);if(!d||d.open)return;closeDropdowns();d.showModal();d.addEventListener('close',()=>trigger?.focus(),{once:true});(d.querySelector('input') || d.querySelector('button'))?.focus();};
 header.querySelectorAll('[data-sk-open]').forEach(b=>b.addEventListener('click',()=>openDialog(b.dataset.skOpen,b)));
 document.querySelectorAll('.sk-nav-dialog').forEach(d=>{d.querySelector('[data-sk-close]').addEventListener('click',()=>d.close());d.querySelectorAll('nav a').forEach(a=>a.addEventListener('click',()=>d.close()));});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){const dialog=document.querySelector('.sk-nav-dialog[open]');if(dialog){e.preventDefault();dialog.close();return;}const active=dropdowns.find(d=>d.open);if(active){closeDropdowns();active.querySelector('summary').focus();}}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!document.querySelector('dialog[open]')){e.preventDefault();openDialog('sk-search',header.querySelector('[data-sk-open="sk-search"]'));}},true);
 const input=document.getElementById('sk-search-input'), results=[...document.querySelectorAll('#sk-search nav a')], count=document.querySelector('[data-sk-count]');
 const filter=()=>{const q=input.value.trim().toLowerCase();results.forEach(a=>a.hidden=!a.textContent.toLowerCase().includes(q));count.textContent=results.filter(a=>!a.hidden).length+' destinations';};input.addEventListener('input',filter);filter();
 const theme=header.querySelector('[data-sk-theme]');theme.addEventListener('click',()=>{const root=document.documentElement;const dark=root.dataset.theme==='dark'||(root.dataset.theme!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches);const next=dark?'light':'dark';root.dataset.theme=next;try{localStorage.setItem('skunkworks-theme',next);document.cookie='skunkworks-theme='+next+'; Path=/; Max-Age=31536000; SameSite=Lax; Secure';}catch(_){}});
 matchMedia('(min-width: 901px)').addEventListener('change',e=>{const d=document.getElementById('sk-navigation');if(e.matches&&d.open)d.close();});
})();

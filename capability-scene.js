/* Load the self-hosted Three.js scene near the viewport; native routes work first. */
(() => {
  const root=document.querySelector('[data-capability-explorer]');
  if(!root)return;
  let started=false;
  async function boot(){
    if(started)return;started=true;
    try{await import('/assets/capability-city.bundle.js');}
    catch{root.dataset.renderer='fallback';}
  }
  if('IntersectionObserver' in window){
    const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){observer.disconnect();void boot();}},{rootMargin:'200px'});
    observer.observe(root);
  }else void boot();
  root.addEventListener('focusin',()=>void boot(),{once:true});
})();

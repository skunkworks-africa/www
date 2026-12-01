/* Finite SVG motion; interactive sample-state preview. No customer information is collected. */
(() => {
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 for(const button of document.querySelectorAll('[data-ix-preview]')){
  const card=button.closest('.ix-card'),image=card.querySelector('img'),status=card.querySelector('[role="status"]');
  const original=image.getAttribute('src');let count=0;button.disabled=false;
  button.addEventListener('click',()=>{status.textContent=button.dataset.previewResult;button.setAttribute('aria-pressed','true');if(!reduced.matches)image.src=original+'?preview='+ ++count;});
  button.setAttribute('aria-pressed','false');
 }
})();

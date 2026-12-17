// Shared navigation for the staging storefront. Existing forms still use app.js.
(()=>{
 const q=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
 function close(){for(const id of ['editorial-search','editorial-mobile-menu']){const el=q('#'+id);if(el)el.hidden=true;}for(const el of all('[data-editorial-search-toggle],.editorial-menu-toggle'))el.setAttribute('aria-expanded','false');q('.editorial-menu-toggle')?.setAttribute('aria-label','Menüyü aç');}
 document.addEventListener('click',e=>{
  const search=e.target.closest('[data-editorial-search-toggle]'),menu=e.target.closest('.editorial-menu-toggle');
  if(search){const form=q('#editorial-search'),open=form.hidden;close();form.hidden=!open;search.setAttribute('aria-expanded',String(open));if(open)q('#editorial-search-input').focus();}
  if(menu){const nav=q('#editorial-mobile-menu'),open=nav.hidden;close();nav.hidden=!open;menu.setAttribute('aria-expanded',String(open));menu.setAttribute('aria-label',open?'Menüyü kapat':'Menüyü aç');}
 });
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){const active=document.activeElement,fromSearch=q('#editorial-search')?.contains(active),fromMenu=q('#editorial-mobile-menu')?.contains(active);close();if(fromSearch)q('[data-editorial-search-toggle]')?.focus();if(fromMenu)q('.editorial-menu-toggle')?.focus();}});
 for(const a of all('header nav a')){const target=new URL(a.href,location.href),here=new URL(location.href);if(target.pathname===here.pathname&&target.search===here.search)a.setAttribute('aria-current','page');}
})();

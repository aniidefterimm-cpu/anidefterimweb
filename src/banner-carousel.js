function initBannerCarousels(){for(const root of document.querySelectorAll('[data-banner-carousel]')){
 if(root.dataset.initialized)return;root.dataset.initialized='1';
 const slides=[...root.querySelectorAll('[data-banner-slide]')],dots=[...root.querySelectorAll('[data-banner-go]')],play=root.querySelector('[data-banner-play]'),status=root.querySelector('.store-carousel-status');if(slides.length<2)continue;
 let index=0,timer=null,playing=root.dataset.autoplay==='1'&&!matchMedia('(prefers-reduced-motion: reduce)').matches,hover=false,touch=null,swiped=false;
 const stop=()=>{clearTimeout(timer);timer=null;},label=()=>{if(!play)return;play.setAttribute('aria-label',playing?'Otomatik geçişi durdur':'Otomatik geçişi başlat');play.textContent=playing?'Ⅱ':'▷';};
 function schedule(){stop();if(playing&&!hover&&!root.contains(document.activeElement)&&!document.hidden)timer=setTimeout(()=>show(index+1,false),Math.max(3,Number(root.dataset.interval)||8)*1000);}
 function show(next,announce=true){index=(next+slides.length)%slides.length;slides.forEach((s,i)=>s.hidden=i!==index);dots.forEach((d,i)=>d.setAttribute('aria-current',String(i===index)));if(announce)status.textContent=(index+1)+' / '+slides.length;label();schedule();}
 root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-banner-prev'))show(index-1);if(b.hasAttribute('data-banner-next'))show(index+1);if(b.hasAttribute('data-banner-go'))show(Number(b.dataset.bannerGo));if(b.hasAttribute('data-banner-play')){playing=!playing;label();schedule();}});
 root.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'){e.preventDefault();show(index-1);}if(e.key==='ArrowRight'){e.preventDefault();show(index+1);}});
 root.addEventListener('pointerenter',()=>{hover=true;stop();});root.addEventListener('pointerleave',()=>{hover=false;schedule();});root.addEventListener('focusin',stop);root.addEventListener('focusout',()=>setTimeout(schedule,0));document.addEventListener('visibilitychange',schedule);
 root.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')touch={x:e.clientX,y:e.clientY};});root.addEventListener('pointercancel',()=>touch=null);root.addEventListener('pointerup',e=>{if(!touch)return;const dx=e.clientX-touch.x,dy=e.clientY-touch.y;touch=null;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.3){swiped=true;show(index+(dx<0?1:-1));}});root.addEventListener('click',e=>{if(swiped){e.preventDefault();e.stopPropagation();swiped=false;}},true);
 label();schedule();
}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initBannerCarousels,{once:true});else initBannerCarousels();

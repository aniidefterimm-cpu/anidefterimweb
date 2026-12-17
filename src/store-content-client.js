function applyStoreContent(config){
 initBannerCarousels();
 const start=[...document.querySelector('[data-store-header]')?.childNodes||[]].find(n=>n.nodeType===8&&n.data==='store-announcement-start');
 if(start){let next=start.nextSibling;while(next&&!(next.nodeType===8&&next.data==='store-announcement-end')){const remove=next;next=next.nextSibling;remove.remove();}const template=document.createElement('template');template.innerHTML=renderAnnouncements(config);start.after(template.content);}
 for(const element of document.querySelectorAll('[data-shipping-threshold]'))element.textContent=storeMoney(config.shipping.freeThreshold);
 for(const element of document.querySelectorAll('[data-shipping-fee]'))element.textContent=storeMoney(config.shipping.fee);
}

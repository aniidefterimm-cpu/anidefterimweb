import {photoCropRect} from './photo-crop-geometry.mjs';

const dialog=document.querySelector('#photo-crop-dialog');
if(dialog){
  const canvas=dialog.querySelector('canvas'),zoom=dialog.querySelector('#photo-crop-zoom'),error=dialog.querySelector('#photo-crop-error');
  const save=dialog.querySelector('#photo-crop-save'),reset=dialog.querySelector('#photo-crop-reset'),close=dialog.querySelector('#photo-crop-close');
  let state=null;
  function rect(){return photoCropRect(state.image.naturalWidth,state.image.naturalHeight,state.ratio,Number(zoom.value),state.cx,state.cy);}
  function draw(){
    if(!state?.image)return;
    const crop=rect();state.cx=crop.cx;state.cy=crop.cy;
    canvas.width=Math.round(Math.min(1000,1000*state.ratio));canvas.height=Math.round(canvas.width/state.ratio);
    const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(state.image,crop.x,crop.y,crop.width,crop.height,0,0,canvas.width,canvas.height);
    $('#photo-crop-zoom-value').textContent=Number(zoom.value).toFixed(1)+'×';
  }
  function cleanup(){if(state){state.abort.abort();if(state.url)URL.revokeObjectURL(state.url);}state=null;}
  dialog.addEventListener('close',cleanup);
  dialog.addEventListener('cancel',e=>{if(state?.saving)e.preventDefault();});
  close.addEventListener('click',()=>{if(!state?.saving)dialog.close();});
  reset.addEventListener('click',()=>{if(!state?.image)return;zoom.value='1';state.cx=state.image.naturalWidth/2;state.cy=state.image.naturalHeight/2;draw();});
  zoom.addEventListener('input',draw);
  canvas.addEventListener('pointerdown',e=>{
    if(!state?.image||state.saving||!e.isPrimary||e.button!==0)return;
    state.drag={pointer:e.pointerId,x:e.clientX,y:e.clientY,cx:state.cx,cy:state.cy,crop:rect(),box:canvas.getBoundingClientRect()};canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    const drag=state?.drag;if(!drag||drag.pointer!==e.pointerId)return;
    state.cx=drag.cx-(e.clientX-drag.x)*drag.crop.width/drag.box.width;state.cy=drag.cy-(e.clientY-drag.y)*drag.crop.height/drag.box.height;draw();
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,()=>{if(state)state.drag=null;});
  canvas.addEventListener('keydown',e=>{
    if(!state?.image||state.saving||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
    e.preventDefault();const crop=rect(),step=e.shiftKey ? .1 : .025;
    state.cx+=e.key==='ArrowLeft'?-crop.width*step:e.key==='ArrowRight'?crop.width*step:0;
    state.cy+=e.key==='ArrowUp'?-crop.height*step:e.key==='ArrowDown'?crop.height*step:0;draw();
  });
  document.addEventListener('click',async e=>{
    const button=e.target.closest('[data-photo-crop]');if(!button||photoUploading)return;
    const photo=photos.find(p=>p.id===button.dataset.photoCrop);if(!photo)return;
    cleanup();const current=state={id:photo.id,abort:new AbortController(),saving:false};
    error.textContent='';canvas.hidden=true;save.disabled=true;reset.disabled=true;zoom.disabled=true;close.disabled=false;
    $('#photo-crop-status').textContent='Fotoğraf hazırlanıyor…';$('#photo-crop-name').textContent=photo.name;
    const config=photoConfig(),ratios={'7x10 cm':7/10,'10x15 cm':2/3,'15x21 cm':5/7,'20x30 cm':2/3,'A3':297/420};
    current.ratio=ratios[config.size]||2/3;$('#photo-crop-size').textContent=config.size.replace('x',' × ');zoom.value='1';dialog.showModal();
    try{
      const response=await fetch(photo.original_url||photo.url,{signal:current.abort.signal});if(!response.ok)throw Error('Fotoğraf açılamadı. Yeniden dene.');
      const blob=await response.blob();if(state!==current)return;
      current.url=URL.createObjectURL(blob);const image=new Image();image.src=current.url;await image.decode();if(state!==current)return;
      if(image.naturalWidth*image.naturalHeight>80000000)throw Error('Bu fotoğraf düzenlemek için çok büyük. Daha küçük bir kopyasını yükle.');
      current.image=image;current.cx=image.naturalWidth/2;current.cy=image.naturalHeight/2;canvas.hidden=false;draw();
      save.disabled=false;reset.disabled=false;zoom.disabled=false;$('#photo-crop-status').textContent='Fotoğrafı sürükleyerek kadrajı ayarla. Klavyedeki yön tuşlarını da kullanabilirsin.';canvas.focus();
    }catch(err){if(state!==current)return;error.textContent=err.message;$('#photo-crop-status').textContent='';}
  });
  save.addEventListener('click',async()=>{
    if(!state?.image||state.saving)return;
    const current=state,index=photos.findIndex(p=>p.id===current.id);if(index<0){error.textContent='Fotoğraf listede bulunamadı.';return;}
    current.saving=true;photoUploading=true;save.disabled=true;reset.disabled=true;zoom.disabled=true;close.disabled=true;error.textContent='';save.textContent='Kaydediliyor…';updatePhotoStudio();
    try{
      const crop=rect(),scale=Math.min(1,6000/Math.max(crop.width,crop.height)),output=document.createElement('canvas');
      output.width=Math.max(1,Math.round(crop.width*scale));output.height=Math.max(1,Math.round(crop.height*scale));
      const ctx=output.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,output.width,output.height);ctx.drawImage(current.image,crop.x,crop.y,crop.width,crop.height,0,0,output.width,output.height);
      let blob=await new Promise(resolve=>output.toBlob(resolve,'image/jpeg',.95));
      if(blob?.size>10*1024*1024)blob=await new Promise(resolve=>output.toBlob(resolve,'image/jpeg',.85));
      if(!blob||blob.size>10*1024*1024)throw Error('Kırpılan fotoğraf kaydedilemedi. Daha küçük bir fotoğrafla tekrar dene.');
      const name=(photos[index].name||'fotograf').replace(/\.[^.]+$/,'').slice(0,160)+'-kirpilmis.jpg';
      const form=new FormData();form.set('file',new File([blob],name,{type:'image/jpeg'}));form.set('original_id',photos[index].original_id||photos[index].id);form.set('crop',JSON.stringify({x:crop.x/current.image.naturalWidth,y:crop.y/current.image.naturalHeight,width:crop.width/current.image.naturalWidth,height:crop.height/current.image.naturalHeight,sourceWidth:current.image.naturalWidth,sourceHeight:current.image.naturalHeight}));
      const response=await fetch('/api/photos',{method:'POST',body:form}),result=await response.json();if(!response.ok)throw Error(result.error||'Kırpma kaydedilemedi.');
      photos[index]={...result,name};dialog.close();toast('Kadraj kaydedildi; orijinal fotoğrafın kalite kaybı olmadan korunuyor. Taslağını güncellemeyi unutma.');
    }catch(err){error.textContent=err.message;}
    finally{current.saving=false;photoUploading=false;save.textContent='Kırpmayı uygula';save.disabled=false;reset.disabled=false;zoom.disabled=false;close.disabled=false;updatePhotoStudio();}
  });
}

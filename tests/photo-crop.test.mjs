import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {photoCropRect} from '../src/photo-crop-geometry.mjs';

test('crop stays inside the source and preserves the chosen print ratio at every zoom and drag position',()=>{
  for(const [width,height] of [[4000,3000],[3000,4000],[100,100],[1,1]])for(const ratio of [7/10,2/3,5/7,297/420])for(const zoom of [1,1.5,4])for(const [cx,cy] of [[0,0],[width/2,height/2],[width*2,-height]]){
    const crop=photoCropRect(width,height,ratio,zoom,cx,cy);
    assert.ok(crop.x>=-1e-9&&crop.y>=-1e-9);
    assert.ok(crop.x+crop.width<=width+1e-9&&crop.y+crop.height<=height+1e-9);
    assert.ok(Math.abs(crop.width/crop.height-ratio)<1e-9);
  }
  assert.deepEqual(photoCropRect(4000,3000,2/3),{x:1000,y:0,width:2000,height:3000,cx:2000,cy:1500});
  for(const values of [[0,100,1],[100,-1,1],[100,100,NaN],[Infinity,100,1]])assert.throws(()=>photoCropRect(...values));
});

function harness({rejectSave=false}={}){
  function element(){return {events:{},disabled:false,hidden:false,value:'1',textContent:'',addEventListener(name,fn){(this.events[name]??=[]).push(fn);},async trigger(name,event={}){for(const fn of this.events[name]||[])await fn(event);},focus(){},getContext(){return {fillRect(){},drawImage(){}};},getBoundingClientRect(){return {width:300,height:450};},setPointerCapture(){}};}
  const elements=new Map(),node=id=>{if(!elements.has(id))elements.set(id,element());return elements.get(id);};
  const dialog=node('#photo-crop-dialog');dialog.querySelector=node;dialog.showModal=()=>{dialog.open=true;};dialog.close=()=>{dialog.open=false;dialog.trigger('close');};
  const document={...element(),querySelector:node,createElement(){return {...element(),toBlob(cb){cb(new Blob(['jpeg-crop-bytes'],{type:'image/jpeg'}));}};}};
  const requests=[],revoked=[],messages=[];
  const context={document,$:node,photoCropRect,photos:[{id:'original',url:'/api/photos/original',name:'Anım.png'}],photoUploading:false,photoConfig:()=>({size:'10x15 cm'}),updatePhotoStudio(){},toast:t=>messages.push(t),AbortController,Blob,File,FormData,
    URL:{createObjectURL:()=> 'blob:crop-test',revokeObjectURL:url=>revoked.push(url)},
    Image:class{naturalWidth=4000;naturalHeight=3000;async decode(){}},
    async fetch(url,options){requests.push({url,options});if(url==='/api/photos')return Response.json(rejectSave?{error:'Yükleme başarısız.'}:{id:'cropped',url:'/api/photos/cropped'},{status:rejectSave?500:200});return new Response(new Blob(['source-image']));},
  };
  vm.runInNewContext(fs.readFileSync('src/photo-crop.mjs','utf8').replace(/^import[^\n]+\n/,''),context);
  async function open(){await document.trigger('click',{target:{closest:()=>({dataset:{photoCrop:'original'}})}});}
  return {context,node,dialog,open,requests,revoked,messages};
}

test('applying a crop uploads the rendered image, replaces only that list entry and releases the preview URL',async()=>{
  const h=harness();await h.open();assert.equal(h.dialog.open,true);assert.equal(h.node('#photo-crop-save').disabled,false);
  h.node('#photo-crop-zoom').value='2';await h.node('#photo-crop-zoom').trigger('input');
  await h.node('#photo-crop-save').trigger('click');
  assert.equal(h.context.photos.length,1);assert.equal(h.context.photos[0].id,'cropped');assert.equal(h.context.photos[0].name,'Anım-kirpilmis.jpg');
  const upload=h.requests.find(r=>r.url==='/api/photos');assert.equal(upload.options.method,'POST');assert.equal(upload.options.body.get('file').type,'image/jpeg');
  assert.equal(await upload.options.body.get('file').text(),'jpeg-crop-bytes');assert.equal(h.dialog.open,false);assert.deepEqual(h.revoked,['blob:crop-test']);assert.equal(h.context.photoUploading,false);
  assert.ok(h.requests.every(r=>r.options?.method!=='DELETE'));
});

test('cancel and upload failure leave the existing photo untouched',async()=>{
  const cancelled=harness();await cancelled.open();await cancelled.node('#photo-crop-close').trigger('click');
  assert.equal(cancelled.context.photos[0].id,'original');assert.equal(cancelled.requests.length,1);
  const failed=harness({rejectSave:true});await failed.open();await failed.node('#photo-crop-save').trigger('click');
  assert.equal(failed.context.photos[0].id,'original');assert.equal(failed.dialog.open,true);assert.equal(failed.context.photoUploading,false);assert.equal(failed.node('#photo-crop-save').disabled,false);assert.equal(failed.node('#photo-crop-error').textContent,'Yükleme başarısız.');
});

(()=>{
'use strict';
const scriptURL=document.currentScript.src;
const $=q=>document.querySelector(q), cfg=window.PORTFOLIO_CONFIG;
const db=window.portfolioSupabaseClient || (cfg && window.supabase?.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY));
const MB=1048576, uid=()=>crypto.randomUUID();
function element(tag,text,cls){
 const e=document.createElement(tag); if(text)e.textContent=text;
 if(cls)e.className=cls;return e;
}
function button(text,fn){
 const b=element('button',text,'pt-btn');b.type='button';b.onclick=fn;return b;
}
async function result(request){
 const {data,error}=await request;if(error)throw error;return data;
}
let current='',owner=false,editing=false,version=0;
function modal(title){
 const d=element('dialog',null,'pt-card'),bar=element('div',null,'pt-row'),close=button('×',()=>requestClose());
 close.setAttribute('aria-label','Close popup');close.title='Close';close.classList.add('pt-close-x');
 let dirty=false;function requestClose(){if(d.inert)return;if(dirty&&!confirm('Close this window? Unsaved changes will be discarded.'))return;d.close()}
 d.addEventListener('input',e=>{if(e.target.matches('input,textarea,select'))dirty=true});
 let outside=false;const isOutside=e=>{const r=d.getBoundingClientRect();return e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)};d.addEventListener('pointerdown',e=>{outside=isOutside(e)});d.addEventListener('click',e=>{if(outside&&isOutside(e))requestClose();outside=false});
 bar.append(element('h2',title),close);close.style.cssText='margin-left:auto;flex:0 0 40px;width:40px;height:40px;font-size:24px!important;line-height:1!important;color:#20374b!important;background:#edf1f4!important;-webkit-text-fill-color:#20374b!important';bar.style.cssText='position:sticky;top:0;z-index:10;display:flex;align-items:center;justify-content:space-between;gap:8px;background:inherit';
 const main=element('div',null,'pt-main'),status=element('div',null,'pt-status');
 status.setAttribute('role','status');
 d.append(bar,main,status);document.body.append(d);
 d.oncancel=e=>{e.preventDefault();requestClose()};d.onclose=()=>d.remove();d.showModal();
 const run=async fn=>{
  if(d.inert)return;d.inert=true;status.textContent='Working…';
  try{await fn();dirty=false}catch(e){status.textContent=e instanceof Error&&e.name==='OwnerNotice'?e.message:'Unable to finish. Check your connection and try again.'}
  finally{d.inert=false}
 };
 return {d,main,status,run};
}
function fail(message){const e=new Error(message);e.name='OwnerNotice';throw e}
function field(parent,label,value='',type='text'){
 const l=element('label',label),i=element(type==='textarea'?'textarea':'input');
 if(type!=='textarea')i.type=type;
 i.value=value;l.append(i);parent.append(l);return i;
}
function check(parent,text){
 const l=element('label'),i=element('input');i.type='checkbox';l.append(i,' '+text);parent.append(l);return i;
}
async function identity(){
 if(!db)return null;
 const {data}=await db.auth.getUser();return data?.user?.email_confirmed_at?data.user:null;
}
async function verify(){
 const {main,status,run}=modal('Verify your email');
 main.append(element('p','Sign in to send private files to Edcar. Text chat stays open to guests. Open the email link in this browser, then select your files.'));
 if(!db){status.textContent='Sign-in is unavailable. Please reload the page.';return}
 const email=field(main,'Email address',$('#inquiryForm [name=email]')?.value||'','email');email.required=true;
 const link=button('Send sign-in link',()=>{if(email.reportValidity())run(async()=>{
  await result(db.auth.signInWithOtp({email:email.value.trim(),options:{emailRedirectTo:new URL('index.html',location.href).href}}));
  link.disabled=true;status.textContent='Check your inbox for the sign-in link.';
 })});main.append(link);
}
const queues={chat:[],inquiry:[]},buttons={},busy={},attempts={};
function setFiles(k,files){
 queues[k]=files;delete attempts[k];
 const b=buttons[k];if(!b)return;
 b.dataset.count=files.length||'';b.title=files.length?files.length+' private attachments. Review or remove.':'Attach files';
 b.setAttribute('aria-label',b.title);
}
function clip(k){
 const b=buttons[k]=button('',async()=>{
  if(busy[k])return;
  const user=await identity().catch(()=>null);
  if(!user)return verify();
  if(k==='inquiry')$('#inquiryForm [name=email]').value=user.email;
  picker(k,user);
 });
 b.id=k+'Clip';
 b.innerHTML='<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M21 11 12 20a6 6 0 0 1-8.5-8.5L13 2a4 4 0 1 1 5.7 5.7L9 17.4a2 2 0 0 1-2.8-2.8l9-9"/></svg>';
 setFiles(k,[]);return b;
}
$('#aiChatSend')?.before(clip('chat'));$('#privateNote')?.append(clip('inquiry'));
const encode=file=>new Promise((resolve,reject)=>{
 const reader=new FileReader();reader.onerror=reject;reader.onload=()=>resolve(reader.result.split(',')[1]);reader.readAsDataURL(file);
});
window.portfolioFiles={has:k=>!!queues[k].length,async send(k,details){
 if(busy[k])fail('Still sending your files.');
 busy[k]=true;
 try{
  const batch=queues[k],user=await identity();
  if(!user||user.id!==batch.owner)fail('Sign in again and reselect your files.');
  if(details.email&&details.email.toLowerCase()!==user.email.toLowerCase())fail('Use the verified email for this attachment.');
  const files=await Promise.all(batch.map(async f=>({data:await encode(f),name:f.name,type:f.type})));
  const key=JSON.stringify(details);
  if(attempts[k]?.key!==key)attempts[k]={key,id:uid()};
  const id=attempts[k].id;
  const saved=await result(db.rpc('send_portfolio_files',{details,files,origin:k,request_id:id}));
  if(saved!==id)fail('Delivery is unconfirmed. Retry with the same message.');
  setFiles(k,[]);
 }catch(e){
  if(e.name==='OwnerNotice')throw e;
  fail(e.message?.includes('Daily file')?'Daily attachment limit reached.':'Delivery is unconfirmed. Check the file type and connection before retrying.');
 }finally{busy[k]=false}
}};
window.portfolioDownloads=async()=>{
 const root=$('#inbox');if(!root)return;
 const {data,error}=await db.from('portfolio_files').select('id,inquiry,filename,mime,channel,submitted').order('submitted',{ascending:false});
 root.querySelectorAll('.pt-download').forEach(e=>e.remove());
 if(error){root.prepend(element('p','Unable to load attachments.','pt-download'));return}
 for(const f of data){
  const row=root.querySelector('[data-status="'+f.inquiry+'"]')?.closest('tr');
  const b=button('Download '+f.filename,async()=>{
   b.disabled=true;
   try{
    const data=await result(db.rpc('read_portfolio_file',{file_id:f.id}));if(!data)throw Error();
    const a=element('a');a.href=URL.createObjectURL(new Blob([Uint8Array.from(atob(data),c=>c.charCodeAt(0))],{type:'application/octet-stream'}));
    a.download=f.filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
   }catch{b.textContent='Retry download '+f.filename}finally{b.disabled=false}
  });b.classList.add('pt-download');(row?.cells[2]||root).append(b);
 }
};
async function transfer(t){
 if(t.files.length)return [...t.files];
 const items=Array.from(t.items||[]).filter(i=>i.kind==='file').map(i=>i.getAsFile()).filter(Boolean);if(items.length)return items;
 const raw=t.getData('text/html'),urls=Array.from(raw.matchAll(/<img\b[^>]*?\bsrc=["']([^"']+)["']/gi),m=>m[1].replaceAll('&amp;','&'));
 if(!urls.length)urls.push(...t.getData('text/uri-list').split(/\r?\n/).filter(x=>x.startsWith('https://')));
 if(!urls.length)fail('Choose Copy image in the source tab, then paste here.');
 if(urls.length>20)fail('Choose up to 20 images.');
 const files=[];
 for(const url of new Set(urls)){
  if(!/^https:\/\/|^data:image\/(png|jpeg|webp);base64,/i.test(url))fail('Use Copy image instead of a link.');
  try{
   const response=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(10000)});
   if(!response.ok||Number(response.headers.get('content-length'))>16*MB)throw Error();
   const blob=await response.blob();files.push(new File([blob],'image-'+(files.length+1)+'.'+blob.type.split('/')[1],{type:blob.type}));
  }catch{fail('The source blocked import. Right-click the original, choose Copy image and paste here.')}
 }
 return files;
}
async function webp(file,size){
 const img=await createImageBitmap(file);
 try{
  const scale=Math.min(1,size/Math.max(img.width,img.height)),canvas=element('canvas');
  canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));
  canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
  const blob=await new Promise(r=>canvas.toBlob(r,'image/webp',.88));
  if(blob?.type!=='image/webp')fail('Use a browser with WebP support.');
  return blob;
 }finally{img.close()}
}
async function saveMemory(file,meta){
 const table=()=>db.from('riyadh_memories'),bucket=db.storage.from('riyadh-memories'),id=uid();
 const paths=[id+'/photo.webp',id+'/thumb.webp'],photo=await webp(file,2048),thumb=await webp(file,520);
 await result(table().insert({id,...meta}));
 try{
  await result(bucket.upload(paths[0],photo));await result(bucket.upload(paths[1],thumb));
 }catch(e){await bucket.remove(paths);await table().delete().eq('id',id);throw e}
 return id;
}
async function cropPhoto(file,onImage,ratio,layoutPreview=null){
 const {d,main,status,run}=modal('Crop and adjust photo');
 const url=URL.createObjectURL(file),img=new Image();d.addEventListener('close',()=>URL.revokeObjectURL(url));
 img.src=url;
 await run(async()=>{
 await img.decode();
 const canvas=element('canvas');canvas.width=900;canvas.height=Math.round(900/ratio);canvas.style.cssText='width:100%;max-height:48vh;object-fit:contain;background:#eef2f5;border-radius:10px';
 main.append(canvas);
 const controls=[];
 let live=null;if(layoutPreview){d.classList.add('pt-background-editor');live=layoutPreview(main);}
 for(const [label,min,max,value] of [['Zoom',1,3,1],['Horizontal position',0,100,50],['Vertical position',0,100,50]]){
 const l=element('label',label),i=element('input');i.type='range';i.min=min;i.max=max;i.step=label==='Zoom'?.01:1;i.value=value;i.style.width='100%';l.append(i);main.append(l);controls.push(i);i.oninput=draw;
 }
 function draw(){const [z,x,y]=controls.map(i=>Number(i.value));const scale=Math.max(canvas.width/img.naturalWidth,canvas.height/img.naturalHeight)*z,w=canvas.width/scale,h=canvas.height/scale;canvas.getContext('2d').drawImage(img,(img.naturalWidth-w)*x/100,(img.naturalHeight-h)*y/100,w,h,0,0,canvas.width,canvas.height);if(live)live(canvas.toDataURL('image/webp',.8));}
 canvas.style.touchAction='none';canvas.style.cursor='grab';canvas.setAttribute('aria-label','Drag photo to adjust crop');canvas.tabIndex=0;
 main.insertBefore(element('p','Drag the photo in any direction to adjust its position.'),canvas);
 let drag=null;
 const clamp=v=>Math.max(0,Math.min(100,v));
 canvas.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0)return;e.preventDefault();const rect=canvas.getBoundingClientRect(),z=Number(controls[0].value),scale=Math.max(canvas.width/img.naturalWidth,canvas.height/img.naturalHeight)*z;const displayScale=Math.min(rect.width/canvas.width,rect.height/canvas.height);drag={id:e.pointerId,x:e.clientX,y:e.clientY,h:Number(controls[1].value),v:Number(controls[2].value),dx:Math.max(0,(img.naturalWidth*scale-canvas.width)*displayScale),dy:Math.max(0,(img.naturalHeight*scale-canvas.height)*displayScale)};canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing';});
 canvas.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;e.preventDefault();if(drag.dx>0.01)controls[1].value=clamp(drag.h-(e.clientX-drag.x)*100/drag.dx);if(drag.dy>0.01)controls[2].value=clamp(drag.v-(e.clientY-drag.y)*100/drag.dy);draw();});
 const stop=e=>{if(drag&&e.pointerId===drag.id){drag=null;canvas.style.cursor='grab';if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);}};
 for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,stop);
 draw();
 main.append(button('Apply crop',()=>run(async()=>{const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.94));if(!blob)fail('Crop failed. Retry.');onImage(blob);d.close();})),button('Use original',()=>{onImage(file);d.close()}));
 status.textContent='';
 });
}
function photoDraftStore(key,value,write=false){
 return new Promise((resolve,reject)=>{
 const open=indexedDB.open('edcarsky-owner-photo-drafts',1);
 open.onupgradeneeded=()=>open.result.createObjectStore('drafts');
 open.onerror=()=>reject(open.error);
 open.onsuccess=()=>{const db=open.result,tx=db.transaction('drafts',write?'readwrite':'readonly'),store=tx.objectStore('drafts');const req=write?store.put(value,key):store.get(key);tx.oncomplete=()=>{db.close();resolve(req.result)};tx.onabort=tx.onerror=()=>{db.close();reject(tx.error||Error('Draft storage failed'))};};
 });
}
function picker(k,user,onImage,ratio=4/5,batchSeed=null,layoutPreview=null,manage=false,initialFiles=[],initialTag=''){
 const gallery=k==='gallery',image=k==='image',privateMode=!gallery&&!image;
 const max=gallery?20:image?1:3,files=[...(queues[k]||[])];
 let persist=async()=>{},restore=Promise.resolve(),batchPaste=null;
 const {main,d,status,run}=modal(manage?'Edit photos':gallery?'Upload photos':image?'Replace image':'Private attachments');if(gallery||image)d.classList.add('pt-photo-editor');
 const zone=element('div',null,'pt-zone'),grid=element('div',null,'pt-grid'),input=element('input'),count=element('strong');
 zone.tabIndex=0;input.type='file';input.multiple=max>1;input.accept='image/png,image/webp,image/jpeg'+(privateMode?',application/pdf':'');input.hidden=true;input.style.display='none';
 zone.append(count,element('p','Drag photos here or paste from your clipboard.'),button('Browse photos',()=>input.click()),input);
 main.append(element('p',privateMode?'Send a message and files to Edcar’s private inbox. The AI will not receive them. PDF, JPEG, PNG or WebP, 5 MB total.':'JPEG, PNG or WebP, up to 16 MB each. Select a preview to inspect it.'),zone,grid);
 let urls=[],reviews=new Set();
 const clean=()=>urls.splice(0).forEach(u=>URL.revokeObjectURL(u));
 d.addEventListener('close',clean);
 function draw(){
  clean();grid.replaceChildren();count.textContent=files.length+' of '+max+' selected';
  for(const f of files){
   const card=element('div');
   if(f.type.startsWith('image/')){
    const img=element('img');img.src=URL.createObjectURL(f);urls.push(img.src);img.alt=f.name;
    const zoom=button('',()=>{const view=modal('Review photo');view.d.classList.add('pt-photo-confirm');view.main.append(img.cloneNode(),button('Confirm selection',()=>view.d.close()))});zoom.append(img);card.append(zoom);
   }
   card.append(element('small',f.name),button('Remove',()=>{files.splice(files.indexOf(f),1);reviews.delete(f);draw();persist()}));
   if(gallery){
    const review=check(card,'Selected');review.checked=reviews.has(f);review.onchange=()=>{review.checked?reviews.add(f):reviews.delete(f);persist()};
   }
   grid.append(card);
  }
 }
 draw();
 function add(source){return run(async()=>{
  const items=await source();await restore;
  if(items.length+files.length>max)fail('Choose up to '+max+' files in total. Your selection is unchanged.');
  if([...files,...items].some(f=>!input.accept.split(',').includes(f.type)||!f.type||!f.size||f.size>16*MB))fail('Check file types and sizes. No files added.');
  if(privateMode&&[...files,...items].reduce((s,f)=>s+f.size,0)>5*MB)fail('Choose files under 5 MB combined.');
  files.push(...items);if(image){const chosen=files[0];d.close();await cropPhoto(chosen,onImage,ratio,layoutPreview);return;}if(gallery)items.forEach(f=>reviews.add(f));draw();await persist();if(!gallery)status.textContent='';
 })}
 input.onchange=()=>{const items=Array.from(input.files||[]);if(!items.length)return;add(()=>items)};
 d.ondragover=e=>e.preventDefault();d.ondrop=e=>{e.preventDefault();if(main.classList.contains('pt-edit-existing')){batchPaste?.(transfer(e.dataTransfer));return;}add(()=>transfer(e.dataTransfer))};
 d.onpaste=e=>{
  if(!e.clipboardData.files.length&&!Array.from(e.clipboardData.items||[]).some(i=>i.kind==='file')&&e.target.matches('input,textarea'))return;
  if(main.classList.contains('pt-edit-existing')){if(batchPaste){e.preventDefault();batchPaste(transfer(e.clipboardData));}return;}
  e.preventDefault();add(()=>transfer(e.clipboardData));
 };
 if(privateMode){
  const consent=check(main,'I agree to send these files privately with my next message as '+user.email+'.');
  main.append(button('Apply selection',()=>{
   if(files.length&&!consent.checked){status.textContent='Please confirm private delivery.';return}
   files.owner=user.id;setFiles(k,files);d.close();
  }),button('Clear attachments',()=>{setFiles(k,[]);d.close()}));
  if(!owner)main.append(button('Sign out',async()=>{await db.auth.signOut({scope:'local'});d.close()}));
 }else if(image){
  main.append(element('p','Choose or paste a photo to open the crop editor automatically.'));
 }else{
  const caption=field(main,'Caption'),taken=field(main,'Month and Year (e.g. January 2017 or 2017)'),tags=field(main,'Hashtags / categories, comma separated (e.g. Office, Riyadh)'),place=field(main,'Place'),company=field(main,'Company');
  let batchId=batchSeed?.upload_batch_id||uid();if(initialTag)tags.value=initialTag;
  if(batchSeed){caption.value=batchSeed.caption||'';taken.value=batchSeed.taken||'';tags.value=(batchSeed.tags||[]).join(', ');place.value=batchSeed.place||'';company.value=batchSeed.company||'';for(const f of [caption,taken,tags,place,company])f.readOnly=true;}
  if(!manage){
   const fields={caption,taken,tags,place,company};
   const key='owner:'+current+':'+(batchSeed?JSON.stringify([batchSeed.upload_batch_id,batchSeed.taken,batchSeed.caption,batchSeed.company]):'new-upload:'+initialTag);
   let writes=Promise.resolve();
   persist=()=>{const snapshot={batchId,files:files.slice(),selected:files.map(f=>reviews.has(f)),fields:Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,v.value]))};writes=writes.catch(()=>{}).then(()=>photoDraftStore(key,snapshot,true));return writes.then(()=>{status.textContent=files.length+' photos saved locally for recovery.'},()=>{status.textContent='Local recovery storage failed. Save private drafts before closing.'});};
   restore=photoDraftStore(key).then(saved=>{if(!saved||!d.open)return;batchId=saved.batchId||batchId;files.splice(0,files.length,...(saved.files||[]));files.forEach((f,i)=>{if(saved.selected?.[i])reviews.add(f)});for(const [k,v] of Object.entries(fields))if(!v.readOnly&&saved.fields?.[k]!=null)v.value=saved.fields[k];draw();status.textContent=files.length+' recovered photos. Review before publishing.';}).catch(()=>{status.textContent='Local draft recovery unavailable.'});
   for(const v of Object.values(fields))v.addEventListener('input',()=>restore.then(persist));
   if(initialFiles.length)add(()=>initialFiles);
   zone.focus();
  }
  main.append(element('p','For public photos, confirm that only Edcar appears and no sensitive details are visible. Other images belong in private drafts.'));
  const shelf=element('div',null,'pt-drafts'),heading=element('h3','Private drafts'),cards=element('div',null,'pt-grid');
  const note=element('p'),pager=element('div'),selected=new Set(),cache=new Map();
  const table=()=>db.from('riyadh_memories'),bucket=db.storage.from('riyadh-memories');
  const columns='id,upload_batch_id,caption,taken,company,place,tags,position,published,archive_copy,created_at';
  let requestedPhoto=null;
  if(!batchSeed){
   const recent=element('div',null,'pt-recent-metadata'),pick=element('select');
   pick.setAttribute('aria-label','Reuse recent photo entry');
   const first=element('option','Reuse recent entry (optional)');first.value='';pick.append(first);
   recent.append(pick);company.parentElement.after(recent);
   const fields={caption,taken,company,place,tags};
   const lists={};
   for(const key of ['taken','company','place','tags']){
    const list=element('datalist');list.id='pt-recent-'+key+'-'+uid();fields[key].setAttribute('list',list.id);recent.append(list);lists[key]=list;
   }
   result(table().select('caption,taken,company,place,tags').eq('archive_copy',false).order('created_at',{ascending:false}).limit(100)).then(data=>{
    if(!d.open)return;
    const seen=new Set(),entries=[];
    for(const row of data||[]){
     const values={caption:row.caption||'',taken:row.taken||'',company:row.company||'',place:row.place||'',tags:(row.tags||[]).join(', ')};
     const sig=JSON.stringify(values);if(seen.has(sig))continue;seen.add(sig);entries.push(values);
    }
    for(const [key,list] of Object.entries(lists))for(const value of new Set(entries.map(x=>x[key]).filter(Boolean))){const option=element('option');option.value=value;list.append(option);}
    entries.slice(0,30).forEach((row,i)=>{const option=element('option',[row.company,row.taken,row.caption].filter(Boolean).join(' · ').slice(0,150));option.value=String(i);pick.append(option)});
    pick.onchange=()=>{if(pick.value==='')return;const row=entries[Number(pick.value)];if(!row)return;for(const [key,f] of Object.entries(fields))if(key!=='caption'&&!f.value.trim())f.value=row[key];};
   }).catch(()=>{first.textContent='Recent entries unavailable';});
  }
  let offset=0,revision=0,rows=[],pending=false;
  const publishDrafts=button('Publish reviewed drafts',()=>run(publishSaved));
  const previous=button('Previous drafts',()=>loadDrafts(offset-20)),next=button('More drafts',()=>loadDrafts(offset+20));
  const retry=button('Refresh drafts',()=>loadDrafts(offset));
  pager.append(previous,next,retry);
  shelf.append(heading,note,cards,publishDrafts,pager);zone.before(shelf);
  function release(){for(const url of cache.values())URL.revokeObjectURL(url);cache.clear()}
  d.addEventListener('close',()=>{revision++;release()});
  async function preview(row,size,rev){
   const path=row.id+'/'+size+'.webp';
   if(cache.has(path))return cache.get(path);
   const blob=await result(bucket.download(path));
   if(rev!==revision||!d.open)return;
   const url=URL.createObjectURL(blob);cache.set(path,url);return url;
  }
  function selection(){
   publishDrafts.textContent='Publish reviewed drafts ('+selected.size+')';
   publishDrafts.disabled=pending||!selected.size;
  }
  async function loadDrafts(start=0,checked=new Set()){
   const rev=++revision;pending=true;release();cards.replaceChildren();selected.clear();selection();
   previous.disabled=next.disabled=retry.disabled=true;
   note.textContent='Loading saved photos…';
   try{
    const data=await result(table().select(columns+',solo_reviewed').eq('published',false).eq('archive_copy',false).order('created_at',{ascending:false}).order('id').range(start,start+20));
    if(rev!==revision)return;
    if(!data.length&&start)return loadDrafts(0);
    offset=start;rows=data.slice(0,20);
    note.textContent=rows.length?'Review each photo. Select only images of Edcar alone with no sensitive details. Unselected drafts stay private.':'No private uploads yet.';
    previous.disabled=!offset;next.disabled=data.length<=20;
    await Promise.all(rows.map(async row=>{
     const card=element('div'),img=element('img'),label=[row.caption||row.company||'Photo',row.taken,row.place].filter(Boolean).join(' · ');
     const zoom=button('View photo',async()=>{
      const view=modal('Review photo');
      view.run(async()=>{
       const src=await preview(row,'photo',rev);if(!src)return;
       const full=element('img');full.alt=label;full.src=src;view.main.append(full,element('p',label));view.status.textContent='';
      });
     });
     img.alt=label;card.append(zoom,element('small',label),button('Edit details',()=>{
      requestedPhoto=row.id;filterYear=unpublished;search.value='';main.prepend(history);
      if(history.open)loadHistory(0);else history.open=true;
     }));cards.append(card);
     try{
      const src=await preview(row,'thumb',rev);if(!src)return;
      img.src=src;await img.decode();if(rev!==revision)return;
      zoom.replaceChildren(img);
      const review=check(card,'Solo reviewed');
      review.checked=true;
      review.onchange=()=>{if(review.checked)selected.add(row.id);else selected.delete(row.id);selection()};
      review.onchange();
     }catch{card.append(element('small','Preview unavailable. Refresh drafts to retry.'))}
    }));
   }catch{if(rev===revision)note.textContent='Unable to load drafts. Refresh drafts to retry.'}
   finally{if(rev===revision){pending=false;retry.disabled=false;selection()}}
  }
  async function publishSaved(){
   await requireGalleryOwner();
   if(pending)fail('Wait for the saved photos to load.');
   if(!selected.size)fail('Select Solo reviewed on the drafts you want to publish.');
   const chosen=rows.filter(row=>selected.has(row.id));
   if(!confirm('Confirm you reviewed the '+chosen.length+' selected saved photos and approve them for public display.'))return;
   status.textContent='Checking saved files…';
   for(const row of chosen){
    const src=await preview(row,'photo',revision);
    if(!src)fail('Reopen the drafts and try again.');
    const photo=new Image();photo.src=src;await photo.decode();
   }
   const saved=await result(table().update({published:true,solo_reviewed:true}).eq('published',false).in('id',chosen.map(row=>row.id)).select('id'));
   await loadDrafts(offset);
   if(!saved.length)fail('No changes. Refresh the gallery to check earlier publications.');
   showPublished(saved,chosen[0].taken);
  }
  function showPublished(saved,year){
   status.textContent=saved.length+' published. Close this window to view the gallery.';
   if(window.showPublishedMemories)window.showPublishedMemories(saved.map(r=>r.id),year);
   else $('#tt-shuffle')?.click();
  }
  const history=element('details'),historyList=element('div',null,'pt-history-list'),historyStatus=element('p'),editor=element('div',null,'pt-batch-editor');
  history.className='pt-history';history.append(element('summary','Photo management / upload history'));
  const search=field(history,'Search title, company, year or location');
  const {memories,normalize,match,undated,missingCategory}=window.ThoseTimesCatalog;
  const dates=element('div'),buttons=new Map();
  dates.style.cssText='display:flex;gap:4px;flex-wrap:wrap;margin:8px 0';
  const unconfirmed='Unconfirmed',uncategorized='Category unconfirmed',unpublished='Unpublished';
  const reasons=row=>[match(row,undated)&&undated,missingCategory(row)&&uncategorized].filter(Boolean);
  function fits(row,value){
   if(!value)return true;
   if(value===unpublished)return !row.published;
   if(value===unconfirmed)return reasons(row).length>0;
   if(value===uncategorized)return missingCategory(row);
   if(value.startsWith('#'))return normalize(row).tags.some(t=>t.toLowerCase()===value.slice(1).toLowerCase());
   return match(row,value);
  }
  let filterYear='';
  const hashtagBar=element('div',null,'pt-row');hashtagBar.style.cssText='display:flex;flex-wrap:wrap;gap:4px;margin:8px 0';
  const suggestions=element('datalist');suggestions.id='pt-tags-'+uid();history.append(suggestions);

  for(const title of ['All',unconfirmed,undated,uncategorized,unpublished,...Array.from({length:16},(_,i)=>String(i+2005))]){
   const year=title==='All'?'':title;
   const btn=button(title,()=>{filterYear=year;search.value='';loadHistory(0)});
   buttons.set(year,btn);dates.append(btn);
  }
  history.append(dates,element('strong','Hashtags'),hashtagBar);
  let historyOffset=0,historyVersion=0,historyUrls=[];
  const releaseHistory=()=>{historyUrls.forEach(u=>URL.revokeObjectURL(u));historyUrls=[]};
  d.addEventListener('close',()=>{historyVersion++;releaseHistory()});
  const back=button('Previous',()=>loadHistory(Math.max(0,historyOffset-20))),more=button('Next',()=>loadHistory(historyOffset+20));
  history.append(button('Search / refresh',()=>loadHistory(0)),historyStatus,historyList,back,more,editor);shelf.after(history);

  function showEditor(active){
   main.classList.toggle('pt-edit-existing',active);
   if(!active)editor.replaceChildren();
  }
  history.ontoggle=()=>{if(history.open)loadHistory(0);else showEditor(false)};
  if(manage){main.prepend(history);history.open=true}
  else if(!batchSeed)main.prepend(button('Edit unconfirmed photos',()=>{
   filterYear=unconfirmed;search.value='';main.prepend(history);
   if(history.open)loadHistory(0);else history.open=true;
   history.scrollIntoView({block:'start'});
  }));
  async function readPhoto(row,size){if(row.curated){const response=await fetch(row.photo);if(!response.ok)throw Error();return response.blob()}if(!row.archive_copy)return result(bucket.download(row.id+'/'+size+'.webp'));const a=await result(db.from('riyadh_archive').select('webp').eq('id',row.id).single());return new Blob([Uint8Array.from(atob(a.webp),c=>c.charCodeAt(0))],{type:'image/webp'});}
  async function thumb(row,img,rev){try{const blob=await readPhoto(row,'thumb');if(rev!==historyVersion||!d.open||!img.isConnected)return;img.src=URL.createObjectURL(blob);historyUrls.push(img.src)}catch{img.alt='Preview unavailable'}}
  async function loadHistory(start){
   const rev=++historyVersion;releaseHistory();historyList.replaceChildren();editor.replaceChildren();historyStatus.textContent='Loading batches…';back.disabled=more.disabled=true;
   try{
    const groups=new Map([['farewell',memories]]);let cursor=0;
    while(true){
     const entries=await result(table().select(columns).order('created_at',{ascending:false}).order('id').range(cursor,cursor+499));
     if(rev!==historyVersion)return;
     for(const row of entries){const key=row.upload_batch_id||(row.archive_copy?'archive:'+JSON.stringify([row.taken,row.company,(row.tags||[]).find(t=>['Thursday Style','Office Moments','Last Days at MediVisa'].includes(t))||'']):'legacy:'+JSON.stringify([row.caption,row.taken,row.company,row.place,row.position,[...(row.tags||[])].sort()]));if(!groups.has(key))groups.set(key,[]);groups.get(key).push(row);}
     if(entries.length<500)break;cursor+=500;
    }
    const term=search.value.trim().toLowerCase().replace(/^#/,'');
    const allRows=[...groups.values()].flat();
    const openId=requestedPhoto;requestedPhoto=null;
    showEditor(false);
    suggestions.replaceChildren();hashtagBar.replaceChildren();
    for(const tag of [...new Set(allRows.flatMap(r=>normalize(r).tags))].sort((a,b)=>a.localeCompare(b))){const b=button('#'+tag,()=>{filterYear='#'+tag;search.value='';loadHistory(0)});b.setAttribute('aria-pressed',String(filterYear==='#'+tag));b.title=allRows.filter(r=>fits(r,'#'+tag)).length+' photos';hashtagBar.append(b);}
    if(filterYear.startsWith('#')){const tag=filterYear.slice(1);hashtagBar.append(button('Add photos to #'+tag,()=>picker('gallery',null,null,4/5,null,null,false,[],tag)),button('Rename #'+tag,()=>editCategories(tag)));batchPaste=async pending=>{try{picker('gallery',null,null,4/5,null,null,false,await pending,tag)}catch(e){status.textContent=e.message}};}else batchPaste=null;
    for(const tag of new Set(allRows.flatMap(r=>normalize(r).tags))){
     if(tag.toLowerCase()==='medivisafarewell')continue;
     const opt=element('option');opt.value=tag;suggestions.append(opt);
    }
    for(const [year,btn] of buttons){
     btn.setAttribute('aria-pressed',String(filterYear===year));
     btn.title=(year||'All')+' · '+allRows.filter(r=>fits(r,year)).length+' photos';
    }
    const all=[...groups.values()].map(g=>g.filter(r=>fits(r,filterYear))).filter(g=>g.length&&(!term||g.some(r=>[r.curated?'MediVisa Farewell':'',r.caption,r.company,r.taken,r.place,...normalize(r).tags].join(' ').toLowerCase().includes(term))));
    if(start>=all.length)start=0;
    historyOffset=start;back.disabled=!start;more.disabled=all.length<=start+20;historyStatus.textContent=all.length+' matching batches · '+all.flat().length+' photos';
    for(const group of all.slice(start,start+20)){
     const row=group[0],card=button('',()=>editHistory(group,rev));card.classList.add('pt-batch-row');const info=element('div'),pics=element('div',null,'pt-batch-mini');
     info.append(element('strong',(row.curated?'MediVisa Farewell':row.archive_copy?[row.company||'Original archive',row.taken||'Date unconfirmed'].join(' · '):row.caption)||'Untitled batch'),element('small',[...new Set(group.flatMap(reasons)),row.taken,row.company,group.length+' photos',group.filter(r=>r.published).length+' published'].filter(Boolean).join(' · ')));
     for(const photo of group.slice(0,4)){const img=element('img');img.alt='Photo thumbnail';pics.append(img);thumb(photo,img,rev)}
     card.append(info,pics);historyList.append(card);
    }
    if(openId){
     const photo=allRows.find(r=>r.id===openId);
     if(photo)editHistory([photo],rev);
     else historyStatus.textContent='Photo unavailable. Refresh history.';
    }
   }catch{if(rev===historyVersion)historyStatus.textContent='Unable to load batches. Retry.'}
  }
  async function addToBatch(group,initialFiles=[]){
   await run(async()=>{
    if(!owner||!await identity())fail('Owner sign-in required.');
    const row=group[0],id=row.upload_batch_id||uid();
    if(group.some(r=>r.archive_copy))fail('Original archive is protected. Use a new upload.');
    if(!row.upload_batch_id){if(!confirm('Group '+group.length+' matching older photos into one batch?'))return;await result(table().update({upload_batch_id:id}).in('id',group.map(r=>r.id)));}
    picker('gallery',null,null,4/5,{...row,upload_batch_id:id},null,false,initialFiles);
   });
  }
  function protectedRow(r){return r.curated||r.archive_copy||(r.tags||[]).some(t=>t.toLowerCase()==='medivisafarewell')}
  function summary(row){
   return [row.caption||'Untitled photo',row.taken||'Date unconfirmed',row.company,row.place,row.position,(row.tags||[]).join(', '),row.published?'Published':'Unpublished'].filter(Boolean).join(' · ');
  }
  function inspect(row,group,remove=false){
   const m=modal(remove?'Confirm photo removal':'Photo preview');m.d.classList.add('pt-photo-confirm');
   const img=element('img');img.alt=row.caption||'Selected photo';m.main.append(img,element('p',summary(row)));
   let url;m.d.addEventListener('close',()=>{if(url)URL.revokeObjectURL(url)});
   m.run(async()=>{const blob=await readPhoto(row,'photo');if(!m.d.open)return;url=URL.createObjectURL(blob);img.src=url;await img.decode();m.status.textContent='';
    if(remove)m.main.append(element('p','Remove this photo from the gallery and upload history? The stored image is retained for recovery.'),button('Cancel',()=>m.d.close()),button('Confirm removal',()=>m.run(async()=>{
     if(!owner||!await identity()||protectedRow(row))fail('Protected photo or owner sign-in required.');
     const removed=await result(table().delete().eq('id',row.id).eq('archive_copy',false).select('id'));if(removed.length!==1)fail('Removal not confirmed.');
     m.d.close();await loadHistory(historyOffset);await loadDrafts(offset);status.textContent='Photo removed. Reload gallery to see changes.';
    })));
   });
  }
  function editHistory(group,rev,parent=null){
   if(rev!==historyVersion)return;
   showEditor(true);editor.replaceChildren();batchPaste=null;
   if(parent)editor.append(button('Back to batch',()=>editHistory(parent,rev)));
   editor.append(button('Close details',()=>showEditor(false)));
   const row=group[0],locked=group.some(r=>r.curated||(r.tags||[]).some(t=>t.toLowerCase()==='medivisafarewell'));
   const archive=group.some(r=>r.archive_copy),inputs={},originals={};
   editor.append(element('h3','Selected · '+group.length+' photos'),element('p',locked?'Curated album. View only.':archive?'Edit the date or categories. The original images and captions stay protected.':'Edit shared details or select one photo.'));
   const tiles=element('div',null,'pt-batch-tiles');editor.append(tiles);
   for(const photo of group){
    const tile=element('div'),img=element('img'),zoom=button('',()=>inspect(photo,group));
    img.alt=photo.caption||'Photo';zoom.append(img);
    tile.append(zoom,element('small',photo.caption||'Untitled photo'),element('small',[photo.taken||undated,photo.published?'Published':'Unpublished',missingCategory(photo)&&uncategorized].filter(Boolean).join(' · ')));
    thumb(photo,img,rev);
    if(!locked&&group.length>1)tile.append(button('Edit',()=>editHistory([photo],rev,group)));
    if(!protectedRow(photo))tile.append(button('Delete',()=>inspect(photo,group,true)));
    tiles.append(tile);
   }
   const form=element('div',null,'pt-batch-fields');editor.append(form);
   const value=(r,k)=>k==='tags'?(r.tags||[]).join(', '):r[k]||'';
   for(const [key,label] of Object.entries({caption:'Caption / Description',taken:'Year or month and year',company:'Company',place:'Place / Location',position:'Position',tags:'Categories, comma separated'})){
    const values=new Set(group.map(r=>value(r,key)));
    const fixed=locked||(archive&&!['taken','tags'].includes(key));
    const mixed=values.size>1;
    if(mixed){
     const box=element('div',null,'pt-saved-values');
     box.append(element('strong',label+' · varies by photo'));
     for(const entry of values)box.append(element('div',entry||'Not recorded'));
     form.append(box);
     if(fixed)continue;
    }
    originals[key]=mixed?'':value(row,key);
    inputs[key]=field(form,mixed?'Replace '+label.toLowerCase()+' for selection':label,originals[key],key==='caption'?'textarea':'text');
    inputs[key].readOnly=fixed;
    inputs[key].autocomplete='off';
    if(fixed)inputs[key].style.background='#e4edf4';
    if(mixed)inputs[key].placeholder='Leave unchanged';
    else if(key==='taken')inputs[key].placeholder='Date unconfirmed';
    else inputs[key].placeholder='Not recorded';
    if(key==='tags')inputs[key].setAttribute('list',suggestions.id);
   }
   if(!locked&&!archive){batchPaste=async pending=>{try{await addToBatch(group,await pending)}catch(e){status.textContent=e.message}};editor.append(element('p','Paste copied photos here (Ctrl+V) or use Add photos. Unpublished selections are recovered on this browser.'),button('Add photos / recover draft',()=>addToBatch(group)));}
   if(!locked)editor.append(button('Save changes',()=>run(async()=>{
    if(rev!==historyVersion||!owner||!await identity())fail('Reopen this batch with your owner account.');
    const patch=Object.fromEntries(Object.entries(inputs).filter(([k,v])=>!v.readOnly&&v.value.trim()!==originals[k].trim()).map(([k,v])=>[k,v.value.trim()]));
    if(!Object.keys(patch).length)fail('No changes to save.');
    if(patch.taken&&!/^(?:(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+)?(?:200[5-9]|201[0-9]|2020)$/i.test(patch.taken))fail('Enter month and year or year only, 2005–2020.');
    if('tags' in patch){patch.tags=validTags(patch.tags);if(patch.tags.some(t=>t.toLowerCase()==='medivisafarewell'))fail('Curated category is protected.');}
    if(!confirm('Apply '+Object.keys(patch).join(', ')+' to '+group.length+' photos?'+('tags' in patch?' This replaces the categories on the selected photos.':''))){status.textContent='No changes saved.';return}
    const ids=group.map(r=>r.id);
    const updated=await result(table().update(patch).in('id',ids).select(columns));if(updated.length!==group.length)fail('Some entries were not updated. Refresh history.');
    if(group.length===1)requestedPhoto=row.id;
    await loadHistory(historyOffset);await loadDrafts(offset);
    $('#tt-shuffle')?.click();
    status.textContent='Saved changes to '+updated.length+' photos. Unconfirmed list updated.';
   })));
   editor.scrollIntoView({block:'start'});
  }
  const managementStyle=element('style');managementStyle.textContent=`html body dialog.pt-card .pt-main.pt-edit-existing>:not(.pt-history){display:none!important}html body dialog.pt-card .pt-history .pt-btn[aria-pressed=true]{background:#fff!important;color:#163854!important;-webkit-text-fill-color:#163854!important}.pt-history{background:#233442!important;color:#fff!important;padding:10px;border-radius:8px}.pt-history :is(p,small,strong,h3,label,summary){color:#e6ebef!important;-webkit-text-fill-color:#e6ebef!important}.pt-history .pt-btn{background:#30495d!important;color:white!important;-webkit-text-fill-color:white!important;border:1px solid #8199ad!important;border-radius:6px!important;font-size:12px!important;padding:6px!important}.pt-history-list{display:grid;gap:4px}.pt-history .pt-batch-row{display:flex!important;flex-direction:column;align-items:stretch;text-align:left;width:100%;min-width:0;gap:4px}.pt-batch-row strong,.pt-batch-row small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%}.pt-batch-mini{display:flex;gap:4px}.pt-batch-mini img{width:30px!important;height:22px!important;object-fit:cover;border-radius:3px}.pt-batch-tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(90px,1fr));gap:5px}.pt-batch-tiles img{width:100%;height:60px;object-fit:cover}.pt-batch-tiles small{display:block}.pt-batch-editor{margin-top:8px;border-top:1px solid #8199ad;padding-top:8px}.pt-history .pt-saved-values{grid-column:1/-1;overflow-wrap:anywhere;background:#162937;color:white;padding:10px;border-radius:8px;font-size:13px;line-height:1.5}.pt-history .pt-saved-values div{padding:3px 0}.pt-batch-tiles small{overflow-wrap:anywhere}.pt-batch-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}.pt-batch-fields label:first-child{grid-column:1/-1}.pt-photo-confirm{background:#233442!important;color:white!important;width:min(680px,92vw)!important}.pt-photo-confirm img{width:100%;max-height:60dvh;object-fit:contain}.pt-photo-confirm :is(p,h2){color:white!important;-webkit-text-fill-color:white!important}@media(max-width:480px){.pt-batch-fields{grid-template-columns:1fr}}`;d.append(managementStyle);
  loadDrafts();
  
  function save(publish){return run(async()=>{
   await requireGalleryOwner();
   if(!files.length){
    if(publish)return publishSaved();
    fail('Choose new photos first. Previously saved photos are in Private drafts.');
   }
   if(publish&&files.some(f=>!reviews.has(f)))fail('Remove unselected uploads before publishing.');
   if(publish&&!confirm('Publish '+files.length+' manually selected photos publicly? Confirm these are suitable for public display.'))return;
   if(taken.value&&!/^(?:(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+)?(?:200[5-9]|201[0-9]|2020)$/i.test(taken.value.trim()))fail('Enter a month and year, or a year from 2005 to 2020.');
   const meta={upload_batch_id:batchId,position:batchSeed?.position||'',caption:caption.value.trim(),taken:taken.value.trim(),tags:batchSeed?(batchSeed.tags||[]):validTags(tags.value),company:company.value.trim(),place:place.value.trim()};
   if(meta.tags.some(t=>t.toLowerCase()==='medivisafarewell'))fail('This album is curated separately. Choose another category.');
   const saved=[],checked=new Set();
   try{
    for(const file of files.slice()){
     status.textContent='Saving '+(saved.length+1)+' of '+files.length+'…';
     const id=await saveMemory(file,meta);
     saved.push(id);if(reviews.has(file))checked.add(id);files.splice(files.indexOf(file),1);reviews.delete(file);await persist();
    }
    if(publish){
     const published=await result(table().update({published:true,solo_reviewed:true}).in('id',saved).select('id'));
     if(published.length!==saved.length)fail('Check Private drafts for unpublished photos.');
     showPublished(published,meta.taken);
    }else status.textContent=saved.length+' saved privately. Review them above, then publish.';
   }finally{
    draw();await persist();
    await loadDrafts(0,checked);shelf.scrollIntoView({block:'start'});
   }
  })}
  main.append(button('Save private drafts',()=>save(false)),button('Publish selected uploads',()=>save(true)));

 }
 if(!gallery)zone.focus();
}
const page=location.pathname.replace(/^\/portfolio\//,'').replace(/^\/+/,'').replace(/(^|\/)$/,'$1index.html');
const fields=new Map(),targets=new WeakMap();
function bgSettings(value){const u=new URL(value,document.baseURI),m=u.hash.match(/^#ptbg=(\d+),(\d+),(\d+),(\d+)$/);if(m)u.hash='';return {url:u.href,x:m?+m[1]:50,y:m?+m[2]:50,fade:m?+m[3]:90,zoom:m?+m[4]:100};}
function paintBackground(node,b){const a=Math.min(1,b.fade/100);node.style.setProperty('background-image','linear-gradient(90deg,rgba(16,40,63,'+a+'),rgba(16,40,63,'+a*.95+') 38%,rgba(41,75,107,'+a*.22+') 100%),url('+JSON.stringify(b.url)+')','important');node.style.setProperty('background-size','cover,'+(b.zoom===100?'cover':b.zoom+'% auto'),'important');node.style.setProperty('background-position','center,'+b.x+'% '+b.y+'%','important');node.style.setProperty('background-repeat','no-repeat,no-repeat','important');}
function backgroundPreview(main,node,record){const wrap=element('div',null,'pt-bg-preview'),stage=element('div'),clone=node.cloneNode(true),rect=node.getBoundingClientRect(),width=Math.max(320,rect.width),height=Math.max(120,rect.height);const originals=[node,...node.querySelectorAll('*')],copies=[clone,...clone.querySelectorAll('*')];for(let i=0;i<copies.length;i++){const c=copies[i],o=originals[i],style=getComputedStyle(o);for(const prop of style)c.style.setProperty(prop,style.getPropertyValue(prop));c.removeAttribute('id');c.removeAttribute('autofocus');}clone.querySelectorAll('script,.pt-btn,.pt-badges').forEach(e=>e.remove());clone.style.setProperty('width',width+'px','important');clone.style.setProperty('height',height+'px','important');clone.style.setProperty('position','relative','important');clone.style.setProperty('inset','auto','important');clone.style.setProperty('margin','0','important');clone.style.setProperty('transform','none','important');clone.inert=true;stage.append(clone);wrap.append(stage);main.append(element('h3','Live layout preview'),wrap);const resize=()=>{const scale=Math.min(1,wrap.clientWidth/width);stage.style.width=width+'px';stage.style.height=height+'px';stage.style.transform='scale('+scale+')';wrap.style.height=height*scale+'px';};const ro=new ResizeObserver(resize);ro.observe(wrap);main.closest('dialog').addEventListener('close',()=>ro.disconnect());let b=record.value==='none'?{url:'',x:50,y:50,fade:90,zoom:100}:bgSettings(record.value);record.bg=b;const controls=element('div',null,'pt-bg-controls');main.append(controls);function refresh(){if(b.url)paintBackground(clone,b);record.bgChanged=true;}for(const [key,label,min,max] of [['x','Horizontal position',0,100],['y','Vertical position',0,100],['fade','Navy fade',65,100],['zoom','Zoom',100,200]]){const l=element('label',label),input=element('input');input.type='range';input.min=min;input.max=max;input.value=b[key];input.oninput=()=>{b[key]=+input.value;refresh()};l.append(input);controls.append(l);}record.previewBackground=url=>{b.url=url;refresh()};record.cropLayout=container=>{const copy=wrap.cloneNode(true),inner=copy.firstElementChild,target=inner.firstElementChild;container.append(element('h3','Actual section preview · updates while cropping'),copy);const fit=()=>{const scale=Math.min(1,copy.clientWidth/width);inner.style.transform='scale('+scale+')';copy.style.height=height*scale+'px';};const observer=new ResizeObserver(fit);observer.observe(copy);container.closest('dialog').addEventListener('close',()=>observer.disconnect());fit();return url=>paintBackground(target,{...b,url});};record.input.addEventListener('change',()=>{try{record.previewBackground(bgSettings(record.input.value).url)}catch{}});resize();}
function register(node,key,attr){
 const get=()=>attr==='background'?node.dataset.ptBackground||'none':attr?node.getAttribute(attr):node.nodeValue;
 const original=get();if(!original?.trim()||key.length>300)return;
 const set=value=>{
  if(attr==='background'){
   if(value==='none'){for(const prop of ['background-image','background-size','background-position','background-repeat'])node.style.removeProperty(prop);delete node.dataset.ptBackground;return;}
   const url=new URL(value,document.baseURI);if(url.protocol!=='https:'||url.username||url.password)fail('Use an HTTPS image.');
   paintBackground(node,bgSettings(value));node.dataset.ptBackground=value;
  }else if(attr){
   const url=new URL(value,document.baseURI);
   if(url.protocol!=='https:'||url.username||url.password)fail('Use an HTTPS address or local link.');
   node.setAttribute(attr,value);
  }else node.nodeValue=original.match(/^\s*/)[0]+value.trim()+original.match(/\s*$/)[0];
 };
 const item={key,get,set,original,attr,node};fields.set(key,item);
 const el=attr?node:node.parentElement;
 if(!targets.has(el))targets.set(el,[]);
 targets.get(el).push(item);
}
function validTags(value){
 const tags=[...new Set(value.split(',').map(x=>x.trim().replace(/^#+/,'')).filter(Boolean))];
 if(tags.some(t=>/^(?:200[5-9]|201\d|2020|unconfirmed|date unconfirmed|category unconfirmed)$/i.test(t)||t.length>48||!/^[\p{L}\p{N}][\p{L}\p{N} &'-]*$/u.test(t)))fail('Use short category names separated by commas. Put links and long titles in Caption.');
 return tags;
}
async function editCategories(initialTag=''){
 const {d,main,run}=modal('Edit Those Times categories');
 const old=field(main,'Existing category',typeof initialTag==='string'?initialTag:''),next=field(main,'New category name (blank removes category)');
 main.append(element('p','Enter the exact existing category, without the #. This updates saved photo categories, not the photo itself.'));
 main.append(button('Save category changes',()=>run(async()=>{
 if(!owner||!await identity())fail('Owner sign-in required.');
 const from=old.value.trim().replace(/^#+/,'');if(!from)fail('Enter an existing category.');
 const to=validTags(next.value);if(to.length>1)fail('Enter one replacement category.');
 if(from.toLowerCase()==='medivisafarewell')fail('This curated category is protected.');
 const rows=await result(db.from('riyadh_memories').select('id,tags').contains('tags',[from]));
 if(!rows.length)fail('No saved photos match this exact category.');
 if(!confirm('Update categories for '+rows.length+' photos?'))return;
 for(const row of rows)await result(db.from('riyadh_memories').update({tags:[...new Set(row.tags.flatMap(t=>t===from?to:[t]))]}).eq('id',row.id));
 d.close();location.reload();
 })));
}
function indexPage(){
 const blocked='script,style,noscript,svg,iframe,dialog,form,input,textarea,select,#aiDemoPanel,#ownerKey,#tt-add-photo,#tt-shuffle,#tt-shuffle-only,#tt-grid,#tt-filters,#tt-years,#tt-info,#visitorCount,#year,#testimonials,#dashboard,#ownerArea,#jobDetail,#jobResults,#professional-dialog,#recommendationList,[contenteditable],[role=dialog],[aria-live],.pt-btn,.pt-toolbar';
 function walk(el,path){
  if(el.matches(blocked)||el.closest('.deck-side-navigation,.deck-controls'))return;
  if(el.matches('template')){let n=0;for(const child of el.content.children)walk(child,path+'/template'+n++);return;}
  if(el.id)path='#'+el.id;
  if(el.matches('.deck-slide'))path='#welcome/slide-'+([...el.parentElement.querySelectorAll('.deck-slide')].indexOf(el)+1);
  if(el.matches('a[href]')&&!el.hasAttribute('onclick')&&!el.hasAttribute('download'))register(el,path+'@link','href');
  if(el.matches('img[src]'))register(el,path+'@image','src');
  if(el.matches('section[id]:not(#welcome),main>section:not(#welcome),.hero:not(.deck-slide),.hero-panel:not(.deck-slide),.deck-slide'))register(el,path+'@background','background');
  let i=0,j=0;
  for(const n of el.childNodes){
   if(n.nodeType===3)register(n,path+'@text'+i++);
   if(n.nodeType===1&&!n.matches('script,style,.pt-btn,.pt-toolbar'))walk(n,path+'/'+n.localName+(j++));
  }
 }
 walk(document.body,'body');
}
const mediaStyle=element('style');mediaStyle.textContent=`html body dialog.pt-media-library{box-sizing:border-box;width:min(960px,94vw)!important;max-width:960px!important;max-height:88dvh!important;padding:16px!important;background:#233442!important;color:#fff!important;border:1px solid #8199ad!important;border-radius:12px!important;overflow:hidden!important} .pt-media-library[open]{display:flex!important;flex-direction:column;gap:8px} .pt-media-library .pt-main{min-height:0;overflow:auto!important;flex:1} .pt-media-library :is(h2,h3,p,small,span){color:#e6ebef!important;-webkit-text-fill-color:#e6ebef!important} .pt-media-library input[type=search]{box-sizing:border-box;width:100%;padding:10px;background:#30495d;color:white;border:1px solid #8199ad;border-radius:6px} .pt-media-library input::placeholder{color:#d6e7f4} .pt-media-group h3{font-size:13px;margin:12px 0 6px} .pt-media-tiles{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px} .pt-media-library .pt-btn{background:#30495d!important;color:white!important;-webkit-text-fill-color:white!important;border:1px solid #8199ad!important;border-radius:6px!important} .pt-media-library .pt-media-tile{position:relative;display:block;padding:3px!important;width:100%;min-width:0;overflow:hidden} .pt-media-tile img{display:block;width:100%!important;aspect-ratio:4/3;object-fit:cover;max-height:none!important;border-radius:4px} .pt-media-tile[aria-pressed=true]{outline:2px solid #8ec7f1;outline-offset:-2px} .pt-media-tile[aria-pressed=true]::after{content:'✓';position:absolute;top:7px;right:7px;background:#25435b;color:white;border-radius:50%;padding:3px 6px} .pt-media-footer{display:flex;align-items:center;gap:6px;flex-shrink:0;border-top:1px solid #8199ad;padding-top:8px} .pt-media-footer span{flex:1;font-size:12px} .pt-media-library .pt-status{color:#d6e7f4!important} @media(max-width:600px){.pt-media-tiles{grid-template-columns:repeat(2,minmax(0,1fr))}html body dialog.pt-media-library{padding:10px!important}.pt-media-footer .pt-btn{font-size:11px!important;padding:6px!important}}`;document.head.append(mediaStyle);mediaStyle.textContent+=`html body dialog.pt-background-editor{width:min(1080px,94vw)!important;max-width:1080px!important}.pt-bg-preview{overflow:hidden;border-radius:8px;background:#20374b;width:100%}.pt-bg-preview>div{transform-origin:top left;pointer-events:none}.pt-bg-controls{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.pt-bg-controls input{width:100%}`;
async function submittedPhotos(onImage){
 const {d,main,status,run}=modal('Media library');d.classList.add('pt-media-library');
 const search=element('input');search.type='search';search.placeholder='Search loaded photos by caption';search.setAttribute('aria-label','Search photos');
 const grid=element('div',null,'pt-media-groups'),footer=element('div',null,'pt-media-footer'),selection=element('span','No photo selected');
 let offset=0,urls=[],selected=null,groups=new Map();
 d.addEventListener('close',()=>urls.forEach(u=>URL.revokeObjectURL(u)));
 const read=async(row,size)=>{if(!row.archive_copy)return result(db.storage.from('riyadh-memories').download(row.id+'/'+size+'.webp'));const a=await result(db.from('riyadh_archive').select('webp').eq('id',row.id).single());return new Blob([Uint8Array.from(atob(a.webp),c=>c.charCodeAt(0))],{type:'image/webp'});};
 const use=button('Use selected photo',()=>run(async()=>{if(!selected)return;if(!selected.published&&!confirm('Use this private draft as a public page image?'))return;onImage(await read(selected,'photo'));d.close();}));use.disabled=true;
 const more=button('Load more photos',()=>run(load));footer.append(selection,button('Cancel',()=>d.close()),use);
 main.append(element('p','All submitted photos · Select a photo to reuse. Saving a page image creates a public copy.'),search,grid,more);d.append(footer);
 search.oninput=()=>{for(const [caption,g] of groups)g.section.hidden=!caption.toLowerCase().includes(search.value.trim().toLowerCase());};
 async function load(){if(!owner||!await identity())fail('Owner sign-in required.');
 const rows=await result(db.from('riyadh_memories').select('id,caption,archive_copy,published').order('created_at',{ascending:false}).order('id').range(offset,offset+19));
 for(const row of rows){const caption=row.caption||'Uncaptioned photos';let g=groups.get(caption);if(!g){const section=element('section',null,'pt-media-group'),heading=element('h3',caption),tiles=element('div',null,'pt-media-tiles');section.append(heading,tiles);grid.append(section);g={section,tiles};groups.set(caption,g);}
 const tile=button('',()=>{grid.querySelectorAll('[aria-pressed=true]').forEach(b=>b.setAttribute('aria-pressed','false'));tile.setAttribute('aria-pressed','true');selected=row;selection.textContent='1 photo selected';use.disabled=false;});tile.classList.add('pt-media-tile');tile.setAttribute('aria-pressed','false');tile.setAttribute('aria-label',caption+(row.published?'':' · Private draft'));const img=element('img');img.alt=caption;try{img.src=URL.createObjectURL(await read(row,'thumb'));urls.push(img.src)}catch{continue}tile.append(img);if(!row.published)tile.append(element('small','Private draft'));g.tiles.append(tile);}
 offset+=rows.length;more.disabled=rows.length<20;status.textContent=offset+' photos checked';search.oninput();}
 await run(load);
}
function edit(el,items){
 const {d,main,status,run}=modal('Edit page');
 const inputs=[],previews=[];
 d.addEventListener('close',()=>previews.forEach(url=>URL.revokeObjectURL(url)));
 for(const item of items){
  const image=item.attr==='src'||item.attr==='background',value=item.get().trim();
  const input=field(main,image?(item.attr==='background'?'Background image address':'Image address'):item.attr?'Link destination':'Text',value,!item.attr&&value.length>65?'textarea':'text');
  const record={input,item,value};inputs.push(record);
  if(image){
   const preview=element('img');if(item.attr==='background'){d.classList.add('pt-background-editor');backgroundPreview(main,item.node,record);}else{if(value!=='none')preview.src=value;main.append(preview);}
   main.append(button('Replace image',()=>picker('image',null,file=>{
    record.file=file;preview.src=URL.createObjectURL(file);previews.push(preview.src);record.previewBackground?.(preview.src);input.disabled=true;
   },item.attr==='background'?16/9:4/5,null,record.cropLayout)));
   main.append(button('View all submitted photos',()=>submittedPhotos(file=>cropPhoto(file,cropped=>{record.file=cropped;preview.src=URL.createObjectURL(cropped);previews.push(preview.src);record.previewBackground?.(preview.src);input.disabled=true;},item.attr==='background'?16/9:4/5,record.cropLayout))));
  }
 }
 main.append(button('Save changes',()=>run(async()=>{
  const rows=[];
  for(const {item,input,value,file,bg,bgChanged} of inputs){
   let next=input.value.trim();if(next===value&&!file&&!bgChanged)continue;
   if(!next||next.length>12000)fail('Enter a value up to 12,000 characters.');
   if(file){
    const bucket=db.storage.from('portfolio-assets'),path='owner-pages/'+uid()+'.webp';
    await result(bucket.upload(path,await webp(file,2048)));
    next=bucket.getPublicUrl(path).data.publicUrl;
   }
   if(bg&&next!=='none'){const u=new URL(next,document.baseURI);u.hash='ptbg='+[bg.x,bg.y,bg.fade,bg.zoom].join(',');next=u.href;}
   if(item.attr==='background'&&next==='none'){rows.push({page,target:item.key,value:next});continue;}
   if(item.attr&&!/^https:$/.test(new URL(next,document.baseURI).protocol))fail('Use an HTTPS address or local link.');
   if(item.attr&&(new URL(next,document.baseURI).username||new URL(next,document.baseURI).password))fail('Remove credentials from links.');
   rows.push({page,target:item.key,value:next});
  }
  if(!rows.length)fail('No changes to save.');
  await result(db.from('portfolio_edits').upsert(rows,{onConflict:'page,target'}));
  rows.forEach(r=>fields.get(r.target).set(r.value));d.close();
 })),button('Restore original',()=>run(async()=>{
  if(!confirm('Restore the selected content to the original page version?')){status.textContent='';return}
  await result(db.from('portfolio_edits').delete().eq('page',page).in('target',items.map(i=>i.key)));
  items.forEach(i=>i.set(i.original));d.close();
 })));
}
function find(el){
 if(!el||el.closest('#tt-add-photo,#tt-shuffle,#tt-shuffle-only,[data-index],[data-direction],#ownerArea,#jobResults,#jobDetail,.pt-toolbar,.pt-badges,dialog,.pt-btn,form,#ownerKey,#aiDemoPanel'))return;
 const link=el.closest('a'),items=[];
 for(let n=el;n&&n!==document.body;n=n.parentElement){
  if(targets.has(n)){
   items.push(...targets.get(n));
   if(link&&n!==link)items.push(...(targets.get(link)||[]));
   return {n,items};
  }
 }
}
let highlighted;
function clearMark(){highlighted?.classList.remove('pt-mark');highlighted=null}
document.addEventListener('pointerover',e=>{
 if(!editing)return;clearMark();highlighted=find(e.target)?.n;highlighted?.classList.add('pt-mark');
},true);
document.addEventListener('click',e=>{
 if(!editing||!owner)return;
 const match=find(e.target);if(!match)return;
 e.preventDefault();e.stopImmediatePropagation();edit(match.n,match.items);
},true);
let releaseControls=()=>{},stopBadges=()=>{},indexed=false;
function badges(){
 stopBadges();
 if(!editing||!indexed)return;
 const groups=new Map();
 const boxes='section,.hero,.card,.current-role,.earlier-role,article,.video-card,.hero-panel,.hero-copy,.journey-highlight,.document-card,.oc-card,.social-grid>a,.community-milestone-grid>*,.tt-story,.section-heading,.section-kicker,.intro,details';
 for(const el of document.querySelectorAll('body *')){
  if(!targets.has(el)||el.closest('#tt-add-photo,#tt-shuffle,#tt-shuffle-only,[data-index],[data-direction],.floating-contact,#tt-pages,#tt-filters,#tt-years,.pt-toolbar,.pt-btn,dialog,form,#ownerKey,nav,.footer-links,.mobile-footer-menu'))continue;
  const box=el.closest(boxes)||el.closest('h1,h2,h3,h4,p,li,blockquote,figure,main a,main img');
  if(!box)continue;
  if(!groups.has(box))groups.set(box,[]);
  groups.get(box).push(...targets.get(el));
 }
 const layer=element('div',null,'pt-badges'),events=new AbortController();
 document.body.append(layer);
 const visible=new Map();
 let frame=0;
 function layout(){
  frame=0;
  const occupied=[];
  for(const [box,b] of visible){
   const r=box.getBoundingClientRect();
   const x=Math.max(2,Math.min(innerWidth-55,r.right-54)),y=Math.max(1,r.top+3);
   const top=document.elementsFromPoint(x+23,y+12).find(n=>!n.closest('.pt-badges'));
   b.hidden=r.width<54||r.bottom<y+14||y>=innerHeight||!box.contains(top)||occupied.some(([a,c])=>Math.abs(a-x)<50&&Math.abs(y-c)<28);
   if(!b.hidden){occupied.push([x,y]);b.style.transform='translate('+x+'px,'+y+'px)'}
  }
 }
 const schedule=()=>{if(!frame)frame=requestAnimationFrame(layout)};
 const observer=new IntersectionObserver(entries=>{
  for(const {target:box,isIntersecting} of entries){
   if(!isIntersecting){visible.get(box)?.remove();visible.delete(box);continue}
   if(visible.has(box))continue;
   const b=button('Edit',()=>edit(box,groups.get(box)));
   b.className='pt-badge';b.hidden=true;
   b.title='Edit '+(box.textContent.trim().slice(0,55)||'image');
   layer.append(b);visible.set(box,b);
  }schedule();
 });
 groups.forEach((_,box)=>observer.observe(box));
 const resize=new ResizeObserver(schedule);resize.observe(document.body);
 for(const type of ['scroll','resize','transitionend','toggle','load'])window.addEventListener(type,schedule,{capture:true,passive:true,signal:events.signal});
 stopBadges=()=>{events.abort();cancelAnimationFrame(frame);observer.disconnect();resize.disconnect();layer.remove();stopBadges=()=>{}};
}
async function photoAudit(){
 if(!await result(db.rpc('is_portfolio_owner')))return;
 const {main,d,status}=modal('Those Times · Photo Audit');
 const urls=[], entries=[], failures=[];let stopped=false;
 d.addEventListener('close',()=>{stopped=true;urls.forEach(URL.revokeObjectURL)});
 const catalog=window.ThoseTimesCatalog;
 const nav=element('div',null,'pt-row'),out=element('div');main.append(nav,out);
 const rows=[];for(let i=0;;i+=500){const a=await result(db.from('riyadh_memories').select('*').order('id').range(i,i+499));rows.push(...a);if(a.length<500)break;}
 rows.push(...(catalog?.memories||[]));
 const missing=r=>!String(r.taken||'').match(/20(0[5-9]|1[0-9]|20)/);
 const incomplete=r=>!r.caption||!r.company||!r.place||!r.position||!r.tags?.length||catalog?.missingCategory(r);
 function card(r,e){const box=element('article');box.style.cssText='border:1px solid #bfcbd8;border-radius:8px;padding:10px;min-width:0;color:#20374b;background:#f4f7fa;overflow-wrap:anywhere';
 if(e){const img=element('img');img.src=e.url;img.alt=r.caption||'Photo review';img.style.cssText='width:100%;height:180px;object-fit:contain';box.append(img);}
 box.append(element('strong',r.caption||'Untitled photo'),element('p',[r.taken||'Date unconfirmed',r.company||'Company missing',r.place||'Location missing',r.position||'Position missing',(r.tags||[]).join(', ')||'Categories missing',r.published?'Published':'Unpublished',r.curated||r.archive_copy?'Protected archive':'Editable copy',r.upload_batch_id||'No batch ID',r.id||r.photo,e?e.w+' × '+e.h+' · '+e.bytes+' bytes':''].filter(Boolean).join(' · ')));
 if(!r.curated){const year=element('input');year.placeholder='Verified year or month and year';year.value=r.taken||'';box.append(year,button('Save verified date',async()=>{if(!/^(?:(?:January|February|March|April|May|June|July|August|September|October|November|December) )?(?:200[5-9]|201[0-9]|2020)$/.test(year.value.trim())){status.textContent='Enter a verified year or month and year.';return;}try{await result(db.from('riyadh_memories').update({taken:year.value.trim()}).eq('id',r.id).select('id').single());r.taken=year.value.trim();status.textContent='Date saved. Refresh gallery to verify.';}catch(e){status.textContent=e.message;}}));}
 if(!r.curated&&!r.archive_copy&&r.published)box.append(button('Unpublish duplicate',async()=>{if(!confirm('Unpublish this copy? Original file will be retained.'))return;try{await result(db.from('riyadh_memories').update({published:false}).eq('id',r.id).select('id').single());r.published=false;status.textContent='Copy unpublished; file retained.';}catch(e){status.textContent=e.message;}}));
 return box;}
 function show(list){out.replaceChildren();for(const r of list)out.append(card(r,entries.find(e=>e.r===r)));if(!list.length)out.append(element('p','No matching records.'));}
 const duplicates=button('Found Duplicate Photos',()=>{out.replaceChildren();let n=0;for(let i=0;i<entries.length;i++)for(let j=i+1;j<entries.length;j++){const a=entries[i],b=entries[j];const exact=a.sha===b.sha;let dist=0;for(let k=0;k<64;k++)if(a.hash[k]!==b.hash[k])dist++;if(!exact&&dist>5)continue;n++;const group=element('section'),grid=element('div');grid.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px';group.append(element('h3',exact?'Exact file duplicate':'Possible visual duplicate · distance '+dist),grid);grid.append(card(a.r,a),card(b.r,b));out.append(group);}if(!n)out.append(element('p','No matching pairs among '+entries.length+' scanned files.'));});
 nav.append(duplicates,button('Date Unconfirmed ('+rows.filter(missing).length+')',()=>show(rows.filter(missing))),button('Incomplete Details ('+rows.filter(incomplete).length+')',()=>show(rows.filter(incomplete))));
 duplicates.disabled=true;status.textContent='Scanning '+rows.length+' saved photographs. No automatic removal.';
 for(const r of rows){if(stopped)return;try{let blob;if(r.curated){const res=await fetch(r.photo);if(!res.ok)throw Error('Image unavailable');blob=await res.blob();}else if(r.archive_copy){const a=await result(db.from('riyadh_archive').select('webp').eq('id',r.id).single());blob=new Blob([Uint8Array.from(atob(a.webp),c=>c.charCodeAt(0))],{type:'image/webp'});}else blob=await result(db.storage.from('riyadh-memories').download(r.id+'/photo.webp'));
 const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())),x=>x.toString(16).padStart(2,'0')).join('');const bmp=await createImageBitmap(blob),canvas=document.createElement('canvas');canvas.width=9;canvas.height=8;const ctx=canvas.getContext('2d');ctx.drawImage(bmp,0,0,9,8);const px=ctx.getImageData(0,0,9,8).data;const lum=i=>px[i*4]*.299+px[i*4+1]*.587+px[i*4+2]*.114;let hash='';for(let y=0;y<8;y++)for(let x=0;x<8;x++)hash+=lum(y*9+x)>lum(y*9+x+1)?'1':'0';const w=bmp.width,h=bmp.height;bmp.close();if(stopped)return;const url=URL.createObjectURL(blob);urls.push(url);entries.push({r,sha,hash,w,h,bytes:blob.size,url});}catch(e){failures.push(r.id||r.photo);}status.textContent='Scanned '+entries.length+' / '+rows.length+' · unavailable '+failures.length;}
 duplicates.disabled=false;duplicates.click();status.textContent='Scan complete: '+entries.length+' / '+rows.length+' files; '+failures.length+' unavailable. Visual matches require owner review.';
}
function controls(active){
 if(active===owner)return;
 releaseControls();owner=active;
 if(!active)return;
 const dashboard=$('#dashboard'),slot=$('#riyadh-import')||$('#tt-heading')?.parentElement;
 const upload=button(dashboard?'Edit photos':'Upload photos',()=>picker('gallery',null,null,4/5,null,null,!!dashboard));upload.classList.add('pt-upload');
 if(dashboard){
  const audit=button("Photo Audit",photoAudit);slot?.after(upload,audit);window.portfolioDownloads();releaseControls=()=>{upload.remove();audit.remove()};return;
 }
 const original=$('#ownerKey'),key=original||button('⚿',null);
 if(!original){key.id='ownerKey';key.innerHTML='<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 13a6 6 0 1 0-3-3L2 19v3h4v-3h3v-3h2Z"/><circle cx="17" cy="7" r="1"/></svg>';key.classList.add('pt-subkey');document.body.append(key)}
 const bar=element('div',null,'pt-toolbar');bar.id='pt-owner-menu';bar.hidden=true;
 const admin=element('a','Admin','pt-btn');admin.href=original?.href||new URL('admin.html',scriptURL).href;
 const start=button('Edit page',()=>mode('edit')),done=button('Done editing',()=>mode('view'));
 const logout=button('Sign out',async()=>{
  const {error}=await db.auth.signOut({scope:'local'});
  if(error){logout.textContent='Retry sign out';return}
  location.reload();
 });
 function mode(state){
  editing=state==='edit';clearMark();document.body.toggleAttribute('data-owner-edit',editing);
  bar.hidden=state==='view';key.setAttribute('aria-expanded',String(!bar.hidden));
  bar.replaceChildren(...(editing?[done]:[start,admin,logout]));
  if(editing&&$('#tt-add-photo')&&!$('#pt-edit-photos')){
   const manage=button('Edit photos',()=>picker('gallery',null,null,4/5,null,null,true));
   manage.id='pt-edit-photos';const audit=button('Photo Audit',photoAudit);audit.id='pt-photo-audit';$('#tt-add-photo').before(manage,audit);
  }else if(!editing){$('#pt-edit-photos')?.remove();$('#pt-photo-audit')?.remove();}
  if(editing){if($('#tt-shuffle-only')){if(!$('#pt-edit-categories')){const b=button('Edit categories',editCategories);b.id='pt-edit-categories';$('#tt-add-photo')?.before(b);}}else slot?.after(upload);}else{upload.remove();$('#pt-edit-categories')?.remove();}
  badges();
 }
 key.title='Owner menu';key.setAttribute('aria-label',key.title);key.setAttribute('aria-controls',bar.id);
 document.body.append(bar);mode('view');
 const events=new AbortController(),opts={signal:events.signal};
 key.addEventListener('click',e=>{e.preventDefault();mode(bar.hidden?'menu':'view')},opts);
 document.addEventListener('click',e=>{if(!editing&&!bar.hidden&&!e.composedPath().includes(bar)&&!key.contains(e.target))mode('view')},opts);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!bar.hidden&&!document.querySelector('dialog[open]')){mode('view');key.focus({preventScroll:true})}},opts);
 releaseControls=()=>{
  events.abort();mode('view');bar.remove();
  if(!original)key.remove();
  else{key.removeAttribute('aria-controls');key.removeAttribute('aria-expanded');key.title='Owner sign in';key.setAttribute('aria-label',key.title)}
 };
}
async function sync(session){
 const v=++version,id=session?.user?.id||'';
 if(current!==id){
  if(current&&queues.chat.length)$('#aiChatInput').value='';
  current=id;controls(false);document.querySelectorAll('.pt-card').forEach(d=>d.close());
  setFiles('inquiry',[]);setFiles('chat',[]);
 }
 if(!id)return;
 const ok=await db.rpc('is_portfolio_owner').then(r=>r.data===true&&!r.error).catch(()=>false);
 if(v===version)controls(ok);
}
// Both galleries use exactly the same owner-verified upload and draft workflow.
async function verifiedGalleryOwner(){
 if(!db)return null;
 const user=await identity().catch(()=>null);
 if(!user||user.app_metadata?.role!=='portfolio_owner')return null;
 const ok=await db.rpc('is_portfolio_owner').then(r=>r.data===true&&!r.error).catch(()=>false);
 return ok?user:null;
}
async function requireGalleryOwner(){
 const user=await verifiedGalleryOwner();
 if(!user||current!==user.id){fail('Owner authorization required. Sign in again before modifying photos.')}
 return user;
}
function galleryAccessNotice(message='Owner authorization is required to add or modify portfolio photos.'){
 if($('#pt-owner-access-notice[open]'))return;
 const m=modal('Restricted portfolio access');m.d.id='pt-owner-access-notice';m.d.setAttribute('aria-label','Restricted portfolio access');
 m.main.append(element('p',message),element('p','This gallery is open for viewing. Uploading, altering, deleting, or bypassing protected portfolio controls without permission is prohibited. Do not misuse personal information or protected images for impersonation, fraud, or other unlawful purposes.'));
 const law=element('div',null,'pt-legal-notice');
 for(const [name,description,url] of [
  ['RA 10175, Section 4(a)(1) and (3)','Cybercrime Prevention Act of 2012: unauthorized access and unlawful interference with computer data.','https://lawphil.net/statutes/repacts/ra2012/ra_10175_2012.html'],
  ['RA 10173, Sections 25 and 29','Data Privacy Act of 2012: unlawful processing of personal information and unauthorized entry into protected data systems, when applicable.','https://lawphil.net/statutes/repacts/ra2012/ra_10173_2012.html'],
  ['RA 8293, Sections 172.1(k) and 177, as amended','Intellectual Property Code: protection of qualifying photographic works and the rights holder’s exclusive rights, subject to legal exceptions.','https://lawphil.net/statutes/repacts/ra1997/ra_8293_1997.html']
 ]){
  const line=element('p'),link=element('a',name);link.href=url;link.target='_blank';link.rel='noopener noreferrer';link.style.cssText='color:#dceeff!important;-webkit-text-fill-color:#dceeff!important;text-decoration:underline;font-weight:700';
  line.append(link,document.createTextNode(' — '+description));law.append(line);
 }
 m.main.append(law,element('p','Applicable violations may be reported to the proper authorities and pursued through lawful remedies. Ordinary lawful viewing and statutory exceptions are not prohibited.'));
 if(db)m.main.append(button('Owner sign in',()=>{m.d.close();galleryOwnerSignIn()}));
 m.main.append(button('Close',()=>m.d.close()));
}
function galleryOwnerSignIn(){
 const m=modal('Owner sign in'),email=field(m.main,'Email','','email'),password=field(m.main,'Password','','password');
 email.required=true;password.required=true;password.autocomplete='current-password';email.autocomplete='username';
 m.main.append(element('p','Only the verified portfolio owner has permission to manage photographs.'),button('Sign in',()=>m.run(async()=>{
  if(!email.reportValidity()||!password.reportValidity())return;
  let data;
  try{data=await result(db.auth.signInWithPassword({email:email.value.trim(),password:password.value}));}finally{password.value='';}
  await sync(data?.session);
  const user=await verifiedGalleryOwner();
  if(m.d.open)m.d.close();
  if(!user||current!==user.id||!owner){galleryAccessNotice('Access denied. This account does not have verified portfolio owner permissions.');return;}
  picker('gallery');
 })));
}
let galleryUploadChecking=false;
async function requestGalleryUpload(){
 if(galleryUploadChecking||$('#pt-owner-access-notice[open]')||document.querySelector('dialog.pt-photo-editor[open]'))return;
 galleryUploadChecking=true;
 try{
  const user=await verifiedGalleryOwner();
  if(!user){galleryAccessNotice(db?'Access restricted. Sign in with the authorized owner account to upload or modify photos.':'Owner verification is unavailable. Photo management stays locked.');return;}
  if(!owner||current!==user.id)await sync({user});
  if(!owner||current!==user.id){galleryAccessNotice('Owner verification is incomplete. Please sign in again.');return;}
  picker('gallery');
 }catch{galleryAccessNotice('Owner verification is unavailable. Photo management stays locked.')}
 finally{galleryUploadChecking=false}
}
document.addEventListener('click',e=>{if(e.target.closest('#tt-add-photo')){void requestGalleryUpload()}});
if(new URLSearchParams(location.search).get('gallery-upload')==='1'&&$('#tt-add-photo')){
 const url=new URL(location.href);url.searchParams.delete('gallery-upload');history.replaceState(null,'',url.pathname+url.search+url.hash);
 setTimeout(()=>{$('#tt-open-full-album')?.click();void requestGalleryUpload()},0);
}
if(!db)return;
if(!$('#dashboard')){
 const rows=db.from('portfolio_edits').select('target,value').eq('page',page);
 Promise.all([rows,window.portfolioReady]).then(([{data}])=>{
  indexPage();indexed=true;badges();for(const r of data||[])try{fields.get(r.target)?.set(r.value)}catch{}
 });
}
db.auth.onAuthStateChange((event,session)=>setTimeout(()=>sync(session),0));
})();

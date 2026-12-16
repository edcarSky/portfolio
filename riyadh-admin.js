window.startRiyadhImporter = async db=>{
 const root=document.getElementById('riyadh-import')
 if(root.childElementCount)return
 root.innerHTML=`<style>
 #riyadh-import{color:#172b42;overflow-wrap:anywhere}
 #riyadh-import button{border:1px solid #294762;background:white;color:#172b42;border-radius:7px;padding:9px 13px;font:600 14px system-ui;cursor:pointer}
 #riyadh-import button.primary{background:#173858;color:white}
 #riyadh-import button:disabled{opacity:.55;cursor:default}
 #riyadh-import fieldset{border:0;padding:0;margin:0;min-width:0}
 #riyadh-import input[type=checkbox]{display:inline;width:auto;margin-right:8px}
 #ri-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr));gap:14px}
 #ri-cards article{border:1px solid #bfcbd8;border-radius:10px;padding:12px;background:#f4f7fa}
 #ri-cards img{width:100%;height:190px;object-fit:contain;cursor:zoom-in}
 #ri-cards label{margin:7px 0}
 #ri-cards input{padding:8px;box-sizing:border-box}
 #ri-preview{max-width:92vw;background:white;border:none;border-radius:10px}
 #ri-preview img{display:block;max-width:84vw;max-height:75vh;object-fit:contain}
 </style>
 <h2>Google Photos · Private preview</h2>
 <p>06 / Those Times · When in Riyadh, KSA</p>
 <p>Search for a place or year in Google Photos. Select multiple photos together, then choose Done. The portfolio server retrieves your selection for private viewing in this tab. Previews disappear on reload. Only Save as Draft or Publish Selected stores a portfolio copy. Your Google originals stay unchanged.</p>
 <fieldset><div class="row-actions"><button id="ri-connect" class="primary" disabled>Connect Google Photos</button><button id="ri-pick" disabled>Select Photos</button><button id="ri-stop" disabled>Disconnect</button></div>
 <button id="ri-view-all" type="button">All · View with Google Photos</button>
 <p>For private viewing, choose Google Photos, review each solo photo and tick its review box. Add a year and categories in Edit Details to include them in filters. No saving required.</p>
 <p id="ri-state" role="status">Google Photos disconnected</p>
 <p id="ri-picker"></p>
 <details open><summary>Batch details for new previews</summary>
 <p>Optional. Enter these once before selecting photos. Leave the year blank if uncertain. Edit individual details below.</p>
 <label>Company<input id="ri-company" maxlength="100" placeholder="MediVisa"></label>
 <label>Verified year<input id="ri-year" inputmode="numeric" maxlength="24" placeholder="January 2017 or 2017"></label>
 <label>Categories, separated by commas<input id="ri-tags" maxlength="180" placeholder="Office, Corporate Life"></label>
 </details>
 <div class="row-actions"><button id="ri-import" disabled>Retry Preview</button><button id="ri-all">Select New Previews</button><button id="ri-clear">Clear Selection</button><button id="ri-check">Check Duplicates</button></div>
 <p>Review each photo at full size. Publish solo photos only. Check for visible IDs, documents and personal information. Enter verified details only. Separate categories with commas.</p>
 <div class="row-actions"><button id="ri-save">Save as Draft</button><button id="ri-publish" class="primary">Publish Selected</button><button id="ri-hide">Unpublish</button><button id="ri-remove">Remove Selected Previews</button><button id="ri-delete">Delete Saved Copies</button></div>
 <p role="status" id="ri-msg"></p>
 <div id="ri-cards"></div></fieldset>
 <details><summary>Import History</summary><div id="ri-log"></div></details>
 <dialog id="ri-preview"><button>Close</button><img alt="Private photo review"></dialog>`
 const el=id=>root.querySelector('#ri-'+id)
 const msg=t=>el('msg').textContent=t
 const bucket=db.storage.from('riyadh-memories')
 async function readMemory(row,size){
   if(!row.archive_copy)return db.storage.from('riyadh-memories').download(row.id+'/'+size+'.webp')
   try{
     const {data,error}=await db.from('riyadh_archive').select('webp').eq('id',row.id).single()
     if(error)throw error
     const bytes=Uint8Array.from(atob(data.webp),ch=>ch.charCodeAt(0))
     return {data:new Blob([bytes],{type:'image/webp'}),error:null}
   }catch(error){return {data:null,error}}
 }
 const table=()=>db.from('riyadh_memories')
 const history=()=>db.from('riyadh_imports')
 const result=async request=>{const {data,error}=await request;if(error)throw error;return data}
 const cards=new Map(), hashes=new Set()
 let batchDetails={}
 let token='',expires=0,session='',pending=[],timer,expiry,client,run=0
 const say=t=>el('state').textContent=t
 const api=async(action,id='',pageToken='')=>{
   if(!token||Date.now()>=expires)throw Error('Reconnect Google Photos.')
   const {data,error}=await db.functions.invoke('riyadh-photo',{body:{action,id,pageToken,token}})
   if(error){
     const status=error.context?.status
     throw Error(status===401||status===403?'Owner session unavailable. Sign in to Portfolio Admin again.':'The photo service could not be reached. Try again.')
   }
   if(data?.pickerError){
     const reasons={401:'Google authorization expired. Reconnect Google Photos.',403:'Google denied Photos access. Check the permitted Google account and Picker API.',404:'This selection expired. Select photos again.',429:'Google is busy. Please retry in a moment.'}
     if(data.reason==='SERVICE_DISABLED')throw Error('Enable the Google Photos Picker API in the OAuth project.')
     throw Error(reasons[data.pickerError]||'Google Photos request failed ('+data.pickerError+').')
   }
   return data
 }
 const endSession=()=>{
   clearTimeout(timer);run++
   if(session)api('close',session).catch(()=>{})
   session='';pending=[];el('picker').replaceChildren();el('import').disabled=true
 }
 function disconnect(revoke){
   endSession();clearTimeout(expiry)
   if(revoke&&token)google.accounts.oauth2.revoke(token,()=>{})
   token='';expires=0;el('pick').disabled=el('stop').disabled=true
   say('Google Photos disconnected. Reconnect to select more photos.')
 }
 el('stop').onclick=()=>{disconnect(true);[...cards.values()].filter(c=>c.photo).forEach(remove);msg('Unsaved previews cleared.')}
 const script=document.createElement('script')
 script.src='https://accounts.google.com/gsi/client'
 script.onerror=()=>say('Google sign-in unavailable. Reload to retry.')
 script.onload=()=>{
   client=google.accounts.oauth2.initTokenClient({
    client_id:'311621161706-b6fj64e54m0k1js2nogg0f5vdfr701vl.apps.googleusercontent.com',
    scope:'https://www.googleapis.com/auth/photospicker.mediaitems.readonly',include_granted_scopes:false,
    error_callback:()=>say('Sign-in interrupted. Allow popups and retry.'),
    callback:r=>{
      if(!r.access_token){say(r.error==='access_denied'?'Google permission was declined. Reconnect using an allowed test account.':'Google sign-in failed. Reconnect to retry.');return}
      token=r.access_token;expires=Date.now()+Number(r.expires_in)*1000
      expiry=setTimeout(()=>disconnect(false),Number(r.expires_in)*1000)
      el('pick').disabled=el('stop').disabled=false
      say('Google authorization granted. Choose Select Photos.')
    }
   })
   el('connect').disabled=false
 }
 document.head.append(script)
 el('connect').onclick=()=>{disconnect(false);client.requestAccessToken()}
 const ms=(v,d)=>Number.isFinite(parseFloat(v))?parseFloat(v)*1000:d
 async function poll(n,until,wait){
   if(n!==run)return
   try{
     if(Date.now()>=until)throw Error('Selection expired. Choose Select Photos again.')
     const s=await api('status',session)
     if(n!==run)return
     if(!s.mediaItemsSet){
       const remaining=ms(s.pollingConfig?.timeoutIn,until-Date.now())
       const deadline=Math.min(until,Date.now()+remaining)
       if(remaining<=0)throw Error('Selection expired.')
       const interval=Math.max(1000,ms(s.pollingConfig?.pollInterval,wait))
       timer=setTimeout(()=>poll(n,deadline,interval),interval)
       return
     }
     const items=[]
     let page=''
     do{
       const data=await api('list',session,page)
       items.push(...(data.mediaItems||[]).filter(x=>x.type==='PHOTO'))
       page=data.nextPageToken
     }while(page&&n===run)
     if(n!==run)return
     pending=items;el('picker').replaceChildren()
     say(items.length?'Preparing your private preview.':'No photos selected.')
     el('import').disabled=!items.length
     if(items.length)await previewSelection()
   }catch(e){if(n===run)say(e.message+' Retry with Select Photos.')}
 }
 el('pick').onclick=async()=>{
   const company=el('company').value.trim(),taken=el('year').value.trim()
   if(taken&&!/^(?:(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+)?(?:200[5-9]|201[0-9]|2020)$/i.test(taken)){say('Use a month and year or a year from 2005 to 2020, or leave it blank.');return}
   const tags=[...new Set(['Saudi Arabia','Riyadh',company,...el('tags').value.split(',')].map(t=>t.trim().replace(/^#+/,'')).filter(Boolean))]
   batchDetails={company,taken,tags,place:'Riyadh, Saudi Arabia'}
   endSession()
   const n=run
   say('Opening Google Photos…')
   const win=window.open('about:blank','_blank')
   if(win)win.opener=null
   try{
     const s=await api('create')
     if(n!==run){win?.close();return}
     session=s.id
     const link=document.createElement('a')
     const picker=new URL(s.pickerUri)
     if(picker.protocol!=='https:'||picker.hostname!=='photos.google.com')throw Error('Invalid Google Photos Picker address.')
     picker.pathname=picker.pathname.replace(/\/$/,'')+'/autoclose'
     link.href=picker.href;link.target='_blank';link.rel='noopener';link.textContent='Open Google Photos Picker'
     el('picker').replaceChildren(link)
     if(win)win.location.href=picker.href
     say(win?'Choose photos and press Done. Your private preview will appear here.':'Open the Google Photos Picker link below, choose photos and press Done.')
     const wait=ms(s.pollingConfig?.pollInterval,5000)
     const until=Date.now()+ms(s.pollingConfig?.timeoutIn,600000)
     timer=setTimeout(()=>poll(n,until,wait),wait)
   }catch(e){win?.close();say(e.message)}
 }
 async function resize(blob,width){
   const img=await createImageBitmap(blob)
   const ratio=Math.min(1,width/Math.max(img.width,img.height))
   const c=document.createElement('canvas')
   c.width=Math.max(1,Math.round(img.width*ratio));c.height=Math.max(1,Math.round(img.height*ratio))
   c.getContext('2d').drawImage(img,0,0,c.width,c.height);img.close()
   const file=await new Promise(resolve=>c.toBlob(resolve,'image/webp',.9))
   if(file?.type!=='image/webp')throw Error('WebP conversion failed')
   return file
 }
 function add(row,meta,photo,thumb){
   const node=document.createElement('article')
   node.innerHTML=`<label><input type="checkbox"><span></span></label><img alt="Review photo" tabindex="0" role="button"><p></p><details><summary>Edit Details</summary></details>`
   const badge=node.querySelector('span'),check=node.querySelector('input'),img=node.querySelector('img')
   const solo=document.createElement('input'),review=document.createElement('label')
   solo.type='checkbox'
   check.checked=!!photo||!row.published
   solo.checked=row.solo_reviewed===true
   review.append(solo,'I reviewed this photo. Only Edcar appears, with no other people or sensitive details.')
   node.querySelector('details').before(review)
   const c={node,check,row,meta,photo,thumb,badge,solo,fields:{}}
   cards.set(row.id,c)
   if(meta?.fingerprint)hashes.add(meta.fingerprint)
   badge.textContent=photo?'Preview':row.published?'Published':'Private draft'
   node.querySelector('p').textContent=[meta?.filename,meta?.google_time?'Google timestamp, verify before use. '+meta.google_time:''].filter(Boolean).join(' · ')
   if(thumb)img.src=URL.createObjectURL(thumb)
   else{
     const loadThumb=()=>readMemory(row,'thumb').then(({data})=>{if(data&&node.isConnected)img.src=URL.createObjectURL(data)})
     if('IntersectionObserver' in window){
       const observer=new IntersectionObserver(entries=>{
         if(entries.some(e=>e.isIntersecting)){observer.disconnect();loadThumb()}
       },{rootMargin:'160px'})
       observer.observe(img)
     }else loadThumb()
   }
   img.onclick=async()=>{
     try{
       const file=photo||await result(readMemory(row,'photo'))
       const viewer=el('preview')
       viewer.querySelector('img').src=URL.createObjectURL(file)
       viewer.showModal()
     }catch{msg('Preview unavailable. Please retry.')}
   }
   img.onkeydown=e=>{if(e.key==='Enter')img.click()}
   for(const [key,title] of Object.entries({caption:'Caption',tags:'Categories',taken:'Month and Year (e.g. January 2017 or 2017)',place:'City and country',company:'Company',position:'Position',source:'Private verification notes'})){
     const label=document.createElement('label'),input=document.createElement('input')
     label.textContent=title;input.value=key==='tags'?row.tags.join(', '):key==='source'?meta?.source||'':row[key]||''
     input.maxLength=300;label.append(input);node.querySelector('details').append(label);c.fields[key]=input
   }
   el('cards').prepend(node)
 }
 el('preview').querySelector('button').onclick=()=>el('preview').close()
 el('preview').onclose=()=>URL.revokeObjectURL(el('preview').querySelector('img').src)
 function remove(c){
   URL.revokeObjectURL(c.node.querySelector('img').src)
   cards.delete(c.row.id);hashes.delete(c.meta?.fingerprint);c.node.remove()
 }
 const selected=()=>[...cards.values()].filter(c=>c.check.checked)
 el('all').onclick=()=>cards.forEach(c=>c.check.checked=!!c.photo)
 el('clear').onclick=()=>cards.forEach(c=>c.check.checked=false)
 el('remove').onclick=()=>selected().filter(c=>c.photo).forEach(remove)
 el('check').onclick=()=>msg(hashes.size+' distinct photo fingerprints. Exact repeats are skipped during preview.')
 const gallery=document.getElementById('ri-gallery')
 const panel=document.getElementById('tt-private')
 if(gallery&&panel){
   root.after(gallery)
   panel.getReviewed=()=>[...cards.values()].filter(c=>c.photo&&c.solo.checked&&!c.row.published).map(c=>({
     id:c.row.id,company:c.fields.company.value,place:c.fields.place.value,privateBlob:c.photo,caption:c.fields.caption.value,taken:c.fields.taken.value,
     tags:c.fields.tags.value.split(',').map(t=>t.trim().replace(/^#+/,'')).filter(Boolean)
   }))
   el('view-all').onclick=async()=>{
     if(!panel.getReviewed().length){
       if([...cards.values()].some(c=>c.photo)){msg('Review a solo photo and tick its review box first.');return}
       if(token)el('pick').click()
       else if(client)el('connect').click()
       else say('Waiting for Google sign-in. If unavailable, reload this page.')
       return
     }
     gallery.hidden=false
     if(panel.reloadGallery)await panel.reloadGallery()
     else if(!gallery.dataset.loading){
       gallery.dataset.loading='1'
       const js=document.createElement('script')
       js.src='those-times.js?v=20261216-catalog1'
       js.onerror=()=>{delete gallery.dataset.loading;panel.textContent='Unable to load gallery. Try again.'}
       document.head.append(js)
     }
     gallery.scrollIntoView({block:'start'})
   }
   const invalidate=()=>{
     if(gallery.hidden)return
     gallery.hidden=true
     document.getElementById('tt-dialog')?.close()
     panel.reloadGallery?.()
   }
   root.addEventListener('change',invalidate)
   el('cards').addEventListener('change',e=>{
     if(e.target.type==='checkbox')el('view-all').textContent='All · View with Google Photos ('+panel.getReviewed().length+')'
   })
   const showAll=document.createElement('button')
   showAll.type='button'
   showAll.textContent='View in All'
   showAll.onclick=()=>el('view-all').click()
   el('cards').before(showAll)
   if(location.hash==='#riyadh-import')root.scrollIntoView()
   root.addEventListener('click',e=>{if(['ri-remove','ri-stop','ri-publish','ri-delete','ri-hide','ri-save'].includes(e.target.id))invalidate()})
   db.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT')location.reload()})
 }else el('view-all').hidden=true
 const busy=async work=>{
   const fs=root.querySelector('fieldset')
   fs.disabled=true
   try{await work()}catch(e){msg('Operation failed. '+(e.message||'Retry.'))}finally{fs.disabled=false}
 }
 const previewSelection=()=>busy(async()=>{
   const previewRun=run
   const retry=[]
   let reason=''
   let added=0,skipped=0,i=0
   for(const item of pending){
     msg('Preparing photo '+(++i)+' of '+pending.length)
     try{
       const file=await result(db.functions.invoke('riyadh-photo',{body:{baseUrl:item.mediaFile.baseUrl,token}}))
       const fingerprint=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer())),v=>v.toString(16).padStart(2,'0')).join('')
       if(hashes.has(fingerprint)){skipped++;continue}
       const photo=await resize(file,2048),thumb=await resize(photo,520)
       if(previewRun!==run)return
       add({id:crypto.randomUUID(),...batchDetails},{fingerprint,filename:item.mediaFile.filename,google_time:item.createTime},photo,thumb)
       added++
     }catch(e){
       const status=e.context?.status
       reason=status===401?'Reconnect Google Photos and sign in again if prompted.':status===403?'Sign in to Portfolio Admin again.':status===422?'Google could not deliver this photo. Select it again.':'Choose Retry Preview or reconnect and select again.'
       retry.push(item)
     }
   }
   if(previewRun!==run)return
   pending=retry
   if(!retry.length){endSession();say('Private preview complete. No new photos saved or published.')}else say('Some previews failed. Choose Retry Preview.')
   msg(added+' previews, '+skipped+' duplicates, '+retry.length+' failed.'+(retry.length?' '+reason:' Click a preview to enlarge it.'))
 })
 el('import').onclick=previewSelection
 const paths=id=>[id+'/photo.webp',id+'/thumb.webp']
 async function save(c,published){
   const id=c.row.id
   const values=Object.fromEntries(Object.entries(c.fields).map(([key,input])=>[key,input.value.trim()]))
   const {source,...details}=values
   details.tags=[...new Set(details.tags.split(',').map(v=>v.trim()).filter(Boolean))]
   if(c.photo){
     await result(table().insert({id,...details}))
     try{
       await result(history().insert({id,...c.meta,source}))
       const [photo,thumb]=paths(id)
       await result(bucket.upload(photo,c.photo,{cacheControl:'0'}))
       await result(bucket.upload(thumb,c.thumb,{cacheControl:'0'}))
     }catch(e){
       await bucket.remove(paths(id))
       await table().delete().eq('id',id)
       throw e
     }
     c.photo=null;c.thumb=null;c.badge.textContent='Private draft'
   }else await result(history().update({source}).eq('id',id))
   await result(table().update({...details,published,solo_reviewed:c.solo.checked}).eq('id',id).select('id').single())
   c.row.published=published
   c.badge.textContent=published?'Published':'Private draft'
 }
 async function log(){
   const data=await result(history().select('filename,imported_at').order('imported_at',{ascending:false}).limit(100))
   el('log').replaceChildren(...data.map(r=>{
     const p=document.createElement('p');p.textContent=new Date(r.imported_at).toLocaleString()+' · '+r.filename;return p
   }))
 }
 for(const action of ['save','publish','hide','delete']){
   el(action).onclick=()=>busy(async()=>{
     const items=selected().filter(c=>!c.photo||['save','publish'].includes(action))
     if(!items.length){msg('Select applicable photos first.');return}
     if(action==='publish'&&items.some(c=>!c.solo.checked)){
       msg('Review each selected photo and confirm that only Edcar appears. Selecting a batch does not confirm review.');return
     }
     if(action==='publish'&&!confirm('Publish '+items.length+' photos publicly? Confirm you reviewed every photo, only Edcar appears, and all details are safe to share.'))return
     if(action==='delete'&&!confirm('Delete '+items.length+' saved portfolio copies and their import records? Google originals stay unchanged.'))return
     if(action==='save'&&items.some(c=>c.row.published)&&!confirm('Saving as draft will unpublish the selected public photos. Continue?'))return
     let ok=0,failed=0
     for(const c of items){
       msg('Processing '+(ok+failed+1)+' of '+items.length)
       try{
         if(action==='delete'||action==='hide'){
           await result(table().update({published:false}).eq('id',c.row.id).select('id').single())
           c.row.published=false;c.badge.textContent='Private draft'
           if(action==='delete'){
             if(!c.row.archive_copy)await result(bucket.remove(paths(c.row.id)))
             await result(table().delete().eq('id',c.row.id))
             remove(c)
           }
         }else await save(c,action==='publish')
         c.check.checked=false;ok++
       }catch(e){failed++;c.badge.textContent='Check status. '+e.message}
     }
     msg(ok+' completed, '+failed+' failed.'+(failed?' Review errors and retry.':''))
     await log()
   })
 }
 await busy(async()=>{
   for(let i=0;;i+=500){
     const rows=await result(table().select('*,riyadh_imports(*)').order('created_at').order('id').range(i,i+499))
     for(const row of rows)add(row,row.riyadh_imports)
     if(rows.length<500)break
   }
   await log()
 })
}

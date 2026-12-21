(()=>{
 'use strict'
 const catalog=window.ThoseTimesCatalog, page='those-times'
 const fields={caption:'Description',taken:'Date or year, 2005 to 2020',place:'Location',company:'Company',position:'Position',tags:'Hashtags, separated by commas'}
 const columns=Object.keys(fields).join(',')
 const originals=new Map(catalog.memories.map(row=>[row.id,{...row}]))
 const curated=(id,value)=>{
   const row={...originals.get(id)}, data=JSON.parse(value||'{}')
   for(const key in fields){
     if(key==='tags'){
       if(Array.isArray(data.tags)&&data.tags.every(t=>typeof t==='string'))row.tags=[...new Set([catalog.farewell,...data.tags])]
     }else if(typeof data[key]==='string')row[key]=data[key]
   }
   return row
 }
 async function hydrate(db){
   if(!db)return
   const {data,error}=await db.from('portfolio_edits').select('target,value').eq('page',page)
   if(error)throw error
   for(const row of catalog.memories){
     const saved=data.find(x=>x.target===row.id)
     Object.assign(row,curated(row.id,saved?.value))
   }
 }
 const style=document.createElement('style')
 style.textContent=`
 #tt-dialog:has(.photo-tools) #tt-full-gallery{position:static!important;transform:none!important;max-width:100%!important}
 #tt-dialog:has(.photo-tools) #tt-count{bottom:54px!important}
 #tt-dialog:has(.photo-tools) .tt-top{padding-bottom:88px!important}
 html body .photo-tools{display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;pointer-events:auto;color:white;text-shadow:0 1px 4px #111}
 #tt-dialog .photo-tools{position:absolute;bottom:6px;left:54px;right:54px}
 html body :is(#tt-dialog,#album) .photo-tools button{all:unset!important;cursor:pointer!important;font:700 13px/1.4 system-ui!important;color:white!important;-webkit-text-fill-color:white!important;text-decoration:underline!important;text-underline-offset:3px!important;padding:11px 2px!important;pointer-events:auto!important}
 .photo-tools button+button:before,.photo-tools a+button:before{content:'_';margin-right:12px}
 html body :is(#tt-dialog,#album) .photo-tools button:focus-visible{outline:2px solid white!important}
 @media(max-width:640px){#tt-dialog .photo-tools{gap:0 10px;left:40px;right:40px}#tt-dialog .photo-tools a+button:before{content:none}
 #tt-dialog:has(.photo-tools) #tt-full-gallery{flex-basis:100%}
 #tt-dialog:has(.photo-tools) #tt-count{bottom:82px!important}
 #tt-dialog:has(.photo-tools) .tt-top{padding-bottom:114px!important}}
 html body dialog#photo-details{position:fixed!important;inset:0!important;margin:auto!important;padding:0!important;width:min(460px,92vw)!important;height:fit-content!important;max-height:88dvh!important;overflow:auto!important;background:#fff!important;color:#17334e!important;border:0!important;border-radius:16px!important;font:15px/1.45 system-ui}
 #photo-details::backdrop{background:#10283dbb}
 #photo-details .photo-bar{position:sticky;top:0;display:flex;align-items:center;justify-content:space-between;padding:8px 16px;background:#203c59;color:white;font-size:18px;z-index:5}
 html body #photo-details button{border:0!important;border-radius:9px!important;background:#214f73!important;color:white!important;-webkit-text-fill-color:white!important;min-height:44px!important;padding:6px 16px!important;cursor:pointer}
 html body #photo-details .photo-bar button{background:white!important;color:#172d43!important;-webkit-text-fill-color:#172d43!important;font: bold 25px/1 system-ui!important}
 #photo-details form{display:grid;gap:12px;padding:16px}
 html body #photo-details label{display:block;color:#17334e!important;font-weight:600}
 html body #photo-details :is(textarea,input){display:block;box-sizing:border-box;width:100%;padding:9px;border:1px solid #98afbf;border-radius:7px;font:16px system-ui;background:white!important;color:#162f45!important;-webkit-text-fill-color:#162f45!important}
 #photo-details [role=status]{color:#8d2038;overflow-wrap:anywhere}
 `
 document.head.append(style)
 function bind(db,host,link,upload,saved){
   let row,owner=false,epoch=0,dialog
   const actions=document.createElement('div')
   actions.className='photo-tools'
   function render(){
     if(link&&actions.contains(link))actions.before(link)
     actions.remove()
     if(!owner||!row||row.privateBlob)return
     actions.replaceChildren()
     if(link)actions.append(link)
     for(const [text,fn] of [['Edit photo',()=>edit(row)],['Upload photo',upload]]){
       const button=document.createElement('button')
       button.type='button';button.textContent=text;button.onclick=fn
       actions.append(button)
     }
     host.append(actions)
   }
   async function verified(){
     const {data}=await db.auth.getUser()
     if(!data?.user?.email_confirmed_at||data.user.app_metadata?.role!=='portfolio_owner')return false
     const check=await db.rpc('is_portfolio_owner')
     return !check.error&&check.data===true
   }
   db?.auth.onAuthStateChange((event,session)=>{
     const n=++epoch
     if(!session?.user||event==='SIGNED_OUT'){owner=false;dialog?.close();render();return}
     setTimeout(async()=>{
       const ok=await verified().catch(()=>false)
       if(n!==epoch)return
       owner=ok
       if(!ok)dialog?.close()
       render()
     },0)
   })
   async function edit(item){
     if(dialog?.open||!owner)return
     const d=dialog=document.createElement('dialog')
     d.id='photo-details';d.setAttribute('aria-label','Edit photo details')
     d.innerHTML='<div class="photo-bar"><strong>Edit photo</strong><button type="button" aria-label="Close editor">×</button></div><form><div role="status">Loading saved details…</div></form>'
     const form=d.querySelector('form'),status=form.firstChild
     d.querySelector('button').onclick=()=>d.close()
     d.onclick=e=>{if(e.target===d)d.close()}
     d.onclose=()=>d.remove()
     document.body.append(d);d.showModal()
     const id=item.id,custom=originals.has(id),initial={}
     let current
     try{
       if(!await verified())throw Error()
       const res=custom?await db.from('portfolio_edits').select('value').eq('page',page).eq('target',id).maybeSingle():
         await db.from('riyadh_memories').select(columns).eq('id',id).single()
       if(res.error)throw res.error
       current=custom?curated(id,res.data?.value):res.data
       if(!current||!d.open)throw Error()
     }catch{status.textContent='Unable to load saved details. Check your owner session and reopen.';return}
     status.textContent=''
     for(const [key,title] of Object.entries(fields)){
       const label=document.createElement('label'),input=document.createElement(key==='caption'||key==='tags'?'textarea':'input')
       label.textContent=title;input.name=key
       input.value=key==='tags'?(current.tags||[]).join(', '):current[key]||''
       initial[key]=input.value
       label.append(input);status.before(label)
     }
     const submit=document.createElement('button')
     submit.textContent='Save details';form.append(submit)
     form.onsubmit=async e=>{
       e.preventDefault()
       if(submit.disabled)return
       const patch={}
       for(const key in fields){
         const value=form.elements[key].value.trim()
         if(value===initial[key].trim())continue
         if(key==='taken'&&value&&!/^(?:(?!\d{4}).)*\b(?:200[5-9]|201\d|2020)\b(?!.*\d{4}).*$/.test(value)&&! /^(?:200[5-9]|201\d|2020)\s*[-–]\s*(?:200[5-9]|201\d|2020)$/.test(value)){
           status.textContent='Enter a year from 2005 to 2020, or leave blank for an unconfirmed date.';return
         }
         if(key==='tags'){
           const tags=value.split(/[,#\n]/).map(t=>t.trim()).filter(Boolean)
           if(tags.some(t=>!current.tags?.includes(t)&&(!catalog.category(t)||/^\d{4}$/.test(t)))){status.textContent='Use short category names. Enter years in the date field.';return}
           patch.tags=[...new Set(custom?[catalog.farewell,...tags]:tags)]
         }else patch[key]=value
       }
       if(!Object.keys(patch).length){d.close();return}
       submit.disabled=true;status.textContent='Saving…'
       try{
         if(!await verified()||!d.open)throw Error()
         const data=Object.fromEntries(Object.keys(fields).map(k=>[k,patch[k]??current[k]??'']))
         const res=custom?await db.from('portfolio_edits').upsert({page,target:id,value:JSON.stringify(data)},{onConflict:'page,target'}).select('value').single():
           await db.from('riyadh_memories').update(patch).eq('id',id).select(columns).single()
         if(res.error||!res.data)throw Error()
         const stored=custom?curated(id,res.data.value):res.data
         Object.assign(item,catalog.normalize(stored))
         d.close()
       }catch{status.textContent='Save not confirmed. Check your connection and owner session.';submit.disabled=false;return}
       saved(item)
     }
   }
   return item=>{row=item;render()}
 }
 window.PhotoDetails={bind,hydrate}
})()

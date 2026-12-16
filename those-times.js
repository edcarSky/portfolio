(() => {
 const el=id=>document.getElementById('tt-'+id)
 const ownerView=document.getElementById('tt-private')
 const cfg=window.PORTFOLIO_CONFIG
 const db=cfg&&window.supabase?.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:'tt-public'}})
 const grid=el('grid'), dialog=el('dialog'), preview=dialog.querySelector('.tt-preview')
 // Mount the controls with their script so cached portfolio pages also work.
 if(!grid||!dialog)return
 if(!el('pages'))grid.insertAdjacentHTML('afterend',`<div id="tt-pages" hidden><button id="tt-back" class="tt-refresh" type="button" aria-label="Previous batch"><span aria-hidden="true">‹</span> Back</button><span id="tt-page" role="status"></span><button id="tt-more" class="tt-refresh" type="button" aria-label="Next batch">Next <span aria-hidden="true">›</span></button></div>`)
 const style=document.createElement('style')
 style.textContent=`#those-times #tt-grid{max-width:100%;border-radius:9px;overflow:hidden}
#those-times #tt-grid[data-count="1"]{max-width:420px;margin-inline:auto}
#those-times #tt-grid[data-count="2"]{max-width:840px;margin-inline:auto}
#those-times #tt-grid{display:grid;grid-auto-rows:auto;grid-auto-flow:row;grid-template-columns:repeat(var(--groups,1),minmax(0,1fr));gap:4px;margin-inline:auto}
#those-times #tt-grid:is([data-count="1"],[data-count="2"],[data-count="3"],[data-count="4"]){max-width:470px}
#those-times #tt-grid:is([data-count="5"],[data-count="6"],[data-count="7"],[data-count="8"]){max-width:850px}
#those-times .tt-block{display:grid;width:100%;min-width:0;aspect-ratio:1.93;gap:4px}
#those-times #tt-grid[data-count="1"]{max-width:260px}
#those-times #tt-grid[data-count="1"] .tt-block{aspect-ratio:.88}
#those-times #tt-grid[data-count="2"] .tt-block{aspect-ratio:1.5}
#those-times #tt-pages:not([hidden]){display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:8px;margin-top:10px;max-width:360px;width:100%;box-sizing:border-box}
html body #those-times #tt-pages button.tt-refresh{display:flex;align-items:center;justify-content:center;gap:6px;min-width:0;min-height:44px;padding:6px 10px!important;border:1px solid #b8c7d3!important;border-radius:8px!important;font:500 13px/1.2 system-ui,sans-serif!important;white-space:nowrap;box-shadow:none!important}
#those-times #tt-pages button span{font-size:20px;line-height:1}
#those-times #tt-page{white-space:nowrap;text-align:center;font:500 12px/1.3 system-ui,sans-serif;font-variant-numeric:tabular-nums}
@media(max-width:767px){#those-times #tt-pages:not([hidden]){max-width:320px;width:100%;margin:12px auto 24px;gap:6px}html body #those-times #tt-pages button.tt-refresh{padding:6px 5px!important}#those-times #tt-page{font-size:11px}#those-times .tt-grid{min-width:0}}
#those-times #tt-pages button:disabled{opacity:.55;cursor:default}
#those-times #tt-years{display:grid;grid-template-columns:repeat(16,minmax(0,1fr));gap:4px;flex:0 0 100%;min-width:0;margin:4px 0 0}
html body #those-times #tt-filters #tt-years button.tt-refresh{padding:6px 0!important;border-radius:6px!important;min-height:34px;font-variant-numeric:tabular-nums!important}
#those-times #tt-grid[aria-busy=true]{pointer-events:none;opacity:.55}
@media(max-width:960px){#those-times #tt-years{grid-template-columns:repeat(8,minmax(0,1fr))}}
@media(max-width:460px){#those-times #tt-years{grid-template-columns:repeat(4,minmax(0,1fr))}}
#those-times #tt-info{margin:4px 0 10px;font-size:14px}
@media(max-width:820px){#those-times #tt-grid{grid-template-columns:1fr;gap:3px}#those-times .tt-block{gap:3px;aspect-ratio:2.12}}
@media(min-width:600px) and (max-width:820px){#those-times #tt-grid{max-width:560px}}
#those-times #tt-grid .tt-tile{display:block;position:relative;min-height:0;min-width:0;flex:1 1 0;overflow:hidden;padding:0;border:0!important;border-radius:0!important}
#those-times #tt-grid .tt-tile img{position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:cover}
#those-times #tt-grid .tt-tile:focus-visible{outline:3px solid white;outline-offset:-5px}

`
 document.head.append(style)
 let all=[], list=[], tag='', index=0, start=0, generation=0
 const label=row=>[row.privateBlob?'Private Google Photos preview':'',row.caption,row.position,row.company,row.place,row.taken].filter(Boolean).join(' · ')||'Edcar in Riyadh'
 const clear=node=>{
   node.querySelectorAll('img').forEach(img=>URL.revokeObjectURL(img.src))
   node.replaceChildren()
 }
 async function readMemory(row,size){
   if(row.privateBlob)return {data:row.privateBlob,error:null}
   if(!row.archive_copy)return db.storage.from('riyadh-memories').download(row.id+'/'+size+'.webp')
   try{
     const {data,error}=await db.from('riyadh_archive').select('webp').eq('id',row.id).single()
     if(error)throw error
     const bytes=Uint8Array.from(atob(data.webp),ch=>ch.charCodeAt(0))
     return {data:new Blob([bytes],{type:'image/webp'}),error:null}
   }catch(error){return {data:null,error}}
 }
 async function load(img,size){
   const {data,error}=await readMemory(img.memory,size)
   if(!img.isConnected)return
   if(error){img.replaceWith('Photo unavailable. Refresh memories.');return}
   img.src=URL.createObjectURL(data)
 }
 function show(i){
   index=(i+list.length)%list.length
   const row=list[index]
   el('caption').textContent=(fallback?'Other Riyadh memories · ':'')+label(row)
   el('count').textContent=(index+1)+' / '+list.length
   clear(preview)
   const img=new Image()
   img.alt=label(row)
   img.memory=row
   img.dataset.id=row.id
   if(row.caption==='Outside Dar Al Arkan')img.dataset.scene='entrance'
   img.onclick=e=>{
     // The contain box includes empty margins beside portrait photographs.
     if(e.detail&&!img.classList.contains('zoom')&&img.naturalWidth){
       const box=img.getBoundingClientRect()
       const scale=Math.min(box.width/img.naturalWidth,box.height/img.naturalHeight)
       if(Math.abs(e.clientX-box.left-box.width/2)>img.naturalWidth*scale/2||
          Math.abs(e.clientY-box.top-box.height/2)>img.naturalHeight*scale/2){
         dialog.close()
         return
       }
     }
     img.classList.toggle('zoom')
   }
   preview.append(img)
   if(row.photo)img.src=row.photo
   else if(row.archive_copy&&row.thumbnail?.data)img.src=URL.createObjectURL(row.thumbnail.data)
   else load(img,'photo')
 }
 function category(raw){
   const key=String(raw).trim().replace(/^#+/,'').replace(/\s+/g,' ').trim()
   const alias={'ksa':'Saudi Arabia','saudiarabia':'Saudi Arabia','saudi arabia':'Saudi Arabia','riyadh':'Riyadh','office':'Office','travel':'Travel','corporate life':'Corporate Life','professional portraits':'Professional Portraits','personal memories':'Personal Memories','officememories':'Office Moments','technicalsupport':'Technical Support','satellitetv':'Satellite TV','ofwlife':'OFW Life','pandemic2020':'Pandemic 2020','pandemic 2020':'Pandemic 2020'}
   if(key.length>48||!/^[\p{L}\p{N}][\p{L}\p{N} &'-]*$/u.test(key))return '';
   return alias[key.toLowerCase()]||key
 }
 // Each group fills two tracks. Pair landscape shots and keep portraits tall.
 function mix(items){
   for(let i=items.length-1;i>0;i--){
     const j=Math.floor(Math.random()*(i+1))
     ;[items[i],items[j]]=[items[j],items[i]]
   }
   return items
 }
 function plan(items,previous){
   const count=Math.ceil(items.length/4)
   const sizes=Array.from({length:count},(_,i)=>Math.ceil((items.length-i)/count))
   const pairs=sizes.filter(n=>n>=3).length
   // Prefer a wider frame for the seated portrait with room around the face.
   const fit=t=>t.row.caption==='Portrait with a yellow tie' ? 0.98:t.ratio
   const ranked=mix(items.slice()).sort((a,b)=>fit(b)-fit(a))
   const wide=mix(ranked.splice(0,pairs*2)), tall=mix(ranked)
   const groups=sizes.map(n=>{
     const columns=[]
     if(n>=3)columns.push(wide.splice(0,2))
     for(const tile of tall.splice(0,n>=3?n-2:n))columns.push([tile])
     return mix(columns)
   })
   if(items.length>1&&groups[0][0][0].row.id===previous)groups[0].push(groups[0].shift())
   return groups
 }
 let batches=[],batch=0,painting=0
 const random=(a,b)=>a+Math.random()*(b-a)
 function updateControls(){
   el('pages').hidden=!batches.length
   el('page').textContent=batches.length?'Batch '+(batch+1)+' of '+batches.length:'No matching photos'
   el('back').disabled=batch===0
   el('more').disabled=batch+1>=batches.length
 }
 const years=Array.from({length:16},(_,i)=>String(2005+i))
 const yearOf=r=>String(r.taken||'').match(/\b(?:200[5-9]|201\d|2020)\b/)?.[0]||''
 const storageKey='tt-opening-ids-v1'
 let prior=[]
 try{
   const saved=JSON.parse(localStorage.getItem(storageKey)||'[]')
   if(Array.isArray(saved))prior=saved.slice(0,12)
 }catch{}
 const farewell="MedivisaFarewell"
 const memories=["The group under the MediVisa sign", "Three colleagues at reception", "A colleague at reception", "The team around a workstation", "Thumbs up from the team", "Three colleagues by the window", "Standing beside a colleague", "A selfie by the window", "A candid selfie", "Two colleagues smiling", "A handshake across a desk", "Gathered around a desk", "A desk selfie", "Standing by the office window", "At my desk", "Elevator mirror portrait", "Seated portrait", "One last mirror photo"].map((caption,i)=>({
   id:"medivisa-farewell-"+i,caption,company:"MediVisa",place:"Riyadh",taken:"January 2017",
   tags:[farewell,"MediVisa","Riyadh","Saudi Arabia","Office","Personal Memories"],
   photo:"assets/medivisa-farewell/"+String(i+1).padStart(2,"0")+".webp"
 }))
 const requested=location.hash.toLowerCase()==="#medivisafarewell"?farewell:new URLSearchParams(location.search).get('memory')||''
 if(years.includes(requested)||[farewell,'Alhokair','Dar Al Arkan','MediVisa','Innovative Solutions','Thursday Style'].includes(requested))tag=requested
 let fallback=false,filtered=!!ownerView||!!tag
 let latestIds=new Set()
 function setBatches(){
   const rows=all.filter(r=>!tag||(years.includes(tag)?(yearOf(r)===tag||r.taken==='2009–2010'&&tag==='2010'):r.tags.includes(tag)))
   const recent=new Set(tag?list.map(r=>r.id):prior)
   const rotated=items=>mix(items).sort((a,b)=>Number(recent.has(a.id))-Number(recent.has(b.id)))
   fallback=false
   let ordered
   if(fallback){
     ordered=rotated(all.slice()).slice(0,12)
   }else if(!tag&&!filtered){
     // Pick a fresh mix from the controlling uploads before later imports.
     const pool=rotated(rows.filter(r=>r.archive_copy))
     const fresh=pool.filter(r=>!recent.has(r.id))
     const dated=fresh.filter(r=>yearOf(r))
     const lead=dated.find(r=>yearOf(r)==='2008')
     if(lead)dated.unshift(...dated.splice(dated.indexOf(lead),1))
     const undated=fresh.filter(r=>!yearOf(r))
     const earlierCount=4+Math.floor(Math.random()*3)
     const first=mix([...dated.slice(0,12-earlierCount),...undated.slice(0,earlierCount)])
     const seen=new Set(first.map(r=>r.id))
     ordered=first.concat(pool.filter(r=>!seen.has(r.id)),mix(rows.filter(r=>!r.archive_copy)))
   }else{
     // Give approved Picker records first priority for any explicit filter.
     ordered=rotated(rows.filter(r=>r.privateBlob)).concat(rotated(rows.filter(r=>!r.archive_copy&&!r.privateBlob)),rotated(rows.filter(r=>r.archive_copy)))
   }
   if(latestIds.size){
     ordered.sort((a,b)=>Number(latestIds.has(b.id))-Number(latestIds.has(a.id)))
     latestIds.clear()
   }
   batches=[]
   for(let i=0;i<ordered.length;i+=12)batches.push(ordered.slice(i,i+12))
   batch=0
   updateControls()
 }
 function filters(){
   const root=el('filters')
   root.replaceChildren()
   if(el('farewell'))el('farewell').hidden=tag!==farewell
   const tags=new Set(['',farewell,...all.flatMap(r=>r.tags).filter(v=>!years.includes(v))])
   const dates=document.createElement('div')
   dates.id='tt-years'
   dates.setAttribute('role','group')
   dates.setAttribute('aria-label','Filter by year')
   for(const name of [...tags,...years]){
     const b=document.createElement('button')
     b.type='button'
     b.className='tt-refresh'
     b.textContent=years.includes(name)?name:name?'#'+name:'All'
     b.setAttribute('aria-pressed',String(name===tag))
     b.onclick=()=>{
       filtered=true
       tag=name
       if(name===farewell||location.hash.toLowerCase()==="#medivisafarewell")history.replaceState(null,"",name===farewell?"#MedivisaFarewell":"#those-times")
       root.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))
       return refresh(true)
     }
     ;(years.includes(name)?dates:root).append(b)
   }
   root.append(dates)
 }
 async function render(){
   const run=++painting
   const rows=batches[batch]||[]
   const previous=list[0]?.id||prior[0]
   el('shuffle-only').disabled=rows.length<2
   el('info').textContent=rows.length?'Loading photographs…':years.includes(tag)?'No published photos with a confirmed date in '+tag+'.':all.length?'No photographs in this category yet.':'No photos published yet.'
   const tiles=await Promise.all(rows.map(async row=>{
     const img=new Image()
     img.alt=label(row)
     img.dataset.id=row.id
     try{
       if(row.photo){
         img.src=row.photo
         await img.decode()
         return {img,row,ratio:img.naturalWidth/img.naturalHeight}
       }
       const file=row.thumbnail||await readMemory(row,'thumb')
       if(!file.data)throw Error()
       img.src=URL.createObjectURL(file.data)
       await img.decode()
       if(run===painting)row.thumbnail=file
       return {img,row,ratio:img.naturalWidth/img.naturalHeight}
     }catch{
       if(img.src)URL.revokeObjectURL(img.src)
       return null
     }
   }))
   if(run!==painting){
     tiles.forEach(t=>{if(t)URL.revokeObjectURL(t.img.src)})
     return
   }
   if(rows.length&&!tiles.some(Boolean)&&list.length&&list.every(r=>rows.some(a=>a.id===r.id))){
     el('info').textContent='Photos could not load. Showing the previous selection. Try Refresh memories.'
     return
   }
   if(dialog.open)dialog.close()
   const groups=plan(tiles.filter(Boolean),previous)
   const fragment=document.createDocumentFragment()
   list=[]
   groups.forEach(columns=>{
     const block=document.createElement('div')
     block.className='tt-block'
     block.style.gridTemplateColumns=columns.map(col=>{
       const ratio=col.length===2?(col[0].ratio+col[1].ratio)/4:col[0].ratio
       return (Math.max(.62,Math.min(.88,ratio))*random(.9,1.1))+'fr'
     }).join(' ')
     block.style.gridTemplateRows='minmax(0,'+random(.86,1.14)+'fr) minmax(0,1fr)'
     columns.forEach((col,x)=>col.forEach(({img,row},y)=>{
       const i=list.push(row)-1
       const b=document.createElement('button')
       b.type='button'
       b.className='tt-tile'
       b.style.gridColumn=String(x+1)
       b.style.gridRow=col.length===2?String(y+1):'1 / 3'
       const focus=row.caption==='Outside Dar Al Arkan'?76:row.caption==='Portrait in pink'?60:50
       const top=row.caption==='Portrait with a yellow tie'?random(7,14):row.taken==='2009'?random(29,41):random(18,31)
       img.style.objectPosition=(focus+random(-4,4))+'% '+top+'%'
       b.setAttribute('aria-label','Open '+label(row))
       b.append(img)
       b.onclick=()=>{show(i);dialog.showModal()}
       block.append(b)
     }))
     fragment.append(block)
   })
   clear(grid)
   grid.dataset.count=String(list.length)
   grid.style.setProperty('--groups',String(groups.length||1))
   grid.append(fragment)
   if(!ownerView&&!tag&&!filtered&&batch===0&&list.length){
     prior=list.map(row=>row.id)
     try{localStorage.setItem(storageKey,JSON.stringify(prior))}catch{}
   }
   const total=batches.reduce((n,items)=>n+items.length,0)
   const note=fallback?'No published match for '+tag+'. Showing other Riyadh memories. ':years.includes(tag)&&rows.some(r=>r.taken==='2009–2010')?'Includes photos dated 2009–2010. ':''
   if(rows.length)el('info').textContent=note+(total>12?(batch*12+1)+'–'+(batch*12+list.length)+' of '+total:list.length)+' '+(total===1?'photograph':'photographs')+(rows.length===list.length?'':' · Some photos failed to load. Refresh memories to retry.')
   el('shuffle-only').disabled=list.length<2
   for(const row of all)if(!rows.includes(row))delete row.thumbnail
 }
 async function fetchRows(archive){
   const rows=[]
   for(let i=0;;i+=500){
     const {data,error}=await db.from('riyadh_memories').select('id,archive_copy,caption,tags,taken,place,company,position').eq('published',true).eq('solo_reviewed',true).eq('archive_copy',archive).order('created_at',{ascending:false}).order('id').range(i,i+499)
     if(error)throw error
     rows.push(...data)
     if(data.length<500)break
   }
   return rows.map(r=>({...r,tags:[...new Set([...(r.tags||[]),({'innovative solutions':'Innovative Solutions','medivisa':'MediVisa','fawaz alhokair':'Alhokair','fawaz alhokair group':'Alhokair','dar al arkan':'Dar Al Arkan'})[String(r.company).trim().toLowerCase()]||''].map(category).filter(Boolean))]}))
 }
 async function refresh(focus=false){
   const run=++generation
   ++painting
   el('info').textContent='Loading photographs…'
   el('shuffle-only').disabled=true
   el('pages').hidden=false
   grid.setAttribute('aria-busy','true')
   try{
     const [uploads,picker]=await Promise.allSettled([fetchRows(true),fetchRows(false)])

     const originals=uploads.value||[],imports=picker.value||[]
     if(run!==generation)return
     const privateRows=ownerView?.getReviewed?.()||[]
     all=privateRows.concat(originals,imports,memories)
     if(ownerView)ownerView.textContent='Private view · '+privateRows.length+' reviewed Google Photos previews plus '+(originals.length+imports.length)+' published photographs. Only you see the previews.'
     setBatches()
     filters()
     if(focus===true)el('filters').querySelector('[aria-pressed=true]')?.focus({preventScroll:true})
     await render()
     if(run===generation&&(uploads.status==='rejected'||picker.status==='rejected'))el('info').textContent+=' Some sources are unavailable. Try Refresh memories.'
   }catch{
     if(run!==generation)return
     el('info').textContent=list.length?'Unable to refresh. Showing the previous selection. Try Refresh memories.':'Gallery unavailable. Select Refresh memories to retry.'
   }finally{
     if(run===generation)grid.setAttribute('aria-busy','false')
   }
 }
 el('back').onclick=()=>{if(batch>0){batch--;updateControls();render()}}
 el('more').onclick=()=>{if(batch+1<batches.length){batch++;updateControls();render()}}
 window.showPublishedMemories=(ids,year)=>{
   latestIds=new Set(ids)
   tag=yearOf({taken:year})
   filtered=true
   if(location.hash.toLowerCase()==='#medivisafarewell')history.replaceState(null,'','#those-times')
   return refresh()
 }
 el('shuffle').onclick=refresh
 el('shuffle-only').onclick=()=>{
   if(fallback||(batch===0&&batches.length>1))setBatches()
   return render()
 }
 el('close').onclick=()=>dialog.close()
 dialog.onclose=()=>clear(preview)
 dialog.addEventListener('click',e=>{
   if(e.target===dialog||e.target===preview)dialog.close()
 })
 el('prev').onclick=()=>show(index-1)
 el('next').onclick=()=>show(index+1)
 dialog.onkeydown=e=>{
   if(e.key==='ArrowLeft')show(index-1)
   if(e.key==='ArrowRight')show(index+1)
 }
 preview.ontouchstart=e=>start=e.touches[0].clientX
 preview.ontouchend=e=>{
   const dx=e.changedTouches[0].clientX-start
   if(Math.abs(dx)>55&&!preview.querySelector('.zoom'))show(index-Math.sign(dx))
 }
 el('zoom').onclick=()=>preview.querySelector('img')?.click()
 const focusAlbum=()=>el("farewell").scrollIntoView({block:"start",behavior:"instant"})
 window.addEventListener("hashchange",()=>{
   if(location.hash.toLowerCase()==="#medivisafarewell"){tag=farewell;filtered=true;refresh().then(focusAlbum)}
   else if(location.hash==="#those-times"&&tag===farewell){tag="";refresh()}
 })
 if(requested===farewell)window.addEventListener("load",focusAlbum,{once:true})
 if(ownerView)ownerView.reloadGallery=()=>{tag='';return refresh()}
 refresh()
})()